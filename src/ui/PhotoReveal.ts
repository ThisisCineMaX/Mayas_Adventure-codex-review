import Phaser from 'phaser';
import { getSfx } from '../audio/sfx';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { SpeakerInfo } from '../content/registry';
import type { Tuning, Ui } from '../content/schema';
import { fillText } from '../content/text';
import type { Settlement } from '../systems/shoot/settle';
import { POLAROID, Polaroid } from './Polaroid';
import { StarRating } from './StarRating';

// Layout and micro-animation live here; the reveal's pacing (ms) comes from tuning.reveal.
const DEPTH = 1000;
const DIM = { alpha: 0.82, ms: 260 };
const SLIDE_EASE = 'Back.Out';
/** Where the polaroid develops (centre), then where it rests while Glorp reviews it (left, tilted). */
const CENTER = { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 - 6 };
const REST = { x: 180, y: CENTER.y, angle: -3 };
const PANEL_X = 475;
const STARS = { y: 62, size: 34 };
const PORTRAIT = { size: 64, x: 342, y: 104, slideFrom: GAME_WIDTH + 40 };
const BUBBLE = { x: 416, y: 104, w: 206, h: 74, pad: 8 };
const PAY = { y: 236, maxTicks: 10, punch: 1.35, punchMs: 200 };
const HINT = { y: 330 };
const PROMPT_PULSE = { scale: 1.12, ms: 260 };
/** Visible characters per text blip, as in the dialogue box. */
const CHARS_PER_BLIP = 2;
const TEXT = { fontFamily: 'monospace', color: '#F4ECD8', stroke: '#1A1A1F', strokeThickness: 3 };

type Phase = 'arriving' | 'developing' | 'presenting' | 'done';

export type RevealOptions = {
  ui: Ui;
  shootTuning: Tuning['shoot'];
  pacing: Tuning['reveal'];
  charsPerSecond: number;
  settlement: Settlement;
  reviewer: SpeakerInfo;
  /** Shown on a 0-star miss: the empty set, i.e. the shoot's background. */
  emptyImage: string;
};

/** Fresh presses this frame. */
export type RevealPresses = { space: boolean; esc: boolean };

/**
 * The end-of-shoot payoff: a polaroid slides up and develops (Space shakes it faster), then the stars
 * pop, the reviewer types his verdict and the pay counts up. Space or Esc while presenting hurries it
 * (clock and tweens run hurryScale times faster). update() returns true when the player asks to leave,
 * which only counts once it is done and leaveGraceMs has passed. It only shows a Settlement; the result
 * was already recorded once by the scene.
 */
