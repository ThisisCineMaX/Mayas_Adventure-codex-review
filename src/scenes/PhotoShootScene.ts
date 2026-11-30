import Phaser from 'phaser';
import { getSfx } from '../audio/sfx';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { Shoot } from '../content/schema';
import { GameEvents, type ShootFinished } from '../game/events';
import { feetOriginY, speakerInfo } from '../content/registry';
import { writeSlot } from '../game/saveSlot';
import { getSession } from '../game/session';
import type { MoveInput } from '../systems/movement';
import { createRng } from '../systems/rng';
import type { Point, Rect } from '../systems/shoot/geometry';
import { pathPosition } from '../systems/shoot/path';
import { PoseTimeline } from '../systems/shoot/poses';
import { scoreShot, type ShotResult } from '../systems/shoot/scoring';
import { ShootSession } from '../systems/shoot/session';
import { settleShoot } from '../systems/shoot/settle';
import { latchKeys, type PressLatch } from '../ui/pressLatch';
import { PhotoReveal } from '../ui/PhotoReveal';
import { STAR_STAGGER_MS, StarRating } from '../ui/StarRating';
import { Viewfinder } from '../ui/Viewfinder';

type Phase = 'live' | 'review' | 'reveal';
type HeldKeys = Record<'W' | 'A' | 'S' | 'D' | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT', Phaser.Input.Keyboard.Key>;

const BOUNDS: Rect = { x: 0, y: 0, w: GAME_WIDTH, h: GAME_HEIGHT };
const PROP_STROKE = 2;

/** The photo shoot: frame the subject with the viewfinder and snap at the right moment. 3 shots, best one counts. */
export class PhotoShootScene extends Phaser.Scene {
  private shoot!: Shoot;
  private phase: Phase = 'live';
  private session!: ShootSession;
  private timeline!: PoseTimeline;
  private walked = 0;
  private lastPoseState = '';
  private reviewUntil = 0;
  /** True once this shoot's result is recorded and paid; guards against ever paying twice. */
  private settled = false;
  private reveal: PhotoReveal | null = null;

  private subject!: Phaser.GameObjects.Sprite;
  private spriteId = '';
  /** The shoot's optional placeholder prop (subject.prop), e.g. the baguette. */
  private prop: Phaser.GameObjects.Rectangle | null = null;
  private cue!: Phaser.GameObjects.Text;
  private viewfinder!: Viewfinder;
  private shotsHud!: Phaser.GameObjects.Text;
  private controlsHint!: Phaser.GameObjects.Text;
  private flash!: Phaser.GameObjects.Rectangle;
  private reviewStars!: StarRating;
  private reviewObjects: Phaser.GameObjects.GameObject[] = [];
  private debugText: Phaser.GameObjects.Text | null = null;
  private held!: HeldKeys;
  private presses!: PressLatch;

  constructor() {
    super('PhotoShoot');
  }

  init(data: { shootId: string }): void {
    const shoot = getSession().db.shoots.get(data.shootId);
    if (!shoot) throw new Error(`unknown shoot "${data.shootId}"`);
    this.shoot = shoot;
    this.phase = 'live';
    this.walked = 0;
    this.lastPoseState = '';
    this.reviewObjects = [];
    this.debugText = null;
    this.settled = false;
    this.reveal = null;
  }

  create(): void {
    const { db } = getSession();
    const { subject } = this.shoot;
    const npc = db.npcs.get(this.shoot.npc);
    const sprite = db.sprites.get(subject.sprite);
    if (!sprite) throw new Error(`unknown sprite "${subject.sprite}"`);

    // A reveal hurries the clock and tweens; a new shoot always starts at normal speed.
    this.time.timeScale = 1;
    this.tweens.timeScale = 1;
    this.add.image(0, 0, this.shoot.background).setOrigin(0).setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    this.spriteId = sprite.id;
    this.subject = this.add.sprite(0, 0, sprite.texture, 0).setOrigin(0.5, feetOriginY(sprite)).setScale(subject.scale).setDepth(100);
    if (npc?.tint) this.subject.setTint(parseInt(npc.tint.slice(1), 16));
    this.subject.play(`${sprite.id}:idle-down`);
    const color = (hex: string) => parseInt(hex.slice(1), 16);
    this.prop = subject.prop
      ? this.add
          .rectangle(0, 0, subject.prop.w, subject.prop.h, color(subject.prop.color))
          .setStrokeStyle(PROP_STROKE, color(subject.prop.stroke))
          .setDepth(101)
          .setAngle(subject.prop.angle)
      : null;
    this.cue = this.add
      .text(0, 0, '', {
        fontFamily: 'monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#FFE066',
        stroke: '#1A1A1F',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 1)
      .setDepth(102);

    this.viewfinder = new Viewfinder(this, this.shoot.viewfinder, BOUNDS);
    this.shotsHud = this.add
      .text(10, 8, '', { fontFamily: 'monospace', fontSize: '16px', color: '#F4ECD8', stroke: '#1A1A1F', strokeThickness: 3 })
      .setDepth(600);
    this.controlsHint = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 6, getSession().db.ui.shoot.controls, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#F4ECD8',
        stroke: '#1A1A1F',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 1)
      .setDepth(600);
    this.flash = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0xffffff).setOrigin(0).setDepth(2000).setAlpha(0);
    this.reviewStars = new StarRating(this, 28, 800);

