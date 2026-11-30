/**
 * Writes the placeholder Old Harbor map (Tiled 1.10 JSON, tileset embedded) to public/assets/maps/.
 * Run with `npm run gen:placeholders`. After this first version, edit the map in Tiled instead.
 */
import { mkdirSync, writeFileSync } from 'node:fs';

const W = 40;
const H = 23;
const TILE = 16;

// Tile index in harbor_placeholder.png for each layout character.
const TILES: Record<string, number> = { '.': 0, ',': 1, '~': 2, '=': 3, '#': 4, '^': 5, x: 6, s: 7 };
const COLLIDES = [2, 4, 5, 6, 7];

const grid: string[][] = Array.from({ length: H }, () => Array<string>(W).fill('.'));
const fill = (x: number, y: number, w: number, h: number, ch: string) => {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) grid[yy]![xx] = ch;
};

fill(0, 0, W, 3, '^'); // roofs along the top
fill(0, 3, W, 2, '#'); // building fronts
fill(0, 5, 6, 2, ','); // grass patches
fill(28, 5, 8, 3, ',');
fill(36, 5, 4, 18, '~'); // water on the right edge
fill(0, 17, W, 6, '~'); // water along the bottom
fill(18, 17, 4, 6, '='); // pier into the water
fill(10, 7, 4, 1, 's'); // Samantha's stall
fill(9, 7, 1, 1, 'x');
fill(30, 14, 2, 1, 'x');
fill(30, 15, 1, 1, 'x');

const ground = grid.flatMap((row) => row.map((ch) => (ch === '^' ? TILES['#']! : TILES[ch]!) + 1));
const above = grid.flatMap((row) => row.map((ch) => (ch === '^' ? TILES['^']! + 1 : 0)));

const point = (id: number, name: string, type: string, col: number, row: number, extra: object = {}) => ({
  id,
  name,
  type,
  x: col * TILE + TILE / 2,
  y: row * TILE + TILE - 2, // feet
  width: 0,
  height: 0,
  rotation: 0,
  point: true,
  visible: true,
  ...extra,
});

const map = {
  type: 'map',
  version: '1.10',
  tiledversion: '1.10.2',
  orientation: 'orthogonal',
  renderorder: 'right-down',
  infinite: false,
  compressionlevel: -1,
  width: W,
  height: H,
  tilewidth: TILE,
  tileheight: TILE,
  nextlayerid: 4,
  nextobjectid: 3,
  layers: [
    { id: 1, name: 'ground', type: 'tilelayer', x: 0, y: 0, width: W, height: H, opacity: 1, visible: true, data: ground },
    { id: 2, name: 'above', type: 'tilelayer', x: 0, y: 0, width: W, height: H, opacity: 1, visible: true, data: above },
    {
      id: 3,
      name: 'entities',
      type: 'objectgroup',
      draworder: 'topdown',
      x: 0,
      y: 0,
      opacity: 1,
      visible: true,
      objects: [
        point(1, 'player', 'spawn', 20, 11),
        point(2, 'samantha', 'npc', 12, 9, { properties: [{ name: 'npcId', type: 'string', value: 'samantha' }] }),
      ],
    },
  ],
  tilesets: [
    {
      firstgid: 1,
      name: 'harbor_placeholder',
      image: '../tilesets/harbor_placeholder.png',
      imagewidth: 128,
      imageheight: 16,
      tilewidth: TILE,
      tileheight: TILE,
      tilecount: 8,
      columns: 8,
      margin: 0,
      spacing: 0,
      tiles: COLLIDES.map((id) => ({ id, properties: [{ name: 'collides', type: 'bool', value: true }] })),
    },
  ],
};

mkdirSync('public/assets/maps', { recursive: true });
writeFileSync('public/assets/maps/old_harbor.json', JSON.stringify(map));
console.log(grid.map((r) => r.join('')).join('\n'));