export class PhotoReveal {
  private readonly polaroid: Polaroid;
  private readonly prompt: Phaser.GameObjects.Text;
  private phase: Phase = 'arriving';
  private remainingMs: number;
  private review: Phaser.GameObjects.Text | null = null;
  private typed = 0;
  private blipped = 0;
  /** 1 normally, tuning.shoot.hurryScale once the player hurries the presentation. */
  private speed = 1;
  private doneMs = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly opts: RevealOptions,
  ) {
    const s = scene;
    this.setTimeScale(1);
    this.remainingMs = opts.shootTuning.developMs;
    const dim = s.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0e0e10).setOrigin(0).setDepth(DEPTH).setAlpha(0);
    s.tweens.add({ targets: dim, alpha: DIM.alpha, duration: DIM.ms });

    const { image } = opts.settlement;
    this.polaroid = new Polaroid(s, CENTER.x, GAME_HEIGHT + POLAROID.h, image ?? opts.emptyImage, opts.ui.shoot.developing);
    this.polaroid.root.setDepth(DEPTH + 1);
    s.tweens.add({
      targets: this.polaroid.root,
      y: CENTER.y,
      duration: opts.pacing.slideMs,
      delay: DIM.ms / 2,
      ease: SLIDE_EASE,
      onComplete: () => this.startDeveloping(),
    });
    this.prompt = s.add
      .text(CENTER.x, CENTER.y + POLAROID.h / 2 + 24, opts.ui.shoot.shakeIt, { ...TEXT, fontSize: '18px', fontStyle: 'bold', color: '#FFE066' })
      .setOrigin(0.5)
      .setDepth(DEPTH + 2)
      .setVisible(false);
  }

  /** Advances the reveal. Returns true when the player wants to leave. */
  update(deltaMs: number, { space, esc }: RevealPresses): boolean {
    if (this.phase === 'developing') {
      if (space) this.shake();
      this.remainingMs = Math.max(0, this.remainingMs - deltaMs);
      this.polaroid.develop(this.progress);
      if (this.remainingMs <= 0) this.developed();
    } else if (this.phase === 'presenting') {
      if (space || esc) this.hurry();
      this.typeReview(deltaMs * this.speed);
    } else if (this.phase === 'done') {
      this.doneMs += deltaMs;
      // Presses inside the grace are swallowed so mashing through the hurry can't skip reading the pay.
      return (space || esc) && this.doneMs >= this.opts.shootTuning.leaveGraceMs;
    }
    return false; // presses while arriving are swallowed
  }

  /** Space/Esc while presenting: run the rest of the show faster, and answer every press. */
  private hurry(): void {
    this.speed = this.opts.shootTuning.hurryScale;
    this.setTimeScale(this.speed);
    getSfx().play('select', { freqScale: 1.5 });
  }

  private setTimeScale(scale: number): void {
    this.scene.time.timeScale = scale;
    this.scene.tweens.timeScale = scale;
  }

  private get progress(): number {
    return 1 - this.remainingMs / this.opts.shootTuning.developMs;
  }

  private startDeveloping(): void {
    this.phase = 'developing';
    this.prompt.setVisible(true);
    this.scene.tweens.add({ targets: this.prompt, scale: PROMPT_PULSE.scale, duration: PROMPT_PULSE.ms, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  private shake(): void {
    this.remainingMs *= 1 - this.opts.shootTuning.shakeCut;
    this.polaroid.shake();
    getSfx().play('develop', { freqScale: 1 + this.progress * 0.5 });
  }

  private developed(): void {
    const s = this.scene;
    this.phase = 'presenting';
    s.tweens.killTweensOf(this.prompt);
    this.prompt.destroy();
    this.polaroid.pop();
    getSfx().play('confirm');
    const { popHoldMs, restMs, starsBeforeMs } = this.opts.pacing;
    s.time.delayedCall(popHoldMs, () => {
      this.polaroid.settle(REST.x, REST.angle, restMs);
      s.time.delayedCall(restMs / 2 + starsBeforeMs, () => this.popStars());
    });
  }

  private popStars(): void {
    const s = this.scene;
    const { stars } = this.opts.settlement;
    const { starStaggerMs, starsBeforeMs } = this.opts.pacing;
    new StarRating(s, STARS.size, DEPTH + 3, starStaggerMs).show(stars, PANEL_X, STARS.y);
    for (let i = 0; i < stars; i++) {
      s.time.delayedCall(i * starStaggerMs, () => {
        getSfx().play('star', { freqScale: 1 + i * 0.25 });
        if (i === 2) s.cameras.main.shake(180, 4 / GAME_WIDTH);
      });
    }
    const after = Math.max(stars, 1) * starStaggerMs;
    if (stars === 0) {
      s.time.delayedCall(starStaggerMs, () => {
        this.polaroid.stamp(this.opts.ui.shoot.unpaid);
        getSfx().play('deny');
        s.cameras.main.shake(120, 3 / GAME_WIDTH);
      });
    }
    s.time.delayedCall(after + starsBeforeMs, () => this.showReviewer());
  }

  private showReviewer(): void {
    const s = this.scene;
    const { reviewer } = this.opts;
    const objs: Phaser.GameObjects.GameObject[] = [];
    if (reviewer.portrait) {
      objs.push(s.add.image(PORTRAIT.x, PORTRAIT.y, reviewer.portrait).setOrigin(0).setDisplaySize(PORTRAIT.size, PORTRAIT.size));
    }
    objs.push(
      s.add.text(PORTRAIT.x, PORTRAIT.y + PORTRAIT.size + 4, reviewer.name, { ...TEXT, fontSize: '11px', fontStyle: 'bold', color: '#D9666E' }),
    );
    const slide = s.add.container(PORTRAIT.slideFrom - PORTRAIT.x, 0, objs).setDepth(DEPTH + 3);
    s.tweens.add({ targets: slide, x: 0, duration: this.opts.pacing.portraitSlideMs, ease: 'Back.Out', onComplete: () => this.startTyping() });
  }

  private startTyping(): void {
    const s = this.scene;
    s.add.rectangle(BUBBLE.x, BUBBLE.y, BUBBLE.w, BUBBLE.h, 0xf4ecd8).setOrigin(0).setStrokeStyle(2, 0x1a1a1f).setDepth(DEPTH + 3);
    s.add.triangle(BUBBLE.x, BUBBLE.y + 22, 0, 0, -10, 6, 0, 12, 0xf4ecd8).setOrigin(0).setDepth(DEPTH + 3);
    this.review = s.add
      .text(BUBBLE.x + BUBBLE.pad, BUBBLE.y + BUBBLE.pad, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#1A1A1F',
        wordWrap: { width: BUBBLE.w - BUBBLE.pad * 2 },
      })
      .setDepth(DEPTH + 4);
  }

  private typeReview(deltaMs: number): void {
    const full = fillText(this.opts.ui.shoot.quote, { text: this.opts.settlement.review });
    if (!this.review || this.typed >= full.length) return;
    this.typed = Math.min(full.length, this.typed + (deltaMs / 1000) * this.opts.charsPerSecond);
    const shown = full.slice(0, Math.floor(this.typed));
    this.review.setText(shown);
    const visible = shown.replace(/\s/g, '').length;
    if (visible - this.blipped >= CHARS_PER_BLIP) {
      this.blipped = visible;
      getSfx().blip(this.opts.reviewer.blip);
    }
    if (this.typed >= full.length) this.scene.time.delayedCall(this.opts.pacing.payBeforeMs, () => this.countPay());
  }

  private countPay(): void {
    const s = this.scene;
    const { paid } = this.opts.settlement;
    const { payCountMs, hintBeforeMs } = this.opts.pacing;
    const template = this.opts.ui.shoot.paid;
    const label = s.add
      .text(PANEL_X, PAY.y, fillText(template, { amount: 0 }), { ...TEXT, fontSize: '20px', fontStyle: 'bold', color: '#FFE066' })
      .setOrigin(0.5)
      .setDepth(DEPTH + 3);
    const land = () => {
      label.setText(fillText(template, { amount: paid })).setScale(PAY.punch);
      s.tweens.add({ targets: label, scale: 1, duration: PAY.punchMs, ease: 'Back.Out' });
      if (paid > 0) getSfx().play('cash', { freqScale: 1.5 });
      s.time.delayedCall(hintBeforeMs, () => this.showHint());
    };
    if (paid <= 0) {
      label.setColor('#A9A9B3'); // a worse retake (or a miss) honestly pays nothing: no fake ticking
      return land();
    }
    const ticks = Math.min(PAY.maxTicks, paid);
    const tickMs = payCountMs / ticks;
    for (let i = 1; i < ticks; i++) {
      s.time.delayedCall(i * tickMs, () => {
        label.setText(fillText(template, { amount: Math.round((paid * i) / ticks) }));
        getSfx().play('cash', { freqScale: 1 + i * 0.04 });
      });
    }
    s.time.delayedCall(payCountMs, land);
  }

  private showHint(): void {
    this.speed = 1;
    this.setTimeScale(1);
    const hint = this.scene.add
      .text(PANEL_X, HINT.y, this.opts.ui.shoot.backToTown, { ...TEXT, fontSize: '11px', color: '#A9A9B3' })
      .setOrigin(0.5)
      .setDepth(DEPTH + 3);
    this.scene.tweens.add({ targets: hint, alpha: 0.35, duration: this.opts.pacing.hintBlinkMs, yoyo: true, repeat: -1 });
    this.phase = 'done';
  }
}
