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
type TiledObject = { name: string; type: string; x: number; y: number; properties?: TiledProperty[] };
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

describe('world', () => {
  it('passes the same world checks Boot runs', () => {
    const maps = Object.fromEntries(Object.keys(db.assets.tilemaps).map((key) => [key, readMap(key)]));
    expect(findWorldErrors(maps, db)).toEqual([]);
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

  it('has exactly one player spawn and only known NPCs', () => {
    expect(entities.filter((o) => o.type === 'spawn' && o.name === 'player')).toHaveLength(1);
    const npcs = entities.filter((o) => o.type === 'npc');
    expect(npcs.length).toBeGreaterThan(0);
    for (const o of npcs) expect([...db.npcs.keys()]).toContain(prop(o.properties, 'npcId'));
  });

  it('no entity stands on a colliding tile', () => {
    const ground = layer('ground')?.data ?? [];
    const colliding = new Set<number>();
    for (const ts of map.tilesets) {
      for (const t of ts.tiles ?? []) if (prop(t.properties, 'collides') === true) colliding.add(ts.firstgid + t.id);
    }
    expect(colliding.size).toBeGreaterThan(0);
    for (const o of entities) {
      const col = Math.floor(o.x / map.tilewidth);
      const row = Math.floor(o.y / map.tilewidth);
      expect(col).toBeLessThan(map.width);
      expect(row).toBeLessThan(map.height);
      expect(colliding.has(ground[row * map.width + col] ?? 0), `${o.type} ${o.name} at ${col},${row}`).toBe(false);
    }
  });
});
