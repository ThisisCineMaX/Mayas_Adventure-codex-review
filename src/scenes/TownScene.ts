import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { getSession } from '../game/session';

const MAP_KEY = 'old_harbor';
const ABOVE_DEPTH = 10000;

/** One screen of Old Harbor: the Tiled map, Maya and (from Task 7) the NPCs. */
export class TownScene extends Phaser.Scene {
  player!: Player;
  map!: Phaser.Tilemaps.Tilemap;
  ground!: Phaser.Tilemaps.TilemapLayer;

  constructor() {
    super('Town');
  }

  create(): void {
    const { db } = getSession();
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

    const { widthInPixels: w, heightInPixels: h } = this.map;
    this.physics.world.setBounds(0, 0, w, h);
    this.cameras.main.setBounds(0, 0, w, h).startFollow(this.player, true).setRoundPixels(true);
  }

  entities(): Phaser.Types.Tilemaps.TiledObject[] {
    return this.map.getObjectLayer('entities')?.objects ?? [];
  }
}
