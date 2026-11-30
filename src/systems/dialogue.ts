import { speakerName, type ContentDb } from '../content/registry';
import type { Dialogue, DialogueNode } from '../content/schema';
import { checkAll } from './conditions';
import { applyEffects } from './effects';
import type { GameState } from './state';

/** What the dialogue box shows for one line. `index` is the choice's position in the node's full list. */
export type DialogueView = {
  speakerId: string;
  speaker: string;
  text: string;
  choices: { index: number; text: string }[];
};

/** Steps through one dialogue file, applying node effects to the state as lines are shown. */
export class DialogueRunner {
  private node: DialogueNode | null = null;
  private visibleChoices: DialogueView['choices'] = [];
  private _pendingShoot: string | null = null;
  private _pendingShop: string | null = null;
  private _ended = false;

  constructor(
    private readonly dialogue: Dialogue,
    private readonly state: GameState,
    private readonly db: ContentDb,
  ) {}

  /** A shoot one of the shown lines asked for. The dialogue ends on the next advance(). */
  get pendingShoot(): string | null {
    return this._pendingShoot;
  }

  /** A shop one of the shown lines asked for. The dialogue ends on the next advance(). */
  get pendingShop(): string | null {
    return this._pendingShop;
  }

  get ended(): boolean {
    return this._ended;
  }

  start(): DialogueView {
    const entry = this.dialogue.entries.find((e) => checkAll(this.state, e.if, this.db));
    if (!entry) throw new Error(`dialogue ${this.dialogue.id}: no entry matches; the last entry should have no "if"`);
    return this.show(entry.node);
  }

  /** Moves past the current line. Pass the chosen `index` when the line has choices. Null = ended. */
  advance(choiceIndex?: number): DialogueView | null {
    if (this._ended || !this.node) return null;
    if (this._pendingShoot !== null || this._pendingShop !== null) return this.end();

    if (this.visibleChoices.length > 0) {
      if (choiceIndex === undefined || !this.visibleChoices.some((c) => c.index === choiceIndex)) {
        throw new RangeError(`choice ${String(choiceIndex)} is not one of the visible choices`);
      }
      const next = this.node.choices?.[choiceIndex]?.next ?? null;
      return next === null ? this.end() : this.show(next);
    }

    return this.node.next === undefined ? this.end() : this.show(this.node.next);
  }

  private show(nodeId: string): DialogueView {
    const node = this.dialogue.nodes[nodeId];
    if (!node) throw new Error(`dialogue ${this.dialogue.id}: missing node "${nodeId}"`);
    this.node = node;
    const requests = applyEffects(this.state, node.effects, this.db);
    if (requests.startShoot !== null) this._pendingShoot = requests.startShoot;
    if (requests.openShop !== null) this._pendingShop = requests.openShop;
    this.visibleChoices = (node.choices ?? [])
      .map((choice, index) => ({ choice, index }))
      .filter(({ choice }) => checkAll(this.state, choice.if, this.db))
      .map(({ choice, index }) => ({ index, text: choice.text }));
    return {
      speakerId: node.speaker,
      speaker: speakerName(this.db, node.speaker),
      text: node.text,
      choices: this.visibleChoices,
    };
  }

  private end(): null {
    this._ended = true;
    this.node = null;
    this.visibleChoices = [];
    return null;
  }
}
