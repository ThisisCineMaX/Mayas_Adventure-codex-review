import Phaser from 'phaser';
import { exitAt, type MapExit } from '../content/mapObjects';
import type { Direction } from '../content/schema';
import { NpcSprite } from '../entities/NpcSprite';
import { Player } from '../entities/Player';
import { GameEvents, type DialogueClosed, type Toast } from '../game/events';
import { writeSlot } from '../game/saveSlot';
import { getSession } from '../game/session';
import { sleep } from '../systems/days';
import { recordChat } from '../systems/hearts';
import { findInteractTarget, type InteractTarget } from '../systems/interact';
import { arrivalPoint, enterPlace } from '../systems/places';
import { latchKeys, type PressLatch } from '../ui/pressLatch';
import { ActionSpot } from './town/ActionSpot';
import { buildPlaceMap, fadeCamera, fitCamera } from './town/placeMap';
import { sleepToast } from './town/townText';
import { openBag } from './town/openBag';
import { openBoard, openShop } from './town/openShop';

const OPPOSITE: Record<Direction, Direction> = { down: 'up', up: 'down', left: 'right', right: 'left' };

export type TownData = { place?: string; spawn?: string };
type Target = InteractTarget & { kind: 'npc' | 'action'; marker: { showPrompt(on: boolean): void } };

/** One place (Old Harbor or an interior): its Tiled map, Maya, the NPCs and actions she can use, and the doors out. */
export class TownScene extends Phaser.Scene {
  player!: Player;
  map!: Phaser.Tilemaps.Tilemap;
  ground!: Phaser.Tilemaps.TilemapLayer;
  npcs: NpcSprite[] = [];
  actions: ActionSpot[] = [];
  exits: MapExit[] = [];
  private placeId = '';
  private spawn: string | undefined;
  private presses!: PressLatch;
  private talking = false;
  /** A fade (door or sleep) is running: no walking out, talking, album or camera. */
  private busy = false;
  private exitsReadyAt = 0;
  private interactBlockedUntil = 0;

  constructor() {
    super('Town');
  }

  init(data: TownData): void {
    this.placeId = data.place ?? getSession().state.place;
    this.spawn = data.spawn;
  }

  create(): void {
    const { db, state } = getSession();
    const place = db.places.get(this.placeId);
    const maya = db.sprites.get('maya');
    if (!place || !maya) throw new Error(`Town needs a known place (got "${this.placeId}") and sprites/maya.json`);
    this.npcs = [];
    this.talking = false;
    this.busy = false;

    const { map, ground, objects } = buildPlaceMap(this, place.map);
    this.map = map;
    this.ground = ground;
    this.exits = objects.exits;
    const start = arrivalPoint(objects.spawns, this.spawn, state.position, db.world.start.spawn);
    if (!start) throw new Error(`map of place "${place.id}" has no spawn`);
    this.player = new Player(this, start.x, start.y, maya, db.tuning.player.walkSpeed);
    this.physics.add.collider(this.player, this.ground);
    enterPlace(state, place.id, start);
    // Arriving through a door is a place change: autosave now, with the spot she arrived at.
    if (this.spawn !== undefined) writeSlot(state);

    for (const obj of objects.npcs) {
      const npc = db.npcs.get(obj.npcId);
      const sprite = npc && db.sprites.get(npc.sprite);
      if (!npc || !sprite) throw new Error(`map of place "${place.id}" names unknown npcId "${obj.npcId}"`);
      const npcSprite = new NpcSprite(this, obj.x, obj.y, npc, sprite);
      this.npcs.push(npcSprite);
      this.physics.add.collider(this.player, npcSprite);
    }
    this.actions = objects.actions.map((a) => new ActionSpot(this, a.x, a.y, a.action));

    const { widthInPixels: w, heightInPixels: h } = this.map;
    this.physics.world.setBounds(0, 0, w, h);
    fitCamera(this.cameras.main, w, h);
    this.cameras.main.startFollow(this.player, true).setRoundPixels(true);
    const { fadeMs } = db.tuning.place;
    if (fadeMs > 0) this.cameras.main.fadeIn(fadeMs);
    // Re-entry guard: exits stay off while arriving, so a mashed key or a held direction can't bounce her back.
    this.exitsReadyAt = this.time.now + fadeMs;
    this.input.keyboard!.addCapture('SPACE,E,C,TAB,I,J');
    this.presses = latchKeys(this.input.keyboard!, ['SPACE', 'E', 'C', 'TAB', 'I', 'J']);
    this.listen();
  }

