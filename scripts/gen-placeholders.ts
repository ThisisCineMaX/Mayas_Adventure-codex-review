/**
 * Generates placeholder art into public/assets/. Run with `npm run gen:placeholders`.
 * These files are replaced (never hand-edited) when real art arrives.
 */
import { Canvas } from './png';

const OUT = 'public/assets';
const FRAME_W = 48;
const FRAME_H = 64;
const DIRS = ['down', 'up', 'left', 'right'] as const;
type Dir = (typeof DIRS)[number];
type Shades = [light: string, mid: string, shadow: string];

type Palette = {
  hair: Shades;
  skin: Shades;
  dress: Shades;
  stockings: Shades;
  shoes: Shades;
  lips: string;
  longHair: boolean;
};

// Maya, from docs/Maya Sprite Brief.md.
const MAYA: Palette = {
  hair: ['#F4ECD8', '#E0CFA8', '#B39C70'],
  skin: ['#F3D2C1', '#E0AE98', '#B98270'],
  dress: ['#E2E2E6', '#A9A9B3', '#6E6E7A'],
  stockings: ['#4A4048', '#2E2A30', '#1A1A1F'],
  shoes: ['#2A2A2E', '#1A1A1F', '#0E0E10'],
  lips: '#D9666E',
  longHair: true,
};

// Generic NPC in light greys so Phaser's setTint colors it per NPC.
const NPC: Palette = {
  hair: ['#D8D8D8', '#C0C0C0', '#A0A0A0'],
  skin: ['#FFFFFF', '#E8E8E8', '#C8C8C8'],
  dress: ['#F0F0F0', '#D0D0D0', '#A8A8A8'],
  stockings: ['#9A9A9A', '#808080', '#666666'],
  shoes: ['#606060', '#505050', '#404040'],
  lips: '#B0B0B0',
  longHair: false,
};

/** Draws one 48×64 frame. frame 0 = stand, 1–4 = walk (legs alternate, 1 px bob on 2 and 4). */
function drawFrame(c: Canvas, ox: number, oy: number, dir: Dir, frame: number, p: Palette): void {
  const mirror = dir === 'right';
  const rect = (x: number, y: number, w: number, h: number, col: string) => {
    const rx = mirror ? FRAME_W - x - w : x;
    c.fillRect(ox + rx, oy + y, w, h, col);
  };
  const bob = frame === 2 || frame === 4 ? 1 : 0;
  const stride = frame === 1 ? 1 : frame === 3 ? -1 : 0; // which leg is forward
  const [, hairMid, hairShadow] = p.hair;
  const [skin, skinMid] = p.skin;
  const [dressLight, dressMid, dressShadow] = p.dress;
  const black = p.shoes[1];

  const dressBlock = (x: number, w: number) => {
    rect(x, 21 + bob, w, 20, dressLight);
    for (let yy = 21; yy < 41; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        if ((xx - x) % 4 === 0 || yy % 4 === 0) rect(xx, yy + bob, 1, 1, dressMid);
      }
    }
    rect(x + w - 2, 21 + bob, 2, 20, dressShadow);
    rect(x, 40 + bob, w, 1, dressShadow);
  };
  const leg = (x: number, lift: number, shade: number) => {
    rect(x, 41, 5, 3, p.skin[shade] ?? skin);
    rect(x, 44, 5, 1, p.stockings[2]);
    rect(x, 45, 5, 13 - lift, p.stockings[shade] ?? p.stockings[1]);
    rect(x - 1, 58 - lift, 7, 3, p.shoes[shade] ?? black);
    rect(x - 1, 61 - lift, 7, 1, p.shoes[2]);
  };

  if (dir === 'down' || dir === 'up') {
    if (dir === 'down' && p.longHair) rect(15, 6 + bob, 18, 36, hairShadow); // hair behind the body
    leg(18, stride === 1 ? 2 : 0, 1);
    leg(25, stride === -1 ? 2 : 0, 1);
    rect(12, 21 + bob, 3, 16, skinMid); // arms
    rect(33, 21 + bob, 3, 16, skinMid);
    dressBlock(16, 16);
    rect(22, 19 + bob, 4, 2, skin); // neck
    if (dir === 'down') {
      rect(17, 21 + bob, 14, 1, black); // neckline trim
      rect(18, 19 + bob, 1, 2, black); // straps
      rect(29, 19 + bob, 1, 2, black);
      rect(23, 22 + bob, 2, 2, black); // bow
      rect(18, 7 + bob, 12, 12, skin); // face
      rect(28, 9 + bob, 2, 9, skinMid);
      rect(21, 13 + bob, 1, 2, black); // eyes
      rect(26, 13 + bob, 1, 2, black);
      rect(23, 16 + bob, 2, 1, p.lips);
      rect(17, 4 + bob, 14, 4, p.hair[0]); // fringe
      rect(16, 7 + bob, 2, p.longHair ? 34 : 12, hairMid); // side locks
      rect(30, 7 + bob, 2, p.longHair ? 34 : 12, hairMid);
    } else {
      rect(17, 21 + bob, 14, 1, black);
      rect(18, 4 + bob, 12, 15, hairMid); // back of the head
      rect(17, 5 + bob, 14, 3, p.hair[0]);
      if (p.longHair) {
        rect(16, 8 + bob, 16, 36, hairMid); // waist-long hair covers the back
        for (let xx = 17; xx < 32; xx += 3) rect(xx, 12 + bob, 1, 31, hairShadow);
      }
    }
    return;
  }

  // Side view, drawn facing left; 'right' is mirrored by rect().
  leg(23 - 3 * stride, 0, 2); // back leg, darker
  leg(20 + 3 * stride, 0, 1); // front leg
  dressBlock(18, 12);
  rect(17, 21 + bob, 12, 1, black);
  rect(22 + 2 * stride, 22 + bob, 3, 15, skinMid); // arm swings with the stride
  rect(21, 19 + bob, 4, 2, skin); // neck
  rect(17, 7 + bob, 10, 12, skin); // face in profile
  rect(16, 13 + bob, 1, 2, skin); // nose
  rect(19, 13 + bob, 1, 2, black); // eye
  rect(17, 16 + bob, 2, 1, p.lips);
  rect(18, 4 + bob, 11, 4, p.hair[0]); // top of the head
  rect(23, 7 + bob, 6, 12, hairMid); // back of the head
  if (p.longHair) {
    rect(25, 8 + bob, 6, 36, hairMid); // hair trailing down her back
    rect(30, 10 + bob, 1, 32, hairShadow);
  }
}

