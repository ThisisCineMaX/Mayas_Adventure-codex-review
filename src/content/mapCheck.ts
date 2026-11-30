import type { ContentDb } from './registry';

type TiledProperty = { name: string; value: unknown };
type TiledObject = { name?: string; type?: string; properties?: TiledProperty[] };
type TiledLayer = { name?: string; type?: string; objects?: TiledObject[] };
type TiledMap = { layers?: TiledLayer[]; tilesets?: { name?: string }[] };

/**
 * Checks a loaded Tiled map against the content, so Boot can show map typos on screen
 * instead of Town crashing on them. Returns one message per problem ([] when fine).
 */
export function findMapErrors(key: string, data: unknown, db: ContentDb): string[] {
  const where = `map ${key}`;
  if (typeof data !== 'object' || data === null || !Array.isArray((data as TiledMap).layers)) {
    return [`${where}: not a Tiled JSON map`];
  }
  const map = data as TiledMap;
  const errors: string[] = [];
  const layer = (name: string, type: string) => map.layers?.find((l) => l.name === name && l.type === type);

  for (const name of ['ground', 'above']) {
    if (!layer(name, 'tilelayer')) errors.push(`${where}: needs a tile layer named "${name}"`);
  }
  const entities = layer('entities', 'objectgroup');
  if (!entities) errors.push(`${where}: needs an object layer named "entities"`);

  for (const ts of map.tilesets ?? []) {
    if (!ts.name || !(ts.name in db.assets.tilesets)) errors.push(`${where}: tileset "${ts.name}" is not in assets.tilesets`);
  }

  const objects = entities?.objects ?? [];
  const spawns = objects.filter((o) => o.type === 'spawn' && o.name === 'player').length;
  if (entities && spawns !== 1) {
    errors.push(`${where}: needs exactly one "spawn" object named "player" (found ${spawns})`);
  }
  if (spawns > 0 && !db.sprites.has('maya')) errors.push(`${where}: the player spawn needs sprites/maya.json`);

  for (const o of objects.filter((obj) => obj.type === 'npc')) {
    const npcId = o.properties?.find((p) => p.name === 'npcId')?.value;
    if (typeof npcId !== 'string' || !db.npcs.has(npcId)) {
      errors.push(`${where}: npc object "${o.name}" names unknown npcId "${String(npcId)}"`);
    }
  }
  return errors;
}
