import Phaser from 'phaser';
import type { Direction, Sprite } from '../content/schema';
import { moveVector } from '../systems/movement';

type Keys = Record<'W' | 'A' | 'S' | 'D' | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT', Phaser.Input.Keyboard.Key>;
const CAMERA_POSES = { idle: 'hold', walk: 'carry' } as const;

/** Maya in town: arrows/WASD movement, 4-direction animations, feet-only collision box. */
export class Player extends Phaser.Physics.Arcade.Sprite {
  private _facing: Direction = 'down';
  private frozen = false;
  private cameraRaised = false;
  private readonly keys: Keys;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly sprite: Sprite,
    private readonly speed: number,
  ) {
    super(scene, x, y, sprite.texture, 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    // (x, y) is where her feet touch the ground.
    this.setOrigin(0.5, 1);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(sprite.body.w, sprite.body.h, false);
    body.setOffset(sprite.body.offsetX, sprite.body.offsetY);
    this.setCollideWorldBounds(true);
    this.keys = scene.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as Keys;
    this.play(this.animKey('idle'));
  }

  get facing(): Direction {
    return this._facing;
  }

  toggleCamera(): void {
    const action = this.anims.currentAnim?.key === this.animKey('walk') ? 'walk' : 'idle';
    // Phaser numbers AnimationFrames from one, but play() takes a zero-based startFrame.
    const startFrame = (this.anims.currentFrame?.index ?? 1) - 1;
    this.cameraRaised = !this.cameraRaised;
    this.play({ key: this.animKey(action), startFrame });
  }

  /** Stops movement while dialogue or a scene change is happening. */
  setFrozen(frozen: boolean): void {
    this.frozen = frozen;
    if (frozen) {
      this.setVelocity(0, 0);
      this.play(this.animKey('idle'), true);
    }
  }

  /** Turns to face a direction without moving (e.g. towards whoever she talks to). */
  face(direction: Direction): void {
    this._facing = direction;
    this.play(this.animKey('idle'), true);
  }

  protected override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    this.setDepth(this.y);
    if (this.frozen) return;
    const k = this.keys;
    const move = moveVector(
      {
        up: k.W.isDown || k.UP.isDown,
        down: k.S.isDown || k.DOWN.isDown,
        left: k.A.isDown || k.LEFT.isDown,
        right: k.D.isDown || k.RIGHT.isDown,
      },
      this.speed,
      this._facing,
    );
    this._facing = move.facing;
    this.setVelocity(move.vx, move.vy);
    this.play(this.animKey(move.moving ? 'walk' : 'idle'), true);
  }

  private animKey(action: 'idle' | 'walk'): string {
    const pose = this.cameraRaised ? CAMERA_POSES[action] : action;
    return `${this.sprite.id}:${pose}-${this._facing}`;
  }
}
