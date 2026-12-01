/** Small toolkit for generating placeholder Tiled maps (JSON, tileset embedded). Used by gen-map.ts. */
import { mkdirSync, writeFileSync } from 'node:fs';

export const TILE = 16;

// Tile index in harbor_placeholder.png for each layout character.
const TILES: Record<string, number> = {
  '.': 0, ',': 1, '~': 2, '=': 3, '#': 4, '^': 5, x: 6, s: 7,
  _: 8, ':': 9, p: 10, y: 11, m: 12, k: 13, r: 14, D: 15, w: 16, i: 17, c: 18, b: 19, g: 20, n: 21, L: 22, f: 23,
};
const COLLIDES = [2, 4, 5, 6, 7, 10, 11, 12, 13, 14, 17, 18, 19, 21, 22];
const TILE_COUNT = 24;

type Prop = { name: string; type: 'string'; value: string };
type MapObject = {
  id: number;
  name: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: 0;
  visible: true;
  point?: true;
  properties?: Prop[];
};

export class MapGrid {
  readonly ground: string[][];
  readonly above: string[][];
  private readonly objects: MapObject[] = [];

  constructor(
    readonly w: number,
    readonly h: number,
    base: string,
  ) {
    this.ground = Array.from({ length: h }, () => Array<string>(w).fill(base));
    this.above = Array.from({ length: h }, () => Array<string>(w).fill(' '));
  }

  fill(x: number, y: number, w: number, h: number, ch: string): void {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.ground[yy]![xx] = ch;
  }

  /** A building: two rows of terracotta roof (drawn above characters) over walls; an optional 2-wide door in the bottom row. */
  building(x: number, y: number, w: number, h: number, wall: string, doorCol?: number): void {
    this.fill(x, y, w, h, wall);
    for (let yy = y; yy < y + 2; yy++) for (let xx = x; xx < x + w; xx++) this.above[yy]![xx] = 'r';
    if (doorCol !== undefined) this.fill(doorCol, y + h - 1, 2, 1, 'D');
  }

  private add(name: string, type: string, x: number, y: number, extra: Partial<MapObject>, props: Record<string, string>): void {
    const properties = Object.entries(props).map(([n, value]): Prop => ({ name: n, type: 'string', value }));
    this.objects.push({
      id: this.objects.length + 1,
      name,
      type,
      x,
      y,
      width: 0,
      height: 0,
      rotation: 0,
      visible: true,
      ...(properties.length > 0 ? { properties } : {}),
      ...extra,
    });
  }

  /** Point objects stand with their feet at the bottom of the tile, like the sprites do. */
  private point(name: string, type: string, col: number, row: number, props: Record<string, string> = {}): void {
    this.add(name, type, col * TILE + TILE / 2, row * TILE + TILE - 2, { point: true }, props);
  }

  spawn(name: string, col: number, row: number): void {
    this.point(name, 'spawn', col, row);
  }

  /** A spawn on the seam between tile `col` and `col + 1`: the centre of a 2-tile door gap. */
  spawnBetween(name: string, col: number, row: number): void {
    this.add(name, 'spawn', (col + 1) * TILE, row * TILE + TILE - 2, { point: true }, {});
  }

  npc(npcId: string, col: number, row: number): void {
    this.point(npcId, 'npc', col, row, { npcId });
  }

  action(action: 'sleep' | 'board', col: number, row: number): void {
    this.point(action, 'action', col, row, { action });
  }

  /** A door-sized exit rectangle covering `cols`×1 tiles at (col, row). */
  exit(name: string, col: number, row: number, cols: number, to: string, spawn: string): void {
    this.add(name, 'exit', col * TILE, row * TILE, { width: cols * TILE, height: TILE }, { to, spawn });
  }

  save(key: string): void {
    const layer = (id: number, name: string, grid: string[][]) => ({
      id,
      name,
      type: 'tilelayer',
      x: 0,
      y: 0,
      width: this.w,
      height: this.h,
      opacity: 1,
      visible: true,
      data: grid.flatMap((row) => row.map((ch) => (ch === ' ' ? 0 : TILES[ch]! + 1))),
    });
    const map = {
      type: 'map',
      version: '1.10',
      tiledversion: '1.10.2',
      orientation: 'orthogonal',
      renderorder: 'right-down',
      infinite: false,
      compressionlevel: -1,
      width: this.w,
      height: this.h,
      tilewidth: TILE,
      tileheight: TILE,
      nextlayerid: 4,
      nextobjectid: this.objects.length + 1,
      layers: [
        layer(1, 'ground', this.ground),
        layer(2, 'above', this.above),
        { id: 3, name: 'entities', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects: this.objects },
      ],
      tilesets: [
        {
          firstgid: 1,
          name: 'harbor_placeholder',
          image: '../tilesets/harbor_placeholder.png',
          imagewidth: TILE_COUNT * TILE,
          imageheight: TILE,
          tilewidth: TILE,
          tileheight: TILE,
          tilecount: TILE_COUNT,
          columns: TILE_COUNT,
          margin: 0,
          spacing: 0,
          tiles: COLLIDES.map((id) => ({ id, properties: [{ name: 'collides', type: 'bool', value: true }] })),
        },
      ],
    };
    mkdirSync('public/assets/maps', { recursive: true });
    writeFileSync(`public/assets/maps/${key}.json`, JSON.stringify(map));
    console.log(`--- ${key} (${this.w}x${this.h})\n${this.ascii()}`);
  }

  /** Ground characters, roofs shown as ^, objects as letters (S spawn, N npc, A action, E exit). */
  ascii(): string {
    const rows = this.ground.map((r, y) => r.map((ch, x) => (this.above[y]![x] === 'r' ? '^' : ch)));
    for (const o of this.objects) {
      const col = Math.floor(o.x / TILE);
      const row = Math.floor(o.y / TILE);
      const mark = { spawn: 'S', npc: 'N', action: 'A', exit: 'E' }[o.type] ?? '?';
      for (let yy = row; yy < row + Math.max(1, o.height / TILE); yy++) {
        for (let xx = col; xx < col + Math.max(1, o.width / TILE); xx++) rows[yy]![xx] = mark;
      }
    }
    return rows.map((r) => r.join('')).join('\n');
  }
}
