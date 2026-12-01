import Phaser from 'phaser';
import { GAME_WIDTH } from '../config';
import { speakerInfo } from '../content/registry';
import { fillText } from '../content/text';
import { GameEvents, type DialogueOpen } from '../game/events';
import { getSession } from '../game/session';
import { heartsOf } from '../systems/hearts';
import { DialogueRunner } from '../systems/dialogue';
import { DialogueBox } from '../ui/DialogueBox';
import { getSfx } from '../audio/sfx';
import { dayLabel } from './town/townText';

const MONEY = { x: GAME_WIDTH - 10, y: 8, bumpScale: 1.5 };

/** Overlay on top of Town: the money HUD, the day line and the dialogue box. Keeps running while Town changes place. */
export class UIScene extends Phaser.Scene {
  private box!: DialogueBox;
  private money!: Phaser.GameObjects.Text;
  /** The amount the HUD is showing or counting toward; differs from state.money right after a payday. */
  private moneyShown = 0;
  /** The number currently on screen while counting. */
  private moneyDisplayed = 0;
  private moneyCount: Phaser.Tweens.Tween | null = null;
  private dayText!: Phaser.GameObjects.Text;
  private dayShown = 0;
  private rentText!: Phaser.GameObjects.Text;
  private rentShown = -1;

  constructor() {
    super('UI');
  }

  create(): void {
    const { db, state } = getSession();
    this.moneyShown = state.money;
    this.moneyDisplayed = state.money;
    this.moneyCount = null;
    this.money = this.add
      .text(MONEY.x, MONEY.y, fillText(db.ui.town.money, { amount: state.money }), {
        fontFamily: 'monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#FFE066',
        stroke: '#1A1A1F',
        strokeThickness: 4,
      })
      .setOrigin(1, 0);
    this.dayShown = state.day;
    this.dayText = this.add
      .text(MONEY.x, MONEY.y + 22, dayLabel(db.ui, state.day), { fontFamily: 'monospace', fontSize: '10px', color: '#F4ECD8', stroke: '#1A1A1F', strokeThickness: 3 })
      .setOrigin(1, 0);
    this.rentShown = -1;
    this.rentText = this.add
      .text(MONEY.x, MONEY.y + 36, '', { fontFamily: 'monospace', fontSize: '10px', color: '#FF8A8A', stroke: '#1A1A1F', strokeThickness: 3 })
      .setOrigin(1, 0);
    this.watchRent();
    this.add
      .text(MONEY.x, MONEY.y + 50, db.ui.town.albumHint, { fontFamily: 'monospace', fontSize: '10px', color: '#D8D2C0', stroke: '#1A1A1F', strokeThickness: 3 })
      .setOrigin(1, 0);
    this.box = new DialogueBox(this, db.tuning.dialogue.charsPerSecond, (id) => speakerInfo(db, id).blip, {
      portraitFor: (id) => speakerInfo(db, id).portrait,
      nameSuffix: (id) => {
        if (!db.npcs.has(id)) return '';
        const hearts = heartsOf(state, db, id);
        return ' ' + '♥'.repeat(hearts) + '♡'.repeat(db.tuning.hearts.max - hearts);
      },
    });
    const onOpen = ({ npcId }: DialogueOpen) => {
      const npc = db.npcs.get(npcId);
      const dialogue = npc && db.dialogues.get(npc.dialogue);
      if (!dialogue || this.box.isOpen) return;
      this.box.open(new DialogueRunner(dialogue, state, db));
    };
    this.game.events.on(GameEvents.DialogueOpen, onOpen);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off(GameEvents.DialogueOpen, onOpen));
  }

  override update(_time: number, delta: number): void {
    this.box.update(delta);
    this.watchMoney();
    this.watchDay();
    this.watchRent();
  }

  private watchRent(): void {
    const { db, state } = getSession();
    if (state.rentOwed === this.rentShown) return;
    this.rentShown = state.rentOwed;
    this.rentText.setText(state.rentOwed > 0 ? fillText(db.ui.town.rentDebt, { amount: state.rentOwed }) : '');
  }

  private watchDay(): void {
    const { db, state } = getSession();
    if (state.day === this.dayShown) return;
    this.dayShown = state.day;
    this.dayText.setText(dayLabel(db.ui, state.day));
  }

  /** When money changes (a payday, a bribe), count the HUD to the new amount and bump it. */
  private watchMoney(): void {
    const { db, state } = getSession();
    if (state.money === this.moneyShown) return;
    const from = this.moneyDisplayed;
    const gained = state.money > this.moneyShown;
    this.moneyShown = state.money;
    this.moneyCount?.stop();
    this.tweens.killTweensOf(this.money);
    this.moneyCount = this.tweens.addCounter({
      from,
      to: state.money,
      duration: db.tuning.hud.moneyCountMs,
      ease: 'Cubic.Out',
      onUpdate: (tween) => {
        this.moneyDisplayed = Math.round(tween.getValue() ?? 0);
        this.money.setText(fillText(db.ui.town.money, { amount: this.moneyDisplayed }));
      },
    });
    this.money.setScale(MONEY.bumpScale);
    this.tweens.add({ targets: this.money, scale: 1, duration: db.tuning.hud.moneyBumpMs, ease: 'Back.Out' });
    if (gained) getSfx().play('cash');
  }
}
