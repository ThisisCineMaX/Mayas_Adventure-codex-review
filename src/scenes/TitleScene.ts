import Phaser from 'phaser';
import { getSfx, MUTE_CODE } from '../audio/sfx';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { confirmAdult, isAdultConfirmed } from '../game/ageFlag';
import { getSession } from '../game/session';
import { latchKeys, type PressLatch } from '../ui/pressLatch';

const FONT = 'monospace';
const BLINK_MS = 600;

type Phase = 'title' | 'gate';

/** Title screen, then the 18+ age gate (skipped once confirmed), then the game. */
export class TitleScene extends Phaser.Scene {
  private presses!: PressLatch;
  private phase: Phase = 'title';
  private choice = 0;
  private justOpened = false;
  private gateObjects: Phaser.GameObjects.GameObject[] = [];
  private options: Phaser.GameObjects.Text[] = [];
  private refusedText: Phaser.GameObjects.Text | null = null;

  constructor() {
    super('Title');
  }

  create(): void {
    const { ui } = getSession().db;
    this.phase = 'title';
    this.choice = 0;
    this.gateObjects = [];
    this.options = [];
    this.refusedText = null;

    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'bg_pier_placeholder').setAlpha(0.35);
    this.add.sprite(110, GAME_HEIGHT - 100, 'maya').setScale(3).play('maya:idle-down');

    const cx = GAME_WIDTH / 2;
    this.add.text(cx, 90, ui.title.name, { fontFamily: FONT, fontSize: '36px', color: '#ffd166', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5);
    this.add.text(cx, 140, ui.title.tagline, { fontFamily: FONT, fontSize: '12px', color: '#f0f0f0', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);
    const press = this.add.text(cx, 270, ui.title.pressKey, { fontFamily: FONT, fontSize: '14px', color: '#ffffff', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);
    this.tweens.add({ targets: press, alpha: 0, duration: BLINK_MS, yoyo: true, repeat: -1 });
    this.gateObjects.push(press);

    this.input.keyboard!.addCapture('SPACE,UP,DOWN');
    this.presses = latchKeys(this.input.keyboard!, ['SPACE', 'E', 'UP', 'DOWN', 'W', 'S']);
    const keyboard = this.input.keyboard!;
    const onAnyKey = (e: KeyboardEvent): void => {
      if (e.code === MUTE_CODE) return; // M only toggles sound (handled globally), it doesn't start the game
      keyboard.off('keydown', onAnyKey);
      void getSfx().unlock();
      getSfx().play('confirm');
      this.presses.clear();
      if (isAdultConfirmed()) this.startGame();
      else this.showGate();
    };
    keyboard.on('keydown', onAnyKey);
  }

  override update(): void {
    if (this.phase !== 'gate') return;
    if (this.justOpened) {
      // The key that left the title also reaches the latch (keydown-SPACE fires after the generic keydown).
      this.justOpened = false;
      this.presses.clear();
      return;
    }
    const up = this.presses.consumeAny('UP', 'W');
    const down = this.presses.consumeAny('DOWN', 'S');
    if (up || down) {
      this.choice = 1 - this.choice;
      this.refreshOptions();
      getSfx().play('select');
    }
    if (this.presses.consumeAny('SPACE', 'E')) this.confirmChoice();
  }

  private showGate(): void {
    const { ui } = getSession().db;
    this.phase = 'gate';
    this.justOpened = true;
    for (const o of this.gateObjects) o.destroy();
    this.gateObjects = [];
    const cx = GAME_WIDTH / 2;
    this.add.rectangle(cx, 205, 480, 250, 0x000000, 0.96).setStrokeStyle(2, 0xffd166);
    this.add.text(cx, 112, ui.ageGate.question, { fontFamily: FONT, fontSize: '20px', color: '#ffd166' }).setOrigin(0.5);
    this.add.text(cx, 168, ui.ageGate.details, { fontFamily: FONT, fontSize: '11px', color: '#f0f0f0', align: 'center', wordWrap: { width: 440 } }).setOrigin(0.5);
    this.options = [ui.ageGate.yes, ui.ageGate.no].map((label, i) =>
      this.add.text(cx, 220 + i * 26, label, { fontFamily: FONT, fontSize: '16px', color: '#ffffff' }).setOrigin(0.5),
    );
    this.refusedText = this.add
      .text(cx, 300, '', { fontFamily: FONT, fontSize: '11px', color: '#ff6b6b', align: 'center', wordWrap: { width: 440 } })
      .setOrigin(0.5);
    this.refreshOptions();
  }

  private refreshOptions(): void {
    const { ui } = getSession().db;
    const labels = [ui.ageGate.yes, ui.ageGate.no];
    this.options.forEach((t, i) => {
      const on = i === this.choice;
      t.setText(`${on ? '> ' : '  '}${labels[i] ?? ''}${on ? ' <' : '  '}`);
      t.setColor(on ? '#ffd166' : '#aaaaaa');
    });
  }

  private confirmChoice(): void {
    const { ui } = getSession().db;
    if (this.choice === 0) {
      getSfx().play('confirm');
      confirmAdult();
      this.startGame();
    } else {
      getSfx().play('deny');
      this.refusedText?.setText(ui.ageGate.refused);
    }
  }

  /** The Glorp intro plays until the intro_done flag is set; after that, straight to town. */
  private startGame(): void {
    if (!getSession().state.flags.intro_done) {
      this.scene.start('Cutscene', { id: 'intro' });
      return;
    }
    this.scene.start('Town');
    this.scene.launch('UI');
  }
}
