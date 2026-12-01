import Phaser from 'phaser';
import { getSfx } from '../audio/sfx';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { fillText } from '../content/text';
import { GameEvents, type Toast } from '../game/events';
import { getSession } from '../game/session';
import { giveGift } from '../systems/hearts';
import { inventoryList } from '../systems/inventory';
import { latchKeys, type PressLatch } from '../ui/pressLatch';

export type BagData = { giftTo: string | null };

const GRID = { x: 40, y: 64, cols: 6, cell: 44, icon: 2 };
const TEXT = { fontFamily: 'monospace', color: '#F4ECD8', stroke: '#1A1A1F', strokeThickness: 3 };

/** The bag: items with counts. Opened facing an NPC, Space gives the selected item. Esc or I closes. Town is paused underneath. */
export class BagScene extends Phaser.Scene {
  private presses!: PressLatch;
  private giftTo: string | null = null;
  private index = 0;
  /** Item id waiting for a second Space to be given. */
  private confirming: string | null = null;
  private objs: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super('Bag');
  }

  init(data: BagData): void {
    this.giftTo = data.giftTo;
  }

  create(): void {
    const { db } = getSession();
    this.index = 0;
    this.confirming = null;
    this.objs = [];
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0e0e10, 0.9).setOrigin(0);
    this.add.text(GAME_WIDTH / 2, 20, db.ui.bag.title, { ...TEXT, fontSize: '22px', fontStyle: 'bold', color: '#FFE066' }).setOrigin(0.5);
    this.add.text(GAME_WIDTH - 10, GAME_HEIGHT - 8, db.ui.bag.closeHint, { ...TEXT, fontSize: '11px', color: '#A9A9B3' }).setOrigin(1, 1);
    this.input.keyboard!.addCapture('SPACE,E,LEFT,RIGHT,UP,DOWN');
    this.presses = latchKeys(this.input.keyboard!, ['LEFT', 'RIGHT', 'UP', 'DOWN', 'A', 'D', 'W', 'S', 'SPACE', 'E', 'ESC', 'I']);
    this.render();
  }

  override update(): void {
    if (this.presses.consumeAny('ESC', 'I')) return this.close();
    const { db, state } = getSession();
    const n = inventoryList(state, db).length;
    const dx = (this.presses.consumeAny('RIGHT', 'D') ? 1 : 0) - (this.presses.consumeAny('LEFT', 'A') ? 1 : 0);
    const dy = (this.presses.consumeAny('DOWN', 'S') ? 1 : 0) - (this.presses.consumeAny('UP', 'W') ? 1 : 0);
    const next = Math.min(Math.max(this.index + dx + dy * GRID.cols, 0), Math.max(n - 1, 0));
    if (n > 0 && next !== this.index) {
      this.index = next;
      this.confirming = null;
      getSfx().play('select');
      this.render();
    }
    if (this.presses.consumeAny('SPACE', 'E') && this.giftTo && n > 0) this.give();
  }

  private close(): void {
    getSfx().play('confirm');
    this.game.events.emit(GameEvents.BagClosed);
    this.scene.stop();
  }

  private give(): void {
    const { db, state } = getSession();
    const entry = inventoryList(state, db)[this.index];
    const npc = this.giftTo ? db.npcs.get(this.giftTo) : undefined;
    if (!entry || !npc) return;
    if (!entry.item.key && this.confirming !== entry.item.id) {
      this.confirming = entry.item.id;
      getSfx().play('select');
      const text = fillText(db.ui.bag.confirmGive, { item: entry.item.name, name: npc.name });
      this.game.events.emit(GameEvents.Toast, { text } satisfies Toast);
      return;
    }
    this.confirming = null;
    const result = giveGift(state, db, npc.id, entry.item.id);
    const failed = result.kind === 'already' || result.kind === 'key' || result.kind === 'none';
    getSfx().play(failed ? 'deny' : 'confirm');
    const text = fillText(db.ui.gift[result.kind], { name: npc.name, item: entry.item.name });
    this.game.events.emit(GameEvents.Toast, { text } satisfies Toast);
    this.index = Math.min(this.index, Math.max(inventoryList(state, db).length - 1, 0));
    this.render();
  }

  private render(): void {
    const { db, state } = getSession();
    for (const o of this.objs) o.destroy();
    this.objs = [];
    const list = inventoryList(state, db);
    if (list.length === 0) {
      this.objs.push(this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, db.ui.bag.empty, { ...TEXT, fontSize: '16px' }).setOrigin(0.5));
      return;
    }
    list.forEach(({ item, count }, i) => {
      const x = GRID.x + (i % GRID.cols) * GRID.cell;
      const y = GRID.y + Math.floor(i / GRID.cols) * GRID.cell;
      const inner = GRID.cell - 4;
      const border = i === this.index ? 0xffe066 : 0x55555f;
      this.objs.push(this.add.rectangle(x, y, inner, inner, 0x1a1a1f).setOrigin(0).setStrokeStyle(2, border));
      const icon = this.add.image(x + inner / 2, y + inner / 2 - 3, item.icon).setScale(GRID.icon);
      if (item.tint) icon.setTint(Phaser.Display.Color.HexStringToColor(item.tint).color);
      this.objs.push(icon);
      if (count > 1) this.objs.push(this.add.text(x + inner - 3, y + inner - 3, `x${count}`, { ...TEXT, fontSize: '11px' }).setOrigin(1, 1));
    });
    const sel = list[this.index];
    if (!sel) return;
    const y = GRID.y + Math.ceil(list.length / GRID.cols) * GRID.cell + 14;
    this.objs.push(this.add.text(GRID.x, y, sel.item.name, { ...TEXT, fontSize: '16px', fontStyle: 'bold', color: '#FFE066' }));
    this.objs.push(this.add.text(GRID.x, y + 24, sel.item.description, { ...TEXT, fontSize: '12px', wordWrap: { width: GAME_WIDTH - 80 } }));
    const npcName = this.giftTo ? (db.npcs.get(this.giftTo)?.name ?? '') : '';
    const hint = sel.item.key ? db.ui.bag.keyItem : this.giftTo ? fillText(db.ui.bag.giveHint, { name: npcName }) : '';
    this.objs.push(this.add.text(GRID.x, GAME_HEIGHT - 40, hint, { ...TEXT, fontSize: '12px', color: '#D9666E' }));
  }
}
