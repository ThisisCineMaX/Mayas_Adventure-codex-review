import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, dirname } from 'node:path';
import { PNG } from 'pngjs';

/** A tiny RGBA canvas for generating placeholder pixel art. Colors are "#RRGGBB" or null (transparent). */
export class Canvas {
  readonly png: PNG;

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.png = new PNG({ width, height });
  }

  setPixel(x: number, y: number, color: string | null): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = (Math.floor(y) * this.width + Math.floor(x)) * 4;
    if (color === null) {
      this.png.data[i + 3] = 0;
      return;
    }
    const n = parseInt(color.slice(1), 16);
    this.png.data[i] = (n >> 16) & 255;
    this.png.data[i + 1] = (n >> 8) & 255;
    this.png.data[i + 2] = n & 255;
    this.png.data[i + 3] = 255;
  }

  fillRect(x: number, y: number, w: number, h: number, color: string | null): void {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.setPixel(xx, yy, color);
  }

  save(path: string): void {
    // Real art lives next to the placeholders and must never be overwritten by the generator.
    if (!basename(path).includes('_placeholder')) throw new Error(`generator may only write *_placeholder files: ${path}`);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, PNG.sync.write(this.png));
  }
}
