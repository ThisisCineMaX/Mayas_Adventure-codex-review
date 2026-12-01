import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { findMapErrors } from './mapCheck';
import { findWorldErrors } from './mapWorld';
import { loadContent } from './registry';

// Checks the files Phaser will load against the content that names them.
const publicDir = fileURLToPath(new URL('../../public/', import.meta.url));
const db = loadContent();

type TiledProperty = { name: string; type: string; value: unknown };
type TiledObject = { name: string; type: string; x: number; y: number; width?: number; height?: number; properties?: TiledProperty[] };
type TiledLayer = { name: string; type: string; data?: number[]; objects?: TiledObject[] };
type TiledTileset = { name: string; firstgid: number; tiles?: { id: number; properties?: TiledProperty[] }[] };
type TiledMap = { width: number; height: number; tilewidth: number; layers: TiledLayer[]; tilesets: TiledTileset[] };

const readMap = (key: string): TiledMap =>
  JSON.parse(readFileSync(publicDir + db.assets.tilemaps[key], 'utf8')) as TiledMap;

const prop = (props: TiledProperty[] | undefined, name: string) => props?.find((p) => p.name === name)?.value;

describe('asset files', () => {
  it('every path in assets.json exists under public/', () => {
    const { images, spritesheets, tilesets, tilemaps } = db.assets;
    for (const path of Object.values({ ...images, ...spritesheets, ...tilesets, ...tilemaps })) {
      expect(existsSync(publicDir + path), path).toBe(true);
    }
  });

  it('spritesheets contain whole frames and every animation frame exists', () => {
    for (const sprite of db.sprites.values()) {
      const png = PNG.sync.read(readFileSync(publicDir + db.assets.spritesheets[sprite.texture]));
      expect(png.width % sprite.frameWidth, sprite.id).toBe(0);
      expect(png.height % sprite.frameHeight, sprite.id).toBe(0);
      const frameCount = (png.width / sprite.frameWidth) * (png.height / sprite.frameHeight);
      for (const anim of Object.values(sprite.animations)) {
        for (const f of anim.frames) expect(f, sprite.id).toBeLessThan(frameCount);
      }
    }
  });

  it('Maya has matching idle and walk cycles with her camera lowered and raised', () => {
    const maya = db.sprites.get('maya')!;
    for (const direction of ['down', 'up', 'left', 'right']) {
      for (const [action, count] of [['idle', 4], ['hold', 4], ['walk', 8], ['carry', 8]] as const) {
        const animation = maya.animations[`${action}-${direction}`];
        expect(animation?.frames, `${action}-${direction}`).toHaveLength(count);
        expect(new Set(animation?.frames).size).toBe(count);
      }
    }
  });
});

const allMaps = () => Object.fromEntries(Object.keys(db.assets.tilemaps).map((key) => [key, readMap(key)]));

describe('world', () => {
  it('has the Old Harbor and its three interiors, each place on its own map', () => {
    expect([...db.places.keys()].sort()).toEqual(['bistro', 'maya_flat', 'old_harbor', 'peachy_post']);
    for (const place of db.places.values()) expect(Object.keys(db.assets.tilemaps), place.id).toContain(place.map);
  });

  it('every place map passes the map and world checks', () => {
    const maps = allMaps();
    for (const place of db.places.values()) expect(findMapErrors(place.map, maps[place.map], db), place.id).toEqual([]);
    expect(findWorldErrors(maps, db)).toEqual([]);
  });

  it('places the expected NPCs', () => {
    const npcIds = (key: string) =>
      (readMap(key).layers.find((l) => l.name === 'entities')?.objects ?? [])
        .filter((o) => o.type === 'npc')
        .map((o) => prop(o.properties, 'npcId'))
        .sort();
    expect(npcIds('old_harbor')).toEqual(['kiosk', 'landlady', 'postwoman', 'rival_chef']);
    expect(npcIds('bistro')).toEqual(['samantha']);
    expect(npcIds('peachy_post')).toEqual(['glorp']);
    expect(npcIds('maya_flat')).toEqual([]);
  });
});

