type TiledProperty = { name: string; value: unknown };
type TiledObject = { name?: string; type?: string; x?: number; y?: number; width?: number; height?: number; properties?: TiledProperty[] };
type TiledLayer = { name?: string; type?: string; objects?: TiledObject[] };

export type MapExit = { x: number; y: number; width: number; height: number; to: string; spawn: string };
export type MapAction = { x: number; y: number; action: string };
export type MapNpc = { x: number; y: number; npcId: string };
export type MapObjects = {
  spawns: Map<string, { x: number; y: number }>;
  exits: MapExit[];
  actions: MapAction[];
  npcs: MapNpc[];
};

/** Whether a point (Maya's feet, a spawn) is inside an exit. Half-open: the right and bottom edges are outside. */
export function insideExit(exit: MapExit, x: number, y: number): boolean {
  return x >= exit.x && x < exit.x + exit.width && y >= exit.y && y < exit.y + exit.height;
}

/** The exit whose rectangle holds the point, if any. */
export function exitAt(exits: MapExit[], x: number, y: number): MapExit | undefined {
  return exits.find((e) => insideExit(e, x, y));
}

function prop(o: TiledObject, name: string): string {
  const value = o.properties?.find((p) => p.name === name)?.value;
  return typeof value === 'string' ? value : '';
}

/** Reads the `entities` layer of a Tiled map. Lenient: missing properties become "", checks live in mapCheck. */
export function mapObjects(data: unknown): MapObjects {
  const layers = (data as { layers?: TiledLayer[] } | null)?.layers ?? [];
  const objects = layers.find((l) => l.name === 'entities' && l.type === 'objectgroup')?.objects ?? [];
  const out: MapObjects = { spawns: new Map(), exits: [], actions: [], npcs: [] };
  for (const o of objects) {
    const x = o.x ?? 0;
    const y = o.y ?? 0;
    if (o.type === 'spawn') out.spawns.set(o.name ?? '', { x, y });
    else if (o.type === 'exit') out.exits.push({ x, y, width: o.width ?? 0, height: o.height ?? 0, to: prop(o, 'to'), spawn: prop(o, 'spawn') });
    else if (o.type === 'action') out.actions.push({ x, y, action: prop(o, 'action') });
    else if (o.type === 'npc') out.npcs.push({ x, y, npcId: prop(o, 'npcId') });
  }
  return out;
}
