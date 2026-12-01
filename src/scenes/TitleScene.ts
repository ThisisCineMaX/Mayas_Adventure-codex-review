import Phaser from 'phaser';
import { getSfx, MUTE_CODE } from '../audio/sfx';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { confirmAdult, isAdultConfirmed } from '../game/ageFlag';
import { GameEvents, type Toast } from '../game/events';
import { hasSlot, loadSlot, writeSlot } from '../game/saveSlot';
import { getSession, initSession } from '../game/session';
import { latchKeys, type PressLatch } from '../ui/pressLatch';
import type { TownData } from './TownScene';

const FONT = 'monospace';
const BLINK_MS = 600;

type Phase = 'title' | 'gate' | 'menu';

/** Title screen, then the 18+ age gate (skipped once confirmed), then Continue / New game when a save exists. */
export class TitleScene extends Phaser.Scene {
  private presses!: PressLatch;
  private phase: Phase = 'title';
  private choice = 0;
  private justOpened = false;
  /** Whatever the current phase drew; cleared when the next phase opens. */
  private panel: Phaser.GameObjects.GameObject[] = [];
  private labels: string[] = [];
  /** The menu offers Continue (first option) only when the save loads. */
  private canContinue = false;
  private options: Phaser.GameObjects.Text[] = [];
  private refusedText: Phaser.GameObjects.Text | null = null;

  constructor() {
    super('Title');
  }

  create(): void {
    const { ui } = getSession().db;
    this.phase = 'title';
    this.choice = 0;
    this.panel = [];
    this.options = [];
    this.refusedText = null;

    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'bg_pier_placeholder').setAlpha(0.35);
    this.add.sprite(110, GAME_HEIGHT - 100, 'maya').setScale(3).play('maya:idle-down');

    const cx = GAME_WIDTH / 2;
    this.add.text(cx, 90, ui.title.name, { fontFamily: FONT, fontSize: '36px', color: '#ffd166', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5);
    this.add.text(cx, 140, ui.title.tagline, { fontFamily: FONT, fontSize: '12px', color: '#f0f0f0', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);
    const press = this.add.text(cx, 270, ui.title.pressKey, { fontFamily: FONT, fontSize: '14px', color: '#ffffff', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);
    this.tweens.add({ targets: press, alpha: 0, duration: BLINK_MS, yoyo: true, repeat: -1 });
    this.panel.push(press);

    this.input.keyboard!.addCapture('SPACE,UP,DOWN');
    this.presses = latchKeys(this.input.keyboard!, ['SPACE', 'E', 'UP', 'DOWN', 'W', 'S']);
    const keyboard = this.input.keyboard!;
    const onAnyKey = (e: KeyboardEvent): void => {
      if (e.code === MUTE_CODE) return; // M only toggles sound (handled globally), it doesn't start the game
      keyboard.off('keydown', onAnyKey);
      void getSfx().unlock();
      getSfx().play('confirm');
      this.presses.clear();
      if (isAdultConfirmed()) this.afterGate();
      else this.showGate();
    };
    keyboard.on('keydown', onAnyKey);
  }

  override update(): void {
    if (this.phase === 'title') return;
    if (this.justOpened) {
      // The key that opened this phase also reaches the latch (keydown-SPACE fires after the generic keydown).
      this.justOpened = false;
      this.presses.clear();
      return;
    }
    const up = this.presses.consumeAny('UP', 'W');
    const down = this.presses.consumeAny('DOWN', 'S');
    if (up || down) {
      this.choice = (this.choice + 1) % this.labels.length;
      this.refreshOptions();
      getSfx().play('select');
    }
    if (this.presses.consumeAny('SPACE', 'E')) this.confirmChoice();
  }

  private openPhase(phase: Phase, labels: string[], top: number): void {
    this.phase = phase;
    this.justOpened = true;
    this.choice = 0;
    for (const o of this.panel) o.destroy();
    this.panel = [];
    this.labels = labels;
    this.options = labels.map((_, i) =>
      this.add.text(GAME_WIDTH / 2, top + i * 26, '', { fontFamily: FONT, fontSize: '16px', color: '#ffffff' }).setOrigin(0.5),
    );
    this.panel.push(...this.options);
    this.refreshOptions();
  }

  private showGate(): void {
    const { ui } = getSession().db;
    const cx = GAME_WIDTH / 2;
    // Drawn before openPhase adds the options, so the options sit on top of it.
    const box = this.add.rectangle(cx, 205, 480, 250, 0x000000, 0.96).setStrokeStyle(2, 0xffd166);
    this.openPhase('gate', [ui.ageGate.yes, ui.ageGate.no], 220);
    this.refusedText = this.add
      .text(cx, 300, '', { fontFamily: FONT, fontSize: '11px', color: '#ff6b6b', align: 'center', wordWrap: { width: 440 } })
      .setOrigin(0.5);
    this.panel.push(
      box,
      this.add.text(cx, 112, ui.ageGate.question, { fontFamily: FONT, fontSize: '20px', color: '#ffd166' }).setOrigin(0.5),
      this.add.text(cx, 168, ui.ageGate.details, { fontFamily: FONT, fontSize: '11px', color: '#f0f0f0', align: 'center', wordWrap: { width: 440 } }).setOrigin(0.5),
      this.refusedText,
    );
  }

  /** Past the gate: offer Continue / New game when a save exists, else start a new game. */
  private afterGate(): void {
    const { ui } = getSession().db;
    const { db } = getSession();
    this.canContinue = loadSlot(db) !== null;
    if (this.canContinue) return this.openPhase('menu', [ui.title.continue, ui.title.newGame], 250);
    if (!hasSlot()) return this.newGame();
    // A save exists but is broken: only New game, and say why once.
    this.openPhase('menu', [ui.title.newGame], 250);
    this.game.events.emit(GameEvents.Toast, { text: ui.title.saveBroken } satisfies Toast);
  }

  private refreshOptions(): void {
    this.options.forEach((t, i) => {
      const on = i === this.choice;
      t.setText(`${on ? '> ' : '  '}${this.labels[i] ?? ''}${on ? ' <' : '  '}`);
      t.setColor(on ? '#ffd166' : '#aaaaaa');
    });
  }

  private confirmChoice(): void {
    const { ui } = getSession().db;
    if (this.phase === 'menu') {
      getSfx().play('confirm');
      if (this.canContinue && this.choice === 0) this.continueGame();
      else this.newGame();
    } else if (this.choice === 0) {
      getSfx().play('confirm');
      confirmAdult();
      this.afterGate();
    } else {
      getSfx().play('deny');
      this.refusedText?.setText(ui.ageGate.refused);
    }
  }

  /** Loads the save; a broken one says so and starts fresh instead. */
  private continueGame(): void {
    const { db } = getSession();
    const state = loadSlot(db);
    if (!state) {
      this.game.events.emit(GameEvents.Toast, { text: db.ui.title.saveBroken } satisfies Toast);
      return this.newGame();
    }
    initSession(db, state);
    this.enterGame();
  }

  private newGame(): void {
    // The old save stays until this fresh one overwrites it, right here.
    initSession(getSession().db);
    writeSlot(getSession().state);
    this.enterGame();
  }

  /** The Glorp intro plays until the intro_done flag is set; after that, straight to the saved place. */
  private enterGame(): void {
    const { state } = getSession();
    if (!state.flags.intro_done) {
      this.scene.start('Cutscene', { id: 'intro' });
      return;
    }
    this.scene.start('Town', { place: state.place } satisfies TownData);
    this.scene.launch('UI');
  }
}