function characterSheet(p: Palette, path: string): void {
  const c = new Canvas(FRAME_W * 5, FRAME_H * 4);
  DIRS.forEach((dir, row) => {
    for (let frame = 0; frame < 5; frame++) drawFrame(c, frame * FRAME_W, row * FRAME_H, dir, frame, p);
  });
  c.save(path);
}

function tileset(path: string): void {
  const c = new Canvas(24 * 16, 16);
  const tile = (i: number, draw: (x: number, y: number) => string) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) c.setPixel(i * 16 + x, y, draw(x, y));
  };
  tile(0, (x, y) => ((y % 8 === 0 || (x + (y >= 8 ? 4 : 0)) % 8 === 0) ? '#6E685F' : (x + y) % 5 === 0 ? '#9C958A' : '#8A8378')); // cobble
  tile(1, (x, y) => ((x * 7 + y * 3) % 11 === 0 ? '#74A35A' : '#5E8C4A')); // grass
  tile(2, (x, y) => ((x + 2 * y) % 9 === 0 && y % 4 === 1 ? '#7FB0D8' : y % 8 < 4 ? '#2E5E8C' : '#2A5682')); // water
  tile(3, (x, y) => (y % 4 === 3 ? '#5C3A22' : x === 7 && y % 8 < 4 ? '#6B4A2B' : '#8B5E3C')); // pier planks
  tile(4, (x, y) => (y % 4 === 3 || (x + (Math.floor(y / 4) % 2) * 4) % 8 === 0 ? '#8C7A64' : '#B8A48C')); // wall
  tile(5, (x, y) => (y % 4 === 3 ? '#7A3329' : (x + (Math.floor(y / 4) % 2) * 2) % 4 === 0 ? '#8E3E32' : '#A0473A')); // roof
  tile(6, (x, y) => (x < 1 || y < 1 || x > 14 || y > 14 || x === y || x === 15 - y ? '#6B4A2B' : '#A87B4F')); // crate
  tile(7, (x, y) => (y < 7 ? (Math.floor(x / 4) % 2 === 0 ? '#D9666E' : '#F4ECD8') : y === 7 ? '#6B4A2B' : '#C9B79C')); // stall
  const brick = (a: string, b: string, line: string) => (x: number, y: number) =>
    y % 4 === 3 || (x + (Math.floor(y / 4) % 2) * 4) % 8 === 0 ? line : (x * 3 + y) % 13 === 0 ? b : a;
  tile(8, (x, y) => ((x * 5 + y * 7) % 9 === 0 ? '#F2E2A8' : (x + y * 3) % 11 === 0 ? '#D9BE6E' : '#E8D08A')); // sand
  tile(9, (x, y) => (x % 8 === 0 || y % 8 === 0 ? '#9E96B8' : (x + y) % 6 === 0 ? '#E4DEF2' : '#D2CCE6')); // square paving
  tile(10, brick('#F29AB8', '#FFB5CC', '#C76A8A')); // pink wall
  tile(11, brick('#F7DC6F', '#FFEB99', '#C9A93A')); // yellow wall
  tile(12, brick('#8FE0B8', '#B5F2D3', '#52AB82')); // mint wall
  tile(13, brick('#7FC4F0', '#A8DAFA', '#4A90C2')); // sky wall
  tile(14, (x, y) => (y % 4 === 3 ? '#8E2A12' : (x + (Math.floor(y / 4) % 2) * 3) % 6 === 0 ? '#E8714A' : '#D2552E')); // terracotta roof
  tile(15, (x, y) => (x < 2 || x > 13 || y < 2 ? '#3E1F0C' : x === 11 && y === 9 ? '#FFE066' : x === 7 || x === 8 ? '#6E3513' : '#9C5522')); // door
  tile(16, (x, y) => (x % 8 === 0 ? '#9C6A38' : y % 4 === 3 ? '#B07B42' : '#C98F52')); // wood floor
  tile(17, (_x, y) => (y > 12 ? '#8C6B4A' : y % 8 === 0 ? '#D1BC98' : '#E6D3B3')); // interior wall
  tile(18, (_x, y) => (y < 5 ? '#E0A560' : y === 5 ? '#3E2410' : '#6B3F1F')); // counter
  tile(19, (x, y) => (y < 6 ? '#FFFFFF' : x < 1 || x > 14 || y > 14 ? '#5C1C28' : y < 8 ? '#E8DCE0' : '#C23B52')); // bed
  tile(20, (x, y) => (x < 2 || x > 13 || y < 2 || y > 13 ? '#F7DC6F' : (x + y) % 4 < 2 ? '#9B3B7B' : '#C25A9B')); // rug
  tile(21, (x, y) => (x < 1 || y < 1 || x > 14 || y > 14 ? '#5C3A22' : (x > 2 && x < 7 && y > 2 && y < 8) || (x > 8 && x < 13 && y > 5 && y < 12) ? '#FFFFFF' : '#C49A6C')); // corkboard
  tile(22, (x, y) => (x > 6 && x < 9 && y > 5 ? '#2A2A2E' : x > 3 && x < 12 && y > 0 && y < 6 ? '#FFF2A8' : (x + y) % 5 === 0 ? '#9C958A' : '#8A8378')); // lamp post
  tile(23, (x, y) => (x % 5 === 2 && y % 5 === 2 ? '#FF4F8B' : x % 5 === 0 && y % 5 === 4 ? '#FFE066' : (x + y) % 7 === 0 ? '#4E9A3A' : '#5A3A22')); // flowerbed
  c.save(path);
}