describe.each(Object.keys(db.assets.tilemaps))('map %s', (key) => {
  const map = readMap(key);
  const layer = (name: string) => map.layers.find((l) => l.name === name);
  const entities = layer('entities')?.objects ?? [];

  it('passes the same map checks Boot runs', () => {
    expect(findMapErrors(key, map, db)).toEqual([]);
  });

  it('has ground and above tile layers and an entities object layer', () => {
    expect(layer('ground')?.type).toBe('tilelayer');
    expect(layer('above')?.type).toBe('tilelayer');
    expect(layer('entities')?.type).toBe('objectgroup');
  });

  it('embeds tilesets named after assets.json keys', () => {
    expect(map.tilesets.length).toBeGreaterThan(0);
    for (const ts of map.tilesets) expect(Object.keys(db.assets.tilesets)).toContain(ts.name);
  });

  it('has a spawn and only known NPCs, and the start map has the player spawn', () => {
    expect(entities.filter((o) => o.type === 'spawn').length).toBeGreaterThan(0);
    if (key === 'old_harbor') expect(entities.filter((o) => o.type === 'spawn' && o.name === 'player')).toHaveLength(1);
    for (const o of entities.filter((e) => e.type === 'npc')) expect([...db.npcs.keys()]).toContain(prop(o.properties, 'npcId'));
  });

  it('a spawn with an exit straight above or below it (within 3 tiles) is centred on that exit', () => {
    const exits = entities.filter((o) => o.type === 'exit');
    const reach = 3 * map.tilewidth;
    for (const sp of entities.filter((o) => o.type === 'spawn')) {
      for (const ex of exits) {
        const w = ex.width ?? 0;
        const gap = Math.max(ex.y - sp.y, sp.y - (ex.y + (ex.height ?? 0)), 0);
        const inColumn = sp.x >= ex.x && sp.x <= ex.x + w;
        if (!inColumn || gap > reach) continue;
        expect(Math.abs(sp.x - (ex.x + w / 2)), `${key}: spawn ${sp.name} vs exit ${ex.name}`).toBeLessThanOrEqual(1);
      }
    }
  });

  it('no entity stands on a colliding tile', () => {
    const ground = layer('ground')?.data ?? [];
    const colliding = new Set<number>();
    for (const ts of map.tilesets) {
      for (const t of ts.tiles ?? []) if (prop(t.properties, 'collides') === true) colliding.add(ts.firstgid + t.id);
    }
    expect(colliding.size).toBeGreaterThan(0);
    for (const o of entities.filter((e) => e.type !== 'exit')) {
      const col = Math.floor(o.x / map.tilewidth);
      const row = Math.floor(o.y / map.tilewidth);
      expect(col).toBeLessThan(map.width);
      expect(row).toBeLessThan(map.height);
      expect(colliding.has(ground[row * map.width + col] ?? 0), `${o.type} ${o.name} at ${col},${row}`).toBe(false);
    }
  });

  it('every exit, NPC, action and spawn can be walked to from every spawn', () => {
    const ground = layer('ground')?.data ?? [];
    const blocked = new Set<number>();
    for (const ts of map.tilesets) {
      for (const t of ts.tiles ?? []) if (prop(t.properties, 'collides') === true) blocked.add(ts.firstgid + t.id);
    }
    const tile = (x: number, y: number) => ({ col: Math.floor(x / map.tilewidth), row: Math.floor(y / map.tilewidth) });
    const free = (col: number, row: number) =>
      col >= 0 && row >= 0 && col < map.width && row < map.height && !blocked.has(ground[row * map.width + col] ?? 0);
    const spawns = entities.filter((o) => o.type === 'spawn');
    for (const from of spawns) {
      const start = tile(from.x, from.y);
      const seen = new Set<number>([start.row * map.width + start.col]);
      const queue = [start];
      for (let next = queue.shift(); next; next = queue.shift()) {
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const col = next.col + dc;
          const row = next.row + dr;
          if (free(col, row) && !seen.has(row * map.width + col)) {
            seen.add(row * map.width + col);
            queue.push({ col, row });
          }
        }
      }
      for (const o of entities) {
        const at = o.type === 'exit' ? tile(o.x + (o.width ?? 0) / 2, o.y + (o.height ?? 0) / 2) : tile(o.x, o.y);
        expect(seen.has(at.row * map.width + at.col), `${o.type} ${o.name} unreachable from spawn ${from.name}`).toBe(true);
      }
    }
  });
});
