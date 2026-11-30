import Phaser from 'phaser';
import { getSfx } from '../audio/sfx';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { speakerName } from '../content/registry';
import { fillText } from '../content/text';
import { GameEvents } from '../game/events';
import { getSession } from '../game/session';
import { boardCards, buyNudge } from '../systems/board';
import { nudgeFeedback } from '../systems/storeFeedback';
import { latchKeys, type PressLatch } from '../ui/pressLatch';

const INK = { fontFamily: 'monospace', color: '#2A1D12' };
const LIGHT = { fontFamily: 'monospace', color: '#F4ECD8', stroke: '#1A1A1F', strokeThickness: 3 };
const CARD = { x: 30, y: 56, w: 280, h: 118, gapX: 20, gapY: 14, cols: 2 };

/** The scandal board: a corkboard with the contract card and one card per active quest. Arrows select, H buys a hint, Esc or J closes. */
export class BoardScene extends Phaser.Scene {
  private presses!: PressLatch;
  private index = 0;
  private message = '';
  private objs: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('Board');
  }

  create(): void {
    this.index = 0;
    this.message = '';
    this.objs = [];
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x6b4a2b).setOrigin(0);
    this.input.keyboard!.addCapture('SPACE,LEFT,RIGHT,UP,DOWN');
    this.presses = latchKeys(this.input.keyboard!, ['LEFT', 'RIGHT', 'UP', 'DOWN', 'A', 'D', 'W', 'S', 'H', 'ESC', 'J']);
    this.render();
  }

  override update(): void {
    if (this.presses.consumeAny('ESC', 'J')) return this.close();
    const { db, state } = getSession();
    const n = boardCards(db, state).length;
    const dx = (this.presses.consumeAny('RIGHT', 'D') ? 1 : 0) - (this.presses.consumeAny('LEFT', 'A') ? 1 : 0);
    const dy = (this.presses.consumeAny('DOWN', 'S') ? 1 : 0) - (this.presses.consumeAny('UP', 'W') ? 1 : 0);
    const next = Math.min(Math.max(this.index + dx + dy * CARD.cols, 0), Math.max(n - 1, 0));
    if (n > 0 && next !== this.index) {
      this.index = next;
      this.message = '';
      getSfx().play('select');
      this.render();
    }
    if (this.presses.consume('H')) this.buyHint();
  }

  private close(): void {
    getSfx().play('confirm');
    this.game.events.emit(GameEvents.BoardClosed);
    this.scene.stop();
  }

  private buyHint(): void {
    const { db, state } = getSession();
    const card = boardCards(db, state)[this.index];
    if (card?.kind !== 'quest') return;
    const fb = nudgeFeedback(buyNudge(state, db, card.questId));
    getSfx().play(fb.sound);
    this.message = fb.line ? db.ui.board[fb.line] : '';
    this.render();
  }

  private render(): void {
    const { db, state } = getSession();
    for (const o of this.objs) o.destroy();
    this.objs = [];
    const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => {
      this.objs.push(o);
      return o;
    };
    const ui = db.ui.board;
    add(this.add.text(GAME_WIDTH / 2, 20, ui.title, { ...LIGHT, fontSize: '22px', fontStyle: 'bold', color: '#FFE066' }).setOrigin(0.5));
    add(this.add.text(GAME_WIDTH - 10, GAME_HEIGHT - 8, ui.closeHint, { ...LIGHT, fontSize: '11px', color: '#D8C9A8' }).setOrigin(1, 1));
    const cards = boardCards(db, state);
    if (cards.length === 0) {
      add(this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, ui.empty, { ...LIGHT, fontSize: '16px' }).setOrigin(0.5));
      return;
    }
    const pos = (i: number) => ({ x: CARD.x + (i % CARD.cols) * (CARD.w + CARD.gapX), y: CARD.y + Math.floor(i / CARD.cols) * (CARD.h + CARD.gapY) });
    // Red string between neighbouring cards: decoration only, drawn under the cards.
    const string = add(this.add.graphics());
    string.lineStyle(2, 0xc0392b, 0.9);
    for (let i = 1; i < cards.length; i++) {
      const a = pos(i - 1);
      const b = pos(i);
      string.lineBetween(a.x + CARD.w / 2, a.y + 6, b.x + CARD.w / 2, b.y + 6);
    }
    cards.forEach((card, i) => {
      const { x, y } = pos(i);
      const fill = card.kind === 'contract' ? 0xf7e8a6 : 0xf4ecd8;
      add(this.add.rectangle(x, y, CARD.w, CARD.h, fill).setOrigin(0).setStrokeStyle(3, i === this.index ? 0xffe066 : 0x3a2a1a));
      add(this.add.circle(x + CARD.w / 2, y + 6, 4, 0xc0392b));
      const wrap = { width: CARD.w - 20 };
      add(this.add.text(x + 10, y + 16, card.title, { ...INK, fontSize: '14px', fontStyle: 'bold' }));
      if (card.kind === 'contract') {
        add(this.add.text(x + 10, y + 40, fillText(ui.contract, { shot: String(card.shot), total: String(card.total) }), { ...INK, fontSize: '12px', wordWrap: wrap }));
        return;
      }
      add(this.add.text(x + 10, y + 34, fillText(ui.giver, { name: speakerName(db, card.giver) }), { ...INK, fontSize: '11px', color: '#7A5A3A' }));
      add(this.add.text(x + 10, y + 50, card.hint, { ...INK, fontSize: '11px', wordWrap: wrap }));
      if (card.nudge) add(this.add.text(x + 10, y + 82, card.nudge, { ...INK, fontSize: '11px', fontStyle: 'italic', color: '#8A2A20', wordWrap: wrap }));
      else if (card.nudgeAvailable && i === this.index) {
        const price = String(db.tuning.economy.hintPrice);
        add(this.add.text(x + 10, y + CARD.h - 16, fillText(ui.buyNudge, { amount: price }), { ...INK, fontSize: '11px', color: '#2A6A2A' }));
      }
    });
    if (this.message) add(this.add.text(10, GAME_HEIGHT - 8, this.message, { ...LIGHT, fontSize: '12px', color: '#FFD0D0' }).setOrigin(0, 1));
  }
}