    this.session = new ShootSession(this.shoot);
    this.timeline = new PoseTimeline(this.shoot.poses, createRng(Date.now()));
    const keyboard = this.input.keyboard!;
    this.held = keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as HeldKeys;
    keyboard.addCapture('SPACE,Q,E,ESC,F2');
    this.presses = latchKeys(keyboard, ['SPACE', 'Q', 'E', 'ESC', 'F2']);
    this.updateHud();
    this.placeSubject();
  }

  override update(time: number, delta: number): void {
    if (import.meta.env.DEV && this.presses.consume('F2')) this.toggleDebug();

    if (this.phase === 'reveal') {
      const presses = { space: this.presses.consume('SPACE'), esc: this.presses.consume('ESC') };
      this.presses.clear();
      if (this.reveal?.update(delta, presses)) this.leave();
      return;
    }
    if (this.phase === 'review') {
      this.presses.clear();
      if (time >= this.reviewUntil) this.endReview();
      return;
    }

    this.viewfinder.update(this.moveInput(), this.presses.consume('E'), this.presses.consume('Q'), delta);
    this.timeline.update(delta);
    const pose = this.timeline.current;
    if (pose.moves) this.walked += (this.shoot.subject.speed * delta) / 1000;
    this.placeSubject();
    this.updateDebug();

    if (this.presses.consume('SPACE')) this.takeShot();
    else if (this.presses.consume('ESC')) {
      if (this.session.shots.length > 0) this.showReveal();
      else this.leave();
    }
  }

  private moveInput(): MoveInput {
    const k = this.held;
    return {
      up: k.W.isDown || k.UP.isDown,
      down: k.S.isDown || k.DOWN.isDown,
      left: k.A.isDown || k.LEFT.isDown,
      right: k.D.isDown || k.RIGHT.isDown,
    };
  }

  /** The subject's hit box and face point in screen space, from its feet position. */
  private subjectGeometry(): { box: Rect; focus: Point } {
    const { box, focus } = this.shoot.subject;
    const b = { x: this.subject.x - box.w / 2, y: this.subject.y - box.h, w: box.w, h: box.h };
    return { box: b, focus: { x: b.x + focus.x, y: b.y + focus.y } };
  }

  private placeSubject(): void {
    const feet = pathPosition(this.shoot.subject.path, this.walked);
    this.subject.setPosition(Math.round(feet.x), Math.round(feet.y));
    const { box } = this.subjectGeometry();
    const pose = this.timeline.current;
    const prop = this.shoot.subject.prop;
    if (this.prop && prop) {
      const nudge = prop.fidget?.state === pose.state ? prop.fidget.px : 0;
      this.prop.setPosition(box.x + box.w / 2 + nudge, box.y + box.h * prop.yFrac - nudge);
    }
    this.cue.setPosition(box.x + box.w / 2, Math.max(26, box.y - 6)); // never above the screen edge
    const poseKey = `${pose.state}/${pose.phase}`;
    if (poseKey !== this.lastPoseState) {
      this.lastPoseState = poseKey;
      this.playPoseAnimation(pose.state, pose.phase === 'windup');
      this.cue
        .setText(pose.cue)
        .setFontSize(pose.phase === 'windup' ? '14px' : '18px')
        .setColor(pose.phase === 'windup' ? '#A9A9B3' : '#FFE066')
        .setScale(1.35);
      this.tweens.add({ targets: this.cue, scale: 1, duration: 120, ease: 'Back.Out' });
    }
  }

  /** Plays `<sprite>:<pose state>-down` when the sprite has it (art drops in by data alone), else idle. */
  private playPoseAnimation(state: string, windup: boolean): void {
    const poseAnim = `${this.spriteId}:${state}-down`;
    const key = !windup && this.anims.exists(poseAnim) ? poseAnim : `${this.spriteId}:idle-down`;
    this.subject.play(key, true);
  }

  private takeShot(): void {
    const { box, focus } = this.subjectGeometry();
    const result = scoreShot(this.viewfinder.frame, box, focus, this.timeline.current, this.shoot.scoring);
    this.session.takeShot(result);
    this.updateHud();
    const { flashMs, reviewHoldMs } = getSession().db.tuning.shoot;
    const sfx = getSfx();
    sfx.play('shutter');
    sfx.play('flash');
    this.flash.setAlpha(1);
    this.tweens.add({ targets: this.flash, alpha: 0, duration: flashMs });
    this.cameras.main.shake(120, 2 / GAME_WIDTH);
    this.showReview(result);
    this.phase = 'review';
    this.reviewUntil = this.time.now + reviewHoldMs;
  }

  private showReview(result: ShotResult): void {
    const frame = this.viewfinder.frame;
    const cx = frame.x + frame.w / 2;
    const top = Math.max(30, frame.y + 24);
    this.reviewStars.show(result.stars, cx, top);
    for (let i = 0; i < result.stars; i++) {
      this.time.delayedCall(i * STAR_STAGGER_MS, () => getSfx().play('star', { freqScale: 1 + i * 0.25 }));
    }
    const { ui } = getSession().db;
    const bar = (y: number, label: string, value: number) => {
      const x = cx - 60;
      this.reviewObjects.push(
        this.add.text(x - 6, y, label, { fontFamily: 'monospace', fontSize: '9px', color: '#F4ECD8', stroke: '#1A1A1F', strokeThickness: 3 }).setOrigin(1, 0.5).setDepth(800),
        this.add.rectangle(x, y, 120, 6, 0x1a1a1f, 0.9).setOrigin(0, 0.5).setDepth(800),
        this.add.rectangle(x, y, 120 * value, 6, 0xffe066).setOrigin(0, 0.5).setDepth(801),
      );
    };
    bar(top + 26, ui.shoot.framing, result.framing);
    bar(top + 38, ui.shoot.timing, result.timing);
  }

  private endReview(): void {
    this.reviewStars.clear();
    for (const o of this.reviewObjects) o.destroy();
    this.reviewObjects = [];
    if (this.session.done) this.showReveal();
    else this.phase = 'live';
  }

  /** Records and pays the best shot exactly once, then hands the screen to the developing polaroid. */
  private showReveal(): void {
    const best = this.session.best;
    if (!best) return this.leave();
    if (this.settled) return;
    this.settled = true;
    this.phase = 'reveal';
    this.presses.clear();
    // She is in the photo now: clear the set so the reveal plays over the empty pier.
    for (const o of [this.subject, this.prop, this.cue, this.shotsHud, this.controlsHint]) o?.setVisible(false);
    this.viewfinder.setVisible(false);
    const { db, state } = getSession();
    const settlement = settleShoot(state, db, this.shoot.id, { stars: best.stars, total: best.total });
    writeSlot(state);
    this.reveal = new PhotoReveal(this, {
      ui: db.ui,
      shootTuning: db.tuning.shoot,
      pacing: db.tuning.reveal,
      charsPerSecond: db.tuning.dialogue.charsPerSecond,
      settlement,
      reviewer: speakerInfo(db, this.shoot.reviewer),
      emptyImage: this.shoot.background,
    });
  }

  /** Back to town. Any result was already recorded when the reveal started. */
  private leave(): void {
    const payload: ShootFinished = { shootId: this.shoot.id };
    this.scene.stop();
    this.game.events.emit(GameEvents.ShootFinished, payload);
  }

  private updateHud(): void {
    const used = this.session.shots.length;
    this.shotsHud.setText(Array.from({ length: this.shoot.shots }, (_, i) => (i < this.shoot.shots - used ? '◉' : '○')).join(' '));
  }

  private toggleDebug(): void {
    if (this.debugText) {
      this.debugText.destroy();
      this.debugText = null;
      return;
    }
    this.debugText = this.add
      .text(GAME_WIDTH - 8, 8, '', { fontFamily: 'monospace', fontSize: '10px', color: '#7FFFD4', backgroundColor: '#000000AA', align: 'right' })
      .setOrigin(1, 0)
      .setDepth(3000);
  }

  private updateDebug(): void {
    if (!this.debugText) return;
    const { box, focus } = this.subjectGeometry();
    const pose = this.timeline.current;
    const r = scoreShot(this.viewfinder.frame, box, focus, pose, this.shoot.scoring);
    const best = getSession().state.shoots[this.shoot.id];
    this.debugText.setText(
      [
        `pose ${pose.state} ${(pose.progress * 100).toFixed(0)}%`,
        `framing ${r.framing.toFixed(2)}  timing ${r.timing.toFixed(2)}`,
        `total ${r.total.toFixed(2)}  → ${r.stars}★`,
        `stored best ${best ? `${best.bestStars}★ ${best.bestScore.toFixed(2)}` : 'none'}`,
      ].join('\n'),
    );
  }
}
