import Phaser from 'phaser';
import type { Direction } from '../content/schema';
import { NpcSprite } from '../entities/NpcSprite';
import { Player } from '../entities/Player';
import { getSfx } from '../audio/sfx';
import { GameEvents, type DialogueClosed, type ShootFinished } from '../game/events';
import { getSession } from '../game/session';
import { findInteractTarget } from '../systems/interact';
import { latchKeys, type PressLatch } from '../ui/pressLatch';

const MAP_KEY = 'old_harbor';
const ABOVE_DEPTH = 10000;
/** After a dialogue closes or the scene wakes, ignore interact this long so one press can't reopen it. */
const INTERACT_COOLDOWN_MS = 150;
const OPPOSITE: Record<Direction, Direction> = { down: 'up', up: 'down', left: 'right', right: 'left' };

/** One screen of Old Harbor: the Tiled map, Maya and the NPCs she can talk to. */
export class TownScene extends Phaser.Scene {
  player!: Player;
  map!: Phaser.Tilemaps.Tilemap;
  ground!: Phaser.Tilemaps.TilemapLayer;
  npcs: NpcSprite[] = [];
  private presses!: PressLatch;
  private talking = false;
  private interactBlockedUntil = 0;

  constructor() {
    super('Town');
  }

  create(): void {
    const { db } = getSession();
    this.npcs = [];
    this.talking = false;
    this.map = this.make.tilemap({ key: MAP_KEY });
    const tilesets = this.map.tilesets.map((ts) => {
      const added = this.map.addTilesetImage(ts.name, ts.name);
      if (!added) throw new Error(`tileset "${ts.name}" is not loaded; add it to assets.json`);
      return added;
    });
    this.ground = this.map.createLayer('ground', tilesets) as Phaser.Tilemaps.TilemapLayer;
    this.ground.setCollisionByProperty({ collides: true });
    this.map.createLayer('above', tilesets)?.setDepth(ABOVE_DEPTH);

    const spawn = this.entities().find((o) => o.type === 'spawn' && o.name === 'player');
    const maya = db.sprites.get('maya');
    if (!spawn || !maya) throw new Error('map needs a "player" spawn and content needs sprites/maya.json');
    this.player = new Player(this, spawn.x ?? 0, spawn.y ?? 0, maya, db.tuning.player.walkSpeed);
    this.physics.add.collider(this.player, this.ground);

    for (const obj of this.entities().filter((o) => o.type === 'npc')) {
      const npcId = (obj.properties as { name: string; value: unknown }[] | undefined)?.find((p) => p.name === 'npcId')?.value;
      const npc = db.npcs.get(String(npcId));
      const sprite = npc && db.sprites.get(npc.sprite);
      if (!npc || !sprite) throw new Error(`map NPC "${obj.name}" names unknown npcId "${String(npcId)}"`);
      const npcSprite = new NpcSprite(this, obj.x ?? 0, obj.y ?? 0, npc, sprite);
      this.npcs.push(npcSprite);
      this.physics.add.collider(this.player, npcSprite);
    }

    const { widthInPixels: w, heightInPixels: h } = this.map;
    this.physics.world.setBounds(0, 0, w, h);
    this.cameras.main.setBounds(0, 0, w, h).startFollow(this.player, true).setRoundPixels(true);
    this.input.keyboard!.addCapture('SPACE,E,C,TAB');
    this.presses = latchKeys(this.input.keyboard!, ['SPACE', 'E', 'C', 'M', 'TAB']);

    const onClosed = ({ pendingShoot }: DialogueClosed) => this.onDialogueClosed(pendingShoot);
    const onShootFinished = (_e: ShootFinished) => this.onShootFinished();
    const onAlbumClosed = () => this.onShootFinished();
    this.game.events.on(GameEvents.DialogueClosed, onClosed);
    this.game.events.on(GameEvents.ShootFinished, onShootFinished);
    this.game.events.on(GameEvents.AlbumClosed, onAlbumClosed);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(GameEvents.DialogueClosed, onClosed);
      this.game.events.off(GameEvents.ShootFinished, onShootFinished);
      this.game.events.off(GameEvents.AlbumClosed, onAlbumClosed);
    });
  }

  override update(time: number): void {
    // Consume presses every frame, even while talking, so they can't pile up.
    const pressed = this.presses.consumeAny('SPACE', 'E');
    if (this.presses.consume('M')) getSfx().toggleMute();
    if (this.presses.consume('C') && !this.talking) this.player.toggleCamera();
    if (this.presses.consume('TAB') && !this.talking) return this.openAlbum();
    const target = this.talking ? null : this.interactTarget();
    for (const npc of this.npcs) npc.showPrompt(npc.npcId === target);
    if (!pressed || !target || time < this.interactBlockedUntil) return;

    this.talking = true;
    this.player.setFrozen(true);
    this.npcs.find((n) => n.npcId === target)?.face(OPPOSITE[this.player.facing]);
    this.game.events.emit(GameEvents.DialogueOpen, { npcId: target });
  }

  entities(): Phaser.Types.Tilemaps.TiledObject[] {
    return this.map.getObjectLayer('entities')?.objects ?? [];
  }

  private interactTarget(): string | null {
    const { range } = getSession().db.tuning.interact;
    const npcs = this.npcs.map((n) => ({ id: n.npcId, x: n.x, y: n.y }));
    return findInteractTarget({ x: this.player.x, y: this.player.y }, this.player.facing, npcs, range);
  }

  private onDialogueClosed(pendingShoot: string | null): void {
    this.talking = false;
    this.player.setFrozen(false);
    this.interactBlockedUntil = this.time.now + INTERACT_COOLDOWN_MS;
    if (pendingShoot === null) return;
    this.player.setFrozen(true);
    this.scene.sleep('UI');
    this.scene.sleep();
    this.scene.launch('PhotoShoot', { shootId: pendingShoot });
  }

  /** Tab while walking freely: pause Town, hide the HUD, show the album. AlbumClosed brings everything back. */
  private openAlbum(): void {
    this.player.setFrozen(true);
    this.scene.sleep('UI');
    this.scene.pause();
    this.scene.launch('Album');
  }

  /** Back from a shoot or the album: wake everything and swallow stray presses. */
  private onShootFinished(): void {
    this.presses.clear();
    if (this.scene.isPaused()) this.scene.resume();
    else this.scene.wake();
    this.scene.wake('UI');
    this.player.setFrozen(false);
    this.interactBlockedUntil = this.time.now + INTERACT_COOLDOWN_MS;
  }
}
