import Phaser from 'phaser';
import { getSfx } from '../audio/sfx';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { fillText } from '../content/text';
import { GameEvents } from '../game/events';
import { getSession } from '../game/session';
import { itemCount } from '../systems/inventory';
import { buy, shopStock } from '../systems/shop';
import { buyFeedback } from '../systems/storeFeedback';
import { latchKeys, type PressLatch } from '../ui/pressLatch';

export type ShopData = { shopId: string };

const TEXT = { fontFamily: 'monospace', color: '#F4ECD8', stroke: '#1A1A1F', strokeThickness: 3 };
const ROW = { x: 60, y: 70, h: 40, w: GAME_WIDTH - 120 };

/** A shop: stock with icon, name, price and how many Maya owns. Up/down picks, Space buys, Esc leaves. Town is paused underneath. */
export class ShopScene extends Phaser.Scene {
  private presses!: PressLatch;
  private shopId = '';
  private index = 0;
  private message = '';
  private objs: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('Shop');
  }

  init(data: ShopData): void {
    this.shopId = data.shopId;
  }

  create(): void {
    this.index = 0;
    this.message = '';
    this.objs = [];
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0e0e10, 0.9).setOrigin(0);
    this.input.keyboard!.addCapture('SPACE,E,UP,DOWN');
    this.presses = latchKeys(this.input.keyboard!, ['UP', 'DOWN', 'W', 'S', 'SPACE', 'E', 'ESC']);
    this.render();
  }

  override update(): void {
    if (this.presses.consume('ESC')) return this.close();
    const { db, state } = getSession();
    const n = shopStock(db, state, this.shopId).length;
    const dy = (this.presses.consumeAny('DOWN', 'S') ? 1 : 0) - (this.presses.consumeAny('UP', 'W') ? 1 : 0);
    const next = Math.min(Math.max(this.index + dy, 0), Math.max(n - 1, 0));
    if (n > 0 && next !== this.index) {
      this.index = next;
      this.message = '';
      getSfx().play('select');
      this.render();
    }
    if (this.presses.consumeAny('SPACE', 'E') && n > 0) this.buySelected();
  }

  private close(): void {
    getSfx().play('confirm');
    this.game.events.emit(GameEvents.ShopClosed);
    this.scene.stop();
  }

  private buySelected(): void {
    const { db, state } = getSession();
    const entry = shopStock(db, state, this.shopId)[this.index];
    if (!entry) return;
    const fb = buyFeedback(buy(state, db, this.shopId, entry.item.id));
    getSfx().play(fb.sound);
    this.message = fb.line ? db.ui.shop[fb.line] : '';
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
    const ui = db.ui.shop;
    add(this.add.text(GAME_WIDTH / 2, 20, db.shops.get(this.shopId)?.name ?? this.shopId, { ...TEXT, fontSize: '22px', fontStyle: 'bold', color: '#FFE066' }).setOrigin(0.5));
    add(this.add.text(GAME_WIDTH - 10, 10, fillText(ui.money, { amount: String(state.money) }), { ...TEXT, fontSize: '14px', color: '#9BE08A' }).setOrigin(1, 0));
    add(this.add.text(GAME_WIDTH - 10, GAME_HEIGHT - 8, ui.closeHint, { ...TEXT, fontSize: '11px', color: '#A9A9B3' }).setOrigin(1, 1));
    const stock = shopStock(db, state, this.shopId);
    if (stock.length === 0) {
      add(this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, ui.empty, { ...TEXT, fontSize: '16px' }).setOrigin(0.5));
      return;
    }
    stock.forEach(({ item, price }, i) => {
      const y = ROW.y + i * ROW.h;
      const border = i === this.index ? 0xffe066 : 0x55555f;
      add(this.add.rectangle(ROW.x, y, ROW.w, ROW.h - 4, 0x1a1a1f).setOrigin(0).setStrokeStyle(2, border));
      const icon = add(this.add.image(ROW.x + 22, y + (ROW.h - 4) / 2, item.icon).setScale(2));
      if (item.tint) icon.setTint(Phaser.Display.Color.HexStringToColor(item.tint).color);
      add(this.add.text(ROW.x + 50, y + 10, item.name, { ...TEXT, fontSize: '14px', fontStyle: 'bold' }));
      add(this.add.text(ROW.x + 280, y + 11, fillText(ui.owned, { count: String(itemCount(state, item.id)) }), { ...TEXT, fontSize: '12px', color: '#A9A9B3' }));
      add(this.add.text(ROW.x + ROW.w - 10, y + 10, fillText(ui.price, { amount: String(price) }), { ...TEXT, fontSize: '14px', color: '#FFE066' }).setOrigin(1, 0));
    });
    const sel = stock[this.index];
    if (sel) add(this.add.text(ROW.x, GAME_HEIGHT - 70, sel.item.description, { ...TEXT, fontSize: '12px', wordWrap: { width: ROW.w } }));
    add(this.add.text(ROW.x, GAME_HEIGHT - 40, this.message || ui.buyHint, { ...TEXT, fontSize: '12px', color: this.message ? '#D9666E' : '#A9A9B3' }));
  }
}