function pierBackground(path: string): void {
  const c = new Canvas(640, 360);
  const lerp = (a: string, b: string, t: number) => {
    const pa = parseInt(a.slice(1), 16);
    const pb = parseInt(b.slice(1), 16);
    const ch = (s: number) => Math.round(((pa >> s) & 255) + (((pb >> s) & 255) - ((pa >> s) & 255)) * t);
    return '#' + [16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('');
  };
  for (let y = 0; y < 140; y++) c.fillRect(0, y, 640, 1, lerp('#9CC7E0', '#F4B89A', y / 139)); // sky
  for (let y = 140; y < 240; y++) c.fillRect(0, y, 640, 1, y % 12 === 0 ? '#5A8CB8' : lerp('#3B6E9C', '#2E5E8C', (y - 140) / 99)); // sea
  for (let y = 240; y < 360; y++) c.fillRect(0, y, 640, 1, y % 10 === 9 ? '#5C3A22' : '#8B5E3C'); // pier
  c.fillRect(518, 120, 6, 130, '#2A2A2E'); // lamp post
  c.fillRect(510, 108, 22, 14, '#2A2A2E');
  c.fillRect(513, 111, 16, 8, '#F4ECD8');
  c.save(path);
}

// 5×7 glyphs for the portrait initials.
const GLYPHS: Record<string, string[]> = {
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
};

function portrait(path: string, initial: string, bg: string, fg: string): void {
  const c = new Canvas(64, 64);
  c.fillRect(0, 0, 64, 64, bg);
  c.fillRect(0, 0, 64, 2, fg);
  c.fillRect(0, 62, 64, 2, fg);
  c.fillRect(0, 0, 2, 64, fg);
  c.fillRect(62, 0, 2, 64, fg);
  const rows = GLYPHS[initial] ?? [];
  const cell = 7;
  const ox = Math.floor((64 - 5 * cell) / 2);
  const oy = Math.floor((64 - 7 * cell) / 2);
  rows.forEach((row, y) => {
    [...row].forEach((bit, x) => {
      if (bit === '1') c.fillRect(ox + x * cell, oy + y * cell, cell, cell, fg);
    });
  });
  c.save(path);
}

function inStar(px: number, py: number, cx: number, cy: number, r: number): boolean {
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.4;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]);
  }
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i] ?? [0, 0];
    const [xj, yj] = pts[j] ?? [0, 0];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** 240×180 "developed photo": pier backdrop, tinted silhouette holding a baguette, big star watermark. */
