import Phaser from 'phaser';
import { mapObjects, type MapObjects } from '../../content/mapObjects';

const ABOVE_DEPTH = 10000;

export type PlaceMap = {
  map: Phaser.Tilemaps.Tilemap;
  ground: Phaser.Tilemaps.TilemapLayer;
  objects: MapObjects;
};

/** Builds a place's Tiled map: `ground` (with `collides` tiles), `above` over the characters, and its entities. */
export function buildPlaceMap(scene: Phaser.Scene, mapKey: string): PlaceMap {
  const map = scene.make.tilemap({ key: mapKey });
  const tilesets = map.tilesets.map((ts) => {
    const added = map.addTilesetImage(ts.name, ts.name);
    if (!added) throw new Error(`tileset "${ts.name}" is not loaded; add it to assets.json`);
    return added;
  });
  const ground = map.createLayer('ground', tilesets) as Phaser.Tilemaps.TilemapLayer;
  ground.setCollisionByProperty({ collides: true });
  map.createLayer('above', tilesets)?.setDepth(ABOVE_DEPTH);
  const objects = mapObjects(scene.cache.tilemap.get(mapKey)?.data);
  return { map, ground, objects };
}

/** Camera bounds for a map: a map smaller than the screen sits centred in it. */
export function fitCamera(camera: Phaser.Cameras.Scene2D.Camera, w: number, h: number): void {
  const bw = Math.max(w, camera.width);
  const bh = Math.max(h, camera.height);
  camera.setBounds((w - bw) / 2, (h - bh) / 2, bw, bh);
}

/** Fades the camera out (to black) or back in, then calls `then`; with no fade time, calls it at once. */
export function fadeCamera(camera: Phaser.Cameras.Scene2D.Camera, dir: 'in' | 'out', ms: number, then: () => void): void {
  if (ms <= 0) return then();
  const Events = Phaser.Cameras.Scene2D.Events;
  if (dir === 'out') camera.fadeOut(ms).once(Events.FADE_OUT_COMPLETE, then);
  else camera.fadeIn(ms).once(Events.FADE_IN_COMPLETE, then);
}
