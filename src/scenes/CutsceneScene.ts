import Phaser from 'phaser';
import { speakerInfo } from '../content/registry';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { writeSlot } from '../game/saveSlot';
import { getSession } from '../game/session';
import { DialogueRunner } from '../systems/dialogue';
import { DialogueBox } from '../ui/DialogueBox';
import type { TownData } from './TownScene';

/** Plays a data-driven cutscene (src/data/cutscenes): background, idle actors, one dialogue, then moves on. */
export class CutsceneScene extends Phaser.Scene {
  private box!: DialogueBox;
  private cutsceneId = '';

  constructor() {
    super('Cutscene');
  }

  init(data: { id: string }): void {
    this.cutsceneId = data.id;
  }

  create(): void {
    const { db, state } = getSession();
    const cutscene = db.cutscenes.get(this.cutsceneId);
    const dialogue = cutscene && db.dialogues.get(cutscene.dialogue);
    if (!cutscene || !dialogue) throw new Error(`Cutscene "${this.cutsceneId}" is missing`);

    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, cutscene.background);
    for (const actor of cutscene.actors) {
      const sprite = db.sprites.get(actor.sprite);
      if (!sprite) continue;
      const image = this.add.sprite(actor.x, actor.y, sprite.texture).setOrigin(0.5, 1).setScale(actor.scale ?? 1);
      if (actor.tint) image.setTint(Phaser.Display.Color.HexStringToColor(actor.tint).color);
      image.play(`${sprite.id}:idle-${actor.facing}`);
    }

    this.box = new DialogueBox(this, db.tuning.dialogue.charsPerSecond, (id) => speakerInfo(db, id).blip, {
      portraitFor: (id) => speakerInfo(db, id).portrait,
      onClose: () => this.finish(),
    });
    this.box.open(new DialogueRunner(dialogue, state, db));
  }

  override update(_time: number, delta: number): void {
    this.box.update(delta);
  }

  /** `then` is always "town" for now: start Town in the saved place and put the UI overlay on top. */
  private finish(): void {
    writeSlot(getSession().state);
    this.scene.start('Town', { place: getSession().state.place } satisfies TownData);
    this.scene.launch('UI');
  }
}
