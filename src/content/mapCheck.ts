import { mapObjects } from './mapObjects';
import type { ContentDb } from './registry';

const ACTIONS = ['sleep', 'board'];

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
  const spawnObjects = objects.filter((o) => o.type === 'spawn');
  if (entities && spawnObjects.length === 0) errors.push(`${where}: needs at least one "spawn" object`);
  const seen = new Set<string>();
  for (const o of spawnObjects) {
    const name = o.name ?? '';
    if (name === '') errors.push(`${where}: a spawn object has no name`);
    else if (seen.has(name)) errors.push(`${where}: duplicate spawn name "${name}"`);
    seen.add(name);
  }
  if (spawnObjects.length > 0 && !db.sprites.has('maya')) errors.push(`${where}: the player spawn needs sprites/maya.json`);

  const parsed = mapObjects(data);
  for (const exit of parsed.exits) {
    const at = `${where}: exit to "${exit.to}"`;
    if (exit.width <= 0 || exit.height <= 0) errors.push(`${at} at ${exit.x},${exit.y} needs a width and height above 0`);
    if (!db.places.has(exit.to)) errors.push(`${where}: exit names unknown place "${exit.to}"`);
    if (exit.spawn === '') errors.push(`${at} has no spawn property`);
    for (const [name, p] of parsed.spawns) {
      if (p.x >= exit.x && p.x < exit.x + exit.width && p.y >= exit.y && p.y < exit.y + exit.height) {
        errors.push(`${where}: spawn "${name}" lies inside the exit to "${exit.to}"`);
      }
    }
  }
  for (const a of parsed.actions) {
    if (!ACTIONS.includes(a.action)) errors.push(`${where}: action object at ${a.x},${a.y} has unknown action "${a.action}"`);
  }

  for (const o of objects.filter((obj) => obj.type === 'npc')) {
    const npcId = o.properties?.find((p) => p.name === 'npcId')?.value;
    if (typeof npcId !== 'string' || !db.npcs.has(npcId)) {
      errors.push(`${where}: npc object "${o.name}" names unknown npcId "${String(npcId)}"`);
    }
  }
  return errors;
}
