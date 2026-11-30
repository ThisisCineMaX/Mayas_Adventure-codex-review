import Phaser from 'phaser';
import type { Shoot } from '../content/schema';
import { clampFrame, type Rect } from '../systems/shoot/geometry';
import type { MoveInput } from '../systems/movement';

/** The camera frame: moves with the keys, zooms in steps around its center, dims everything outside. */
export class Viewfinder {
  private readonly gfx: Phaser.GameObjects.Graphics;
  private zoomIndex: number;
  private rect: Rect;

  constructor(
    scene: Phaser.Scene,
    private readonly cfg: Shoot['viewfinder'],
    private readonly bounds: Rect,
  ) {
    this.gfx = scene.add.graphics().setDepth(500);
    this.zoomIndex = Math.floor(cfg.widths.length / 2);
    const { w, h } = this.size();
    this.rect = clampFrame({ x: bounds.x + (bounds.w - w) / 2, y: bounds.y + (bounds.h - h) / 2, w, h }, bounds);
    this.draw();
  }

  get frame(): Rect {
    return { ...this.rect };
  }

  update(input: MoveInput, zoomIn: boolean, zoomOut: boolean, dtMs: number): void {
    const step = (this.cfg.speed * dtMs) / 1000;
    let { x, y } = this.rect;
    x += ((input.right ? 1 : 0) - (input.left ? 1 : 0)) * step;
    y += ((input.down ? 1 : 0) - (input.up ? 1 : 0)) * step;
    const last = this.cfg.widths.length - 1;
    const nextZoom = Math.min(last, Math.max(0, this.zoomIndex + (zoomIn ? 1 : 0) - (zoomOut ? 1 : 0)));
    let { w, h } = this.rect;
    if (nextZoom !== this.zoomIndex) {
      const cx = x + w / 2;
      const cy = y + h / 2;
      this.zoomIndex = nextZoom;
      ({ w, h } = this.size());
      x = cx - w / 2;
      y = cy - h / 2;
    }
    this.rect = clampFrame({ x, y, w, h }, this.bounds);
    this.draw();
  }

  setVisible(visible: boolean): void {
    this.gfx.setVisible(visible);
  }

  private size(): { w: number; h: number } {
    const w = this.cfg.widths[this.zoomIndex] ?? this.cfg.widths[0]!;
    return { w, h: w / this.cfg.aspect };
  }

  private draw(): void {
    const g = this.gfx.clear();
    const { x, y, w, h } = this.rect;
    const b = this.bounds;
    g.fillStyle(0x000000, 0.5);
    g.fillRect(b.x, b.y, b.w, y - b.y);
    g.fillRect(b.x, y + h, b.w, b.y + b.h - (y + h));
    g.fillRect(b.x, y, x - b.x, h);
    g.fillRect(x + w, y, b.x + b.w - (x + w), h);

    g.lineStyle(1, 0xffffff, 0.35);
    for (const t of [1 / 3, 2 / 3]) {
      g.lineBetween(x + w * t, y, x + w * t, y + h);
      g.lineBetween(x, y + h * t, x + w, y + h * t);
    }

    const len = Math.min(w, h) * 0.12;
    g.lineStyle(2, 0xffffff, 1);
    for (const [cx, cy, sx, sy] of [
      [x, y, 1, 1],
      [x + w, y, -1, 1],
      [x, y + h, 1, -1],
      [x + w, y + h, -1, -1],
    ] as const) {
      g.lineBetween(cx, cy, cx + sx * len, cy);
      g.lineBetween(cx, cy, cx, cy + sy * len);
    }
    g.fillStyle(0xd9666e, 1).fillCircle(x + w - 10, y + 10, 3); // REC dot
  }
}
