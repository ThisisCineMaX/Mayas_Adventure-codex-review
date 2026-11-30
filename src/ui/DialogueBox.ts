import Phaser from 'phaser';
import { getSfx } from '../audio/sfx';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { GameEvents, type DialogueClosed } from '../game/events';
import type { DialogueRunner, DialogueView } from '../systems/dialogue';
import { latchKeys, type PressLatch } from './pressLatch';

const PANEL = { x: 20, w: GAME_WIDTH - 40, h: 88 };
const PANEL_Y = GAME_HEIGHT - PANEL.h - 8;
const PORTRAIT = 64;
const PORTRAIT_SHIFT = PORTRAIT + 10;
const TEXT_STYLE = { fontFamily: 'monospace', fontSize: '12px', color: '#F4ECD8', wordWrap: { width: PANEL.w - 24 } };

export type DialogueBoxOptions = {
  /** Image key of the speaker's portrait, or null for none. */
  portraitFor?: (speakerId: string) => string | null;
  /** Called instead of emitting GameEvents.DialogueClosed (cutscenes use this). */
  /** Text appended to the speaker's name in the name plate (e.g. hearts), or '' for none. */
  nameSuffix?: (speakerId: string) => string;
  onClose?: (payload: DialogueClosed) => void;
};

/** Bottom-of-screen dialogue: typewriter text, speaker name, choices picked with up/down + Space/E. */
export class DialogueBox {
  private readonly root: Phaser.GameObjects.Container;
  private readonly name: Phaser.GameObjects.Text;
  private readonly body: Phaser.GameObjects.Text;
  private readonly portrait: Phaser.GameObjects.Image;
  private readonly choiceTexts: Phaser.GameObjects.Text[] = [];
  private readonly presses: PressLatch;
  private runner: DialogueRunner | null = null;
  private view: DialogueView | null = null;
  private shownChars = 0;
  private selected = 0;
  private blipped = 0;
  private textShift = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly charsPerSecond: number,
    private readonly blipHz: (speakerId: string) => number,
    private readonly options: DialogueBoxOptions = {},
  ) {
    const panel = scene.add
      .rectangle(PANEL.x, PANEL_Y, PANEL.w, PANEL.h, 0x1a1a1f, 0.94)
      .setOrigin(0)
      .setStrokeStyle(2, 0xf4ecd8);
    const tab = scene.add.rectangle(PANEL.x + 8, PANEL_Y - 14, 150, 16, 0xd9666e).setOrigin(0);
    this.name = scene.add.text(PANEL.x + 14, PANEL_Y - 13, '', { ...TEXT_STYLE, fontStyle: 'bold', color: '#FFFFFF' });
    this.body = scene.add.text(PANEL.x + 12, PANEL_Y + 10, '', TEXT_STYLE);
    this.portrait = scene.add.image(PANEL.x + 8, PANEL_Y + 12, '__DEFAULT').setOrigin(0).setVisible(false);
    this.root = scene.add.container(0, 0, [panel, tab, this.name, this.body, this.portrait]).setVisible(false);
    const keyboard = scene.input.keyboard!;
    keyboard.addCapture('SPACE,E,UP,DOWN,W,S');
    this.presses = latchKeys(keyboard, ['SPACE', 'E', 'UP', 'DOWN', 'W', 'S']);
  }

  get isOpen(): boolean {
    return this.runner !== null;
  }

  open(runner: DialogueRunner): void {
    this.runner = runner;
    this.presses.clear(); // the key that opened the box must not also advance it
    this.root.setVisible(true);
    this.show(runner.start());
  }

  update(deltaMs: number): void {
    if (!this.runner || !this.view) return;
    const full = this.view.text.length;
    if (this.shownChars < full) {
      this.shownChars = Math.min(full, this.shownChars + (deltaMs / 1000) * this.charsPerSecond);
      const revealed = this.view.text.slice(0, Math.floor(this.shownChars));
      this.body.setText(revealed);
      this.blipFor(revealed);
      if (this.shownChars >= full) this.renderChoices();
    }

    const confirm = this.presses.consumeAny('SPACE', 'E');
    const typing = this.shownChars < full;
    if (!typing && this.view.choices.length > 0) {
      const n = this.view.choices.length;
      if (this.presses.consumeAny('UP', 'W')) this.move((this.selected + n - 1) % n);
      if (this.presses.consumeAny('DOWN', 'S')) this.move((this.selected + 1) % n);
    } else {
      // No choices on screen: drop arrow presses so they can't pre-select a choice that appears later.
      this.presses.consumeAny('UP', 'W', 'DOWN', 'S');
    }
    if (!confirm) return;
    if (typing) {
      this.shownChars = full;
      this.body.setText(this.view.text);
      this.renderChoices();
      return;
    }
    getSfx().play('confirm');
    const choice = this.view.choices[this.selected];
    const next = this.runner.advance(choice?.index);
    if (next) this.show(next);
    else this.close();
  }

  private show(view: DialogueView): void {
    this.view = view;
    this.shownChars = 0;
    this.selected = 0;
    this.blipped = 0;
    this.name.setText(view.speaker + (this.options.nameSuffix?.(view.speakerId) ?? ''));
    this.applyPortrait(view.speakerId);
    this.body.setText('');
    this.clearChoices();
  }

  /** Shows the speaker's 64x64 portrait at the left and shifts the text right; no portrait = full width. */
  private applyPortrait(speakerId: string): void {
    const key = this.options.portraitFor?.(speakerId) ?? null;
    const shift = key ? PORTRAIT_SHIFT : 0;
    if (key) this.portrait.setTexture(key).setDisplaySize(PORTRAIT, PORTRAIT);
    this.portrait.setVisible(key !== null);
    this.body.setX(PANEL.x + 12 + shift).setWordWrapWidth(PANEL.w - 24 - shift);
    this.textShift = shift;
  }

  private renderChoices(): void {
    this.clearChoices();
    const top = this.body.y + this.body.height + 6;
    this.view?.choices.forEach((c, i) => {
      const t = this.scene.add.text(PANEL.x + 24 + this.textShift, top + i * 15, c.text, TEXT_STYLE);
      this.choiceTexts.push(t);
      this.root.add(t);
    });
    this.select(0);
  }

  /** One blip per two newly revealed visible characters, at the current speaker's pitch. */
  private blipFor(revealed: string): void {
    const visible = revealed.replace(/\s/g, '').length;
    if (visible - this.blipped < 2) return;
    this.blipped = visible;
    getSfx().blip(this.blipHz(this.view?.speakerId ?? ''));
  }

  private move(i: number): void {
    getSfx().play('select');
    this.select(i);
  }

  private select(i: number): void {
    this.selected = i;
    this.choiceTexts.forEach((t, j) => {
      const text = this.view?.choices[j]?.text ?? '';
      t.setText(j === i ? `> ${text}` : `  ${text}`).setColor(j === i ? '#FFE066' : '#A9A9B3');
    });
  }

  private clearChoices(): void {
    for (const t of this.choiceTexts) t.destroy();
    this.choiceTexts.length = 0;
  }

  private close(): void {
    const payload: DialogueClosed = { pendingShoot: this.runner?.pendingShoot ?? null, pendingShop: this.runner?.pendingShop ?? null };
    this.runner = null;
    this.view = null;
    this.clearChoices();
    this.root.setVisible(false);
    if (this.options.onClose) this.options.onClose(payload);
    else this.scene.game.events.emit(GameEvents.DialogueClosed, payload);
  }

}
