import Phaser from 'phaser';
import { getSfx } from '../audio/sfx';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { fillText } from '../content/text';
import { GameEvents } from '../game/events';
import { getSession } from '../game/session';
import { albumPages, type AlbumPage } from '../systems/album';
import { latchKeys, type PressLatch } from '../ui/pressLatch';
import { Polaroid } from '../ui/Polaroid';
import { StarRating } from '../ui/StarRating';

const CARD = { x: 190, y: 192 };
const PANEL_X = 340;
const PANEL_W = 270;
const TEXT = { fontFamily: 'monospace', color: '#F4ECD8', stroke: '#1A1A1F', strokeThickness: 3 };
const SILHOUETTE = { backdrop: 0x2a2a36, color: 0x0c0c12, scale: 2.2, photoY: -10 };
const TILT = -3;

/** The collection: one page per target. Left/right flips, Esc or Tab closes. Town is paused underneath. */
export class AlbumScene extends Phaser.Scene {
  private presses!: PressLatch;
  private pages: AlbumPage[] = [];
  private index = 0;
  private pageObjs: Phaser.GameObjects.GameObject[] = [];
  private stars: StarRating | null = null;
  private counter!: Phaser.GameObjects.Text;

  constructor() {
    super('Album');
  }

  create(): void {
    const { db, state } = getSession();
    this.pages = albumPages(db, state);
    this.index = 0;
    this.pageObjs = [];
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0e0e10, 0.9).setOrigin(0);
    this.add.text(GAME_WIDTH / 2, 20, db.ui.album.title, { ...TEXT, fontSize: '22px', fontStyle: 'bold', color: '#FFE066' }).setOrigin(0.5);
    this.counter = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 22, '', { ...TEXT, fontSize: '14px' }).setOrigin(0.5);
    this.add
      .text(GAME_WIDTH - 10, GAME_HEIGHT - 8, db.ui.album.closeHint, { ...TEXT, fontSize: '11px', color: '#A9A9B3' })
      .setOrigin(1, 1);

    this.input.keyboard!.addCapture('TAB,LEFT,RIGHT');
    this.presses = latchKeys(this.input.keyboard!, ['LEFT', 'RIGHT', 'A', 'D', 'ESC', 'TAB']);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.stars?.clear());
    this.showPage();
  }

  override update(): void {
    if (this.presses.consumeAny('ESC', 'TAB')) return this.close();
    const step = (this.presses.consumeAny('RIGHT', 'D') ? 1 : 0) - (this.presses.consumeAny('LEFT', 'A') ? 1 : 0);
    if (step === 0 || this.pages.length < 2) return;
    this.index = (this.index + step + this.pages.length) % this.pages.length;
    getSfx().play('select');
    this.showPage();
  }

  private close(): void {
    getSfx().play('confirm');
    this.game.events.emit(GameEvents.AlbumClosed);
    this.scene.stop();
  }

  private showPage(): void {
    const { db } = getSession();
    for (const o of this.pageObjs) o.destroy();
    this.pageObjs = [];
    this.stars?.clear();
    const page = this.pages[this.index];
    if (!page) {
      this.pageObjs.push(this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, db.ui.album.empty, { ...TEXT, fontSize: '16px' }).setOrigin(0.5));
      return;
    }
    this.counter.setText(fillText(db.ui.album.counter, { page: this.index + 1, total: this.pages.length }));
    const filled = page.stars !== null;
    const card = new Polaroid(this, CARD.x, CARD.y, page.reveal ?? 'npc_placeholder', filled ? page.name : db.ui.album.locked);
    card.root.setAngle(TILT);
    if (page.reveal) card.develop(1);
    else this.addSilhouette(card, page.npcId, filled);
    this.pageObjs.push(card.root);

    const name = this.add.text(PANEL_X, 70, filled ? page.name : db.ui.album.locked, { ...TEXT, fontSize: '20px', fontStyle: 'bold' });
    this.pageObjs.push(name);
    if (!filled) {
      this.pageObjs.push(
        this.add.text(PANEL_X, 112, page.teaser, { ...TEXT, fontSize: '14px', color: '#D9666E', wordWrap: { width: PANEL_W } }),
      );
      return;
    }
    this.stars ??= new StarRating(this, 30, 5, 100);
    this.stars.show(page.stars ?? 0, PANEL_X + 50, 118);
    const bubble = this.add.rectangle(PANEL_X, 150, PANEL_W, 120, 0xf4ecd8).setOrigin(0).setStrokeStyle(2, 0x1a1a1f);
    const review = this.add.text(PANEL_X + 8, 158, fillText(db.ui.shoot.quote, { text: page.review ?? '' }), {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#1A1A1F',
      wordWrap: { width: PANEL_W - 16 },
    });
    this.pageObjs.push(bubble, review);
  }

  /** A locked or missed page: the target's outline in black on a dim card instead of a photo. */
  private addSilhouette(card: Polaroid, npcId: string, shotButMissed: boolean): void {
    const { db } = getSession();
    const npc = db.npcs.get(npcId);
    const texture = (npc && db.sprites.get(npc.sprite)?.texture) ?? 'npc_placeholder';
    const backdrop = this.add.rectangle(0, SILHOUETTE.photoY, 240, 180, SILHOUETTE.backdrop);
    const figure = this.add.sprite(0, SILHOUETTE.photoY + 22, texture, 0).setScale(SILHOUETTE.scale).setTint(SILHOUETTE.color);
    const mark = this.add
      .text(0, SILHOUETTE.photoY - 56, shotButMissed ? '' : '?', { ...TEXT, fontSize: '40px', fontStyle: 'bold', color: '#6E6E7A' })
      .setOrigin(0.5);
    card.root.add([backdrop, figure, mark]);
  }
}
