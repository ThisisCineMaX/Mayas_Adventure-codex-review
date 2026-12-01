import Phaser from 'phaser';
import { GAME_WIDTH } from '../config';
import { GameEvents, type SoundToggled, type Toast } from '../game/events';
import { getSession } from '../game/session';
import { toastDuration } from '../systems/toastTime';

const TOAST = { y: 30, fadeMs: 200, padX: 8, padY: 4 };

/**
 * An always-on overlay above every scene (launched by Boot, last in the scene list): shows short notices
 * such as "Sound off" when M is pressed or a GameEvents.Toast, whatever scene is running. It reads no input.
 */
export class ToastScene extends Phaser.Scene {
  private text!: Phaser.GameObjects.Text;
  private hide: Phaser.Time.TimerEvent | null = null;

  constructor() {
    super('Toast');
  }

  create(): void {
    this.text = this.add
      .text(GAME_WIDTH / 2, TOAST.y, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#F4ECD8',
        backgroundColor: '#1A1A1FCC',
        padding: { x: TOAST.padX, y: TOAST.padY },
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(10000)
      .setVisible(false);
    const onSound = ({ muted }: SoundToggled) => {
      const { ui } = getSession().db;
      this.show(muted ? ui.sound.off : ui.sound.on);
    };
    const onToast = ({ text }: Toast) => this.show(text);
    this.game.events.on(GameEvents.SoundToggled, onSound);
    this.game.events.on(GameEvents.Toast, onToast);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(GameEvents.SoundToggled, onSound);
      this.game.events.off(GameEvents.Toast, onToast);
    });
  }

  show(message: string): void {
    this.tweens.killTweensOf(this.text);
    this.hide?.remove();
    this.text.setText(message).setAlpha(1).setVisible(true);
    this.hide = this.time.delayedCall(toastDuration(message, getSession().db.tuning.hud.toastMs), () => {
      this.tweens.add({ targets: this.text, alpha: 0, duration: TOAST.fadeMs, onComplete: () => this.text.setVisible(false) });
    });
  }
}