  override update(time: number): void {
    // Consume presses every frame, even while talking or fading, so they can't pile up.
    const pressed = this.presses.consumeAny('SPACE', 'E');
    const camera = this.presses.consume('C');
    const album = this.presses.consume('TAB');
    const bag = this.presses.consume('I');
    const board = this.presses.consume('J');
    const free = !this.talking && !this.busy;
    if (camera && free) this.player.toggleCamera();
    if (album && free) return this.openAlbum();
    if (bag && free) return this.openBag();
    if (board && free) return this.openBoard();
    if (free && time >= this.exitsReadyAt) {
      const exit = exitAt(this.exits, this.player.x, this.player.y);
      if (exit) return this.walkOut(exit);
    }
    const target = free ? this.interactTarget() : null;
    for (const t of this.targets()) t.marker.showPrompt(t.marker === target?.marker);
    if (!pressed || !target || time < this.interactBlockedUntil) return;
    if (target.kind === 'npc') this.talkTo(target.id);
    else this.useAction(target.id);
  }

  private listen(): void {
    const onClosed = (payload: DialogueClosed) => this.onDialogueClosed(payload);
    const onBack = () => this.onBack();
    const backEvents = [GameEvents.ShootFinished, GameEvents.AlbumClosed, GameEvents.BagClosed, GameEvents.ShopClosed, GameEvents.BoardClosed];
    this.game.events.on(GameEvents.DialogueClosed, onClosed);
    for (const e of backEvents) this.game.events.on(e, onBack);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(GameEvents.DialogueClosed, onClosed);
      for (const e of backEvents) this.game.events.off(e, onBack);
    });
  }

  private targets(): Target[] {
    const npcs = this.npcs.map((n): Target => ({ kind: 'npc', id: n.npcId, x: n.x, y: n.y, marker: n }));
    const actions = this.actions.map((a): Target => ({ kind: 'action', id: a.action, x: a.x, y: a.y, marker: a }));
    return [...npcs, ...actions];
  }

  private interactTarget(): Target | null {
    const { range } = getSession().db.tuning.interact;
    return findInteractTarget({ x: this.player.x, y: this.player.y }, this.player.facing, this.targets(), range);
  }

  private talkTo(npcId: string): void {
    const { db, state } = getSession();
    this.talking = true;
    this.player.setFrozen(true);
    this.npcs.find((n) => n.npcId === npcId)?.face(OPPOSITE[this.player.facing]);
    recordChat(state, db, npcId);
    this.game.events.emit(GameEvents.DialogueOpen, { npcId });
  }

  /** `sleep`: fade out, next day (rent), toast, autosave, fade in. `board`: the scandal board. */
  private useAction(action: string): void {
    if (action === 'board') return this.openBoard();
    if (action !== 'sleep') return;
    const { db, state } = getSession();
    this.fade(() => {
      const text = sleepToast(db.ui, sleep(state, db), state.money);
      this.game.events.emit(GameEvents.Toast, { text } satisfies Toast);
      this.autosave();
      this.fadeBackIn();
    });
  }

  /** Through a door: fade out, then restart Town in the target place at the exit's spawn (which autosaves). */
  private walkOut(exit: MapExit): void {
    const { state } = getSession();
    this.fade(() => {
      enterPlace(state, exit.to, null);
      this.scene.restart({ place: exit.to, spawn: exit.spawn } satisfies TownData);
    });
  }

  private fade(then: () => void): void {
    this.busy = true;
    this.player.setFrozen(true);
    fadeCamera(this.cameras.main, 'out', getSession().db.tuning.place.fadeMs, then);
  }

  private fadeBackIn(): void {
    fadeCamera(this.cameras.main, 'in', getSession().db.tuning.place.fadeMs, () => {
      this.busy = false;
      this.player.setFrozen(false);
      this.presses.clear();
    });
  }

  private rememberPosition(): void {
    getSession().state.position = { x: this.player.x, y: this.player.y };
  }

  private autosave(): void {
    this.rememberPosition();
    writeSlot(getSession().state);
  }

  private onDialogueClosed({ pendingShoot, pendingShop }: DialogueClosed): void {
    this.talking = false;
    this.player.setFrozen(false);
    this.interactBlockedUntil = this.time.now + getSession().db.tuning.interact.cooldownMs;
    if (pendingShoot === null && pendingShop === null) this.autosave();
    if (pendingShoot === null && pendingShop !== null) {
      this.player.setFrozen(true);
      return openShop(this, pendingShop);
    }
    if (pendingShoot === null) return;
    this.rememberPosition(); // the shoot autosaves once settled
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

  /** I while walking freely: the bag, with the NPC Maya faces (if any) as the gift target. */
  private openBag(): void {
    const target = this.interactTarget();
    this.player.setFrozen(true);
    openBag(this, target?.kind === 'npc' ? target.id : null);
  }

  /** J or the corkboard: the scandal board. */
  private openBoard(): void {
    this.player.setFrozen(true);
    openBoard(this);
  }

  /** Back from a shoot, the album, the bag, the shop or the board: wake everything and swallow stray presses. */
  private onBack(): void {
    this.autosave();
    this.presses.clear();
    if (this.scene.isPaused()) this.scene.resume();
    else this.scene.wake();
    this.scene.wake('UI');
    this.player.setFrozen(false);
    this.interactBlockedUntil = this.time.now + getSession().db.tuning.interact.cooldownMs;
  }
}
