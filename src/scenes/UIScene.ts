import Phaser from 'phaser';
import { GAME_WIDTH } from '../config';
import { speakerInfo } from '../content/registry';
import { fillText } from '../content/text';
import { GameEvents, type DialogueOpen } from '../game/events';
import { getSession } from '../game/session';
import { DialogueRunner } from '../systems/dialogue';
import { DialogueBox } from '../ui/DialogueBox';
import { getSfx } from '../audio/sfx';

const MONEY = { x: GAME_WIDTH - 10, y: 8, countMs: 600, bumpScale: 1.5, bumpMs: 260 };

/** Overlay on top of Town: the money HUD and the dialogue box (later: clock, album, scandal board). */
export class UIScene extends Phaser.Scene {
  private box!: DialogueBox;
  private money!: Phaser.GameObjects.Text;
  /** The amount the HUD is showing or counting toward; differs from state.money right after a payday. */
  private moneyShown = 0;
  /** The number currently on screen while counting. */
  private moneyDisplayed = 0;
  private moneyCount: Phaser.Tweens.Tween | null = null;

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
    this.add
      .text(MONEY.x, MONEY.y + 24, db.ui.town.albumHint, { fontFamily: 'monospace', fontSize: '10px', color: '#D8D2C0', stroke: '#1A1A1F', strokeThickness: 3 })
      .setOrigin(1, 0);
    this.box = new DialogueBox(this, db.tuning.dialogue.charsPerSecond, (id) => speakerInfo(db, id).blip, {
      portraitFor: (id) => speakerInfo(db, id).portrait,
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
      duration: MONEY.countMs,
      ease: 'Cubic.Out',
      onUpdate: (tween) => {
        this.moneyDisplayed = Math.round(tween.getValue() ?? 0);
        this.money.setText(fillText(db.ui.town.money, { amount: this.moneyDisplayed }));
      },
    });
    this.money.setScale(MONEY.bumpScale);
    this.tweens.add({ targets: this.money, scale: 1, duration: MONEY.bumpMs, ease: 'Back.Out' });
    if (gained) getSfx().play('cash');
  }
}
