import Phaser from 'phaser';

/** Outer size of the white frame and the photo inside it (the photo matches the 240×180 reveal art). */
export const POLAROID = { w: 260, h: 220 };
const PHOTO = { w: 240, h: 180 };
const BORDER = (POLAROID.w - PHOTO.w) / 2;
const PHOTO_Y = -POLAROID.h / 2 + BORDER + PHOTO.h / 2;
const STRIP_Y = PHOTO_Y + PHOTO.h / 2 + (POLAROID.h / 2 - (PHOTO_Y + PHOTO.h / 2)) / 2;

const FRAME_COLOR = 0xf6f2e6;
const PHOTO_BASE = 0xffffff;
const SHADOW = { x: 6, y: 8, alpha: 0.45 };
/** Tint at the first trace of the image; it warms through sepia to full colour (white) as it develops. */
const SEPIA = 0xb0703c;
/** Alpha follows progress^curve: a slow, murky start that rushes in at the end. */
const DEVELOP_CURVE = 1.6;
const SHAKE = { angle: 6, ms: 70, jiggle: 3 };
const POP = { flashMs: 280, scale: 1.08, ms: 240 };
const STAMP = { color: '#D9333F', angle: -14, fromScale: 3, ms: 220 };

const lerp = (a: number, b: number, t: number) => Math.round(a + (b - a) * t);
function lerpColor(from: number, to: number, t: number): number {
  const ch = (c: number, s: number) => (c >> s) & 0xff;
  return (lerp(ch(from, 16), ch(to, 16), t) << 16) | (lerp(ch(from, 8), ch(to, 8), t) << 8) | lerp(ch(from, 0), ch(to, 0), t);
}

/** A polaroid that develops from blank white to the photo: shake it, flash it, stamp it. */
export class Polaroid {
  readonly root: Phaser.GameObjects.Container;
  private readonly photo: Phaser.GameObjects.Image;
  private readonly flashRect: Phaser.GameObjects.Rectangle;
  private readonly caption: Phaser.GameObjects.Text;
  private shakeSign = 1;
  private homeX: number;

  constructor(
    private readonly scene: Phaser.Scene,
    x: number,
    y: number,
    imageKey: string,
    caption: string,
  ) {
    const shadow = scene.add.rectangle(SHADOW.x, SHADOW.y, POLAROID.w, POLAROID.h, 0x000000, SHADOW.alpha);
    const frame = scene.add.rectangle(0, 0, POLAROID.w, POLAROID.h, FRAME_COLOR).setStrokeStyle(1, 0xd8d0bc);
    const base = scene.add.rectangle(0, PHOTO_Y, PHOTO.w, PHOTO.h, PHOTO_BASE);
    this.photo = scene.add.image(0, PHOTO_Y, imageKey).setDisplaySize(PHOTO.w, PHOTO.h).setAlpha(0).setTint(SEPIA);
    this.flashRect = scene.add.rectangle(0, PHOTO_Y, PHOTO.w, PHOTO.h, 0xffffff).setAlpha(0);
    this.caption = scene.add
      .text(0, STRIP_Y, caption, { fontFamily: 'monospace', fontSize: '12px', fontStyle: 'italic', color: '#8A8478' })
      .setOrigin(0.5);
    this.root = scene.add.container(x, y, [shadow, frame, base, this.photo, this.flashRect, this.caption]);
    this.homeX = x;
  }

  /** Shows the photo at `progress` (0 = blank white, 1 = fully developed, full colour). */
  develop(progress: number): void {
    const p = Phaser.Math.Clamp(progress, 0, 1);
    this.photo.setAlpha(Math.pow(p, DEVELOP_CURVE)).setTint(lerpColor(SEPIA, 0xffffff, p));
  }

  /** A quick wobble, alternating sides, then back to rest. */
  shake(): void {
    this.shakeSign = -this.shakeSign;
    const s = this.scene;
    s.tweens.killTweensOf(this.root);
    const restX = this.homeX;
    this.root.setAngle(SHAKE.angle * this.shakeSign).setX(restX + SHAKE.jiggle * this.shakeSign);
    s.tweens.add({
      targets: this.root,
      angle: { from: SHAKE.angle * this.shakeSign, to: -SHAKE.angle * this.shakeSign },
      duration: SHAKE.ms,
      yoyo: true,
      ease: 'Sine.InOut',
      onComplete: () => this.root.setAngle(0),
    });
    s.tweens.add({ targets: this.root, x: restX, duration: SHAKE.ms * 2, ease: 'Sine.Out' });
  }

  /** The developed moment: a white flash over the photo and a little scale punch. */
  pop(): void {
    this.develop(1);
    this.caption.setVisible(false);
    this.flashRect.setAlpha(1);
    this.scene.tweens.killTweensOf(this.root);
    this.root.setAngle(0).setScale(POP.scale);
    this.scene.tweens.add({ targets: this.flashRect, alpha: 0, duration: POP.flashMs, ease: 'Quad.Out' });
    this.scene.tweens.add({ targets: this.root, scale: 1, duration: POP.ms, ease: 'Back.Out' });
  }

  /** Glides to a new resting place, tilted like a photo tossed on a table. */
  settle(x: number, angle: number, ms: number): void {
    this.homeX = x;
    this.scene.tweens.add({ targets: this.root, x, angle, duration: ms, ease: 'Cubic.Out' });
  }

  /** Slams a rubber stamp across the photo (the 0-star "unpaid" verdict). */
  stamp(text: string): void {
    const t = this.scene.add
      .text(0, PHOTO_Y, text, {
        fontFamily: 'monospace',
        fontSize: '34px',
        fontStyle: 'bold',
        color: STAMP.color,
        stroke: STAMP.color,
        strokeThickness: 1,
        backgroundColor: '#F6F2E6AA',
        padding: { x: 8, y: 2 },
      })
      .setOrigin(0.5)
      .setAngle(STAMP.angle)
      .setScale(STAMP.fromScale)
      .setAlpha(0);
    this.root.add(t);
    this.scene.tweens.add({ targets: t, scale: 1, alpha: 1, duration: STAMP.ms, ease: 'Quad.In' });
  }
}
