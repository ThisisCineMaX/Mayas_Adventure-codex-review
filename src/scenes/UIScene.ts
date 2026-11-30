import Phaser from 'phaser';
import { speakerInfo } from '../content/registry';
import { GameEvents, type DialogueOpen } from '../game/events';
import { getSession } from '../game/session';
import { DialogueRunner } from '../systems/dialogue';
import { DialogueBox } from '../ui/DialogueBox';

/** Overlay on top of Town: the dialogue box (later: clock, album, scandal board). */
export class UIScene extends Phaser.Scene {
  private box!: DialogueBox;

  constructor() {
    super('UI');
  }

  create(): void {
    const { db, state } = getSession();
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
  }
}