function reveal(path: string, stars: number): void {
  const c = new Canvas(240, 180);
  for (let y = 0; y < 180; y++) {
    c.fillRect(0, y, 240, 1, y < 70 ? (y % 2 ? '#F0B79B' : '#EDB197') : y < 120 ? '#3B6E9C' : y % 10 === 9 ? '#5C3A22' : '#8B5E3C');
  }
  const tint = '#E8A0BF';
  c.fillRect(100, 40, 40, 100, tint); // body
  for (let y = 28; y < 52; y++) for (let x = 104; x < 136; x++) if ((x - 120) ** 2 + (y - 40) ** 2 < 144) c.setPixel(x, y, tint); // head
  c.fillRect(100, 140, 14, 30, '#B87A97'); // legs
  c.fillRect(126, 140, 14, 30, '#B87A97');
  for (let i = 0; i < 60; i++) c.fillRect(138 + i, 112 - Math.floor(i * 0.7), 6, 4, i % 12 < 2 ? '#8E5A2B' : '#D9A055'); // baguette
  for (let i = 0; i < stars; i++) {
    const cx = 120 + (i - (stars - 1) / 2) * 44;
    for (let y = 130; y < 178; y++) for (let x = Math.floor(cx) - 24; x < Math.floor(cx) + 24; x++) if (inStar(x, y, cx, 154, 22)) c.setPixel(x, y, '#FFE066');
  }
  c.save(path);
}

/** 640×360 shabby flat: bed, window, a pile of unpaid bills. */
function flatBackground(path: string): void {
  const c = new Canvas(640, 360);
  c.fillRect(0, 0, 640, 360, '#6F6558');
  for (let x = 0; x < 640; x += 32) c.fillRect(x, 0, 2, 280, '#675D50'); // wallpaper stripes
  c.fillRect(0, 280, 640, 80, '#4A3A2C'); // floor
  c.fillRect(0, 278, 640, 3, '#2E2218');
  c.fillRect(420, 70, 120, 110, '#2A2A2E'); // window frame
  c.fillRect(428, 78, 104, 94, '#9CC7E0');
  c.fillRect(478, 78, 4, 94, '#2A2A2E');
  c.fillRect(60, 200, 200, 70, '#8C4A52'); // bed
  c.fillRect(60, 190, 40, 30, '#E2E2E6'); // pillow
  c.fillRect(54, 270, 8, 14, '#2A2A2E');
  c.fillRect(258, 270, 8, 14, '#2A2A2E');
  for (let i = 0; i < 8; i++) c.fillRect(330 + (i % 3) * 6, 262 - i * 5, 44 - (i % 2) * 8, 5, i % 2 ? '#F4ECD8' : '#E8D9B0'); // bills
  c.fillRect(330, 232, 44, 3, '#D9666E');
  c.save(path);
}

/** 16x16 white rounded square with a dark outline; setTint colours it per item. */
function itemIcon(path: string): void {
  const c = new Canvas(16, 16);
  c.fillRect(2, 1, 12, 14, '#2A2A2E');
  c.fillRect(1, 2, 14, 12, '#2A2A2E');
  c.fillRect(3, 2, 10, 12, '#FFFFFF');
  c.fillRect(2, 3, 12, 10, '#FFFFFF');
  c.fillRect(3, 11, 10, 2, '#D0D0D0');
  c.save(path);
}

portrait(`${OUT}/portraits/maya_placeholder.png`, 'M', '#6E6E7A', '#F4ECD8');
portrait(`${OUT}/portraits/glorp_placeholder.png`, 'G', '#4C8C5A', '#E8F5C8');
portrait(`${OUT}/portraits/samantha_placeholder.png`, 'S', '#B7607F', '#FBE6EE');
for (const n of [1, 2, 3]) reveal(`${OUT}/reveals/samantha_${n}_placeholder.png`, n);
itemIcon(`${OUT}/icons/icon_placeholder.png`);
flatBackground(`${OUT}/backgrounds/flat_placeholder.png`);
characterSheet(MAYA, `${OUT}/sprites/maya_placeholder.png`);
characterSheet(NPC, `${OUT}/sprites/npc_placeholder.png`);
tileset(`${OUT}/tilesets/harbor_placeholder.png`);
pierBackground(`${OUT}/backgrounds/pier_placeholder.png`);
console.log('placeholders written to', OUT);
