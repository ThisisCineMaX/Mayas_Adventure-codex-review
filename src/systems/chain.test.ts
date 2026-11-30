import { describe, expect, it } from 'vitest';
import { loadContent } from '../content/registry';
import { contractProgress } from './contracts';
import { DialogueRunner, type DialogueView } from './dialogue';
import { recordShootResult } from './effects';
import { heartsOf } from './hearts';
import { itemCount } from './inventory';
import { buy } from './shop';
import { createState, type GameState } from './state';

// Walks Samantha's whole truffle chain through the real content, from a fresh game to Glorp's bonus.
const db = loadContent();

/** Talks to `npc`, picking the visible choice whose text contains `pick` whenever a line has choices. */
function talk(state: GameState, npc: string, pick: string[] = []): { lines: DialogueView[]; runner: DialogueRunner } {
  const runner = new DialogueRunner(db.dialogues.get(npc)!, state, db);
  const lines: DialogueView[] = [];
  let view: DialogueView | null = runner.start();
  while (view) {
    lines.push(view);
    if (view.choices.length === 0) {
      view = runner.advance();
      continue;
    }
    const choice = view.choices.find((c) => pick.some((p) => c.text.includes(p)));
    if (!choice) throw new Error(`${npc}: none of [${pick.join(', ')}] in [${view.choices.map((c) => c.text).join(', ')}]`);
    view = runner.advance(choice.index);
  }
  return { lines, runner };
}

const choicesSeen = (lines: DialogueView[]) => lines.flatMap((l) => l.choices.map((c) => c.text));

describe('Samantha truffle chain (real content)', () => {
  it('runs from a fresh game to the shoot, then to Glorp paying the Old Harbor bonus once', () => {
    const state = createState(db.world);

    // Samantha starts the quest and names the truffle.
    const first = talk(state, 'samantha', ['Apron only']);
    expect(first.lines.some((l) => l.text.toLowerCase().includes('truffle'))).toBe(true);
    expect(state.quests['samantha_hot_buns']).toEqual({ step: 0, done: false });
    expect(first.runner.pendingShoot).toBeNull();

    // The kiosk opens its shop; coffee costs 5.
    expect(talk(state, 'kiosk', ['browse']).runner.pendingShop).toBe('kiosk');
    const money = state.money;
    expect(buy(state, db, 'kiosk', 'coffee')).toEqual({ ok: true, price: 5 });
    expect(state.money).toBe(money - 5);

    // Postwoman: coffee for the love letter, once.
    talk(state, 'postwoman', ['coffee']);
    expect(itemCount(state, 'coffee')).toBe(0);
    expect(itemCount(state, 'love_letter')).toBe(1);
    expect(state.flags['postwoman_letter_traded']).toBe(true);
    buy(state, db, 'kiosk', 'coffee');
    const again = talk(state, 'postwoman', []);
    expect(choicesSeen(again.lines)).toEqual([]);
    expect(itemCount(state, 'coffee')).toBe(1);
    expect(itemCount(state, 'love_letter')).toBe(1);

    // Rival chef: love letter for the truffle, once.
    delete state.items['love_letter']; // without the letter, no trade choice
    expect(choicesSeen(talk(state, 'rival_chef', ['Au revoir']).lines).some((t) => t.includes('love letter'))).toBe(false);
    state.items['love_letter'] = 1;
    talk(state, 'rival_chef', ['love letter']);
    expect(itemCount(state, 'love_letter')).toBe(0);
    expect(itemCount(state, 'truffle')).toBe(1);
    expect(choicesSeen(talk(state, 'rival_chef').lines)).toEqual([]);

    // Samantha gets the truffle, gains a heart and agrees on screen.
    const give = talk(state, 'samantha', ['truffle', "Let's shoot"]);
    expect(itemCount(state, 'truffle')).toBe(0);
    expect(state.flags['samantha_got_truffle']).toBe(true);
    expect(heartsOf(state, db, 'samantha')).toBeGreaterThanOrEqual(1);
    expect(state.quests['samantha_hot_buns']).toEqual({ step: 1, done: false });
    expect(give.runner.pendingShoot).toBe('samantha_hot_buns');
    expect(give.lines.at(-1)?.speakerId).toBe('samantha');

    // Before the shoot, Glorp has nothing to pay and no claim choice.
    const before = talk(state, 'glorp', ['Not yet', 'Working']);
    expect(choicesSeen(before.lines).some((t) => t.includes('bonus'))).toBe(false);

    // A 1-star shot finishes the quest and completes the contract.
    recordShootResult(state, 'samantha_hot_buns', 1, 0.4, db);
    expect(state.quests['samantha_hot_buns']?.done).toBe(true);
    expect(contractProgress(db, state, 'old_harbor').complete).toBe(true);

    // Glorp pays the bonus and the wristband once.
    const cash = state.money;
    talk(state, 'glorp', ['bonus']);
    expect(state.money).toBe(cash + db.contracts.get('old_harbor')!.bonus);
    expect(itemCount(state, 'neon_wristband')).toBe(1);
    expect(state.flags['neon_mile_unlocked']).toBe(true);
    const after = talk(state, 'glorp');
    expect(choicesSeen(after.lines).some((t) => t.includes('bonus'))).toBe(false);
    expect(state.money).toBe(cash + db.contracts.get('old_harbor')!.bonus);
    expect(itemCount(state, 'neon_wristband')).toBe(1);

    // Retakes stay after the quest.
    expect(talk(state, 'samantha', ['Retake']).runner.pendingShoot).toBe('samantha_hot_buns');
  });

  it('kiosk sells coffee 5, chocolates 12, roses 15, cheap wine 8', () => {
    const state = createState();
    state.money = 100;
    for (const [item, price] of [['coffee', 5], ['chocolates', 12], ['roses', 15], ['cheap_wine', 8]] as const) {
      expect(buy(state, db, 'kiosk', item)).toEqual({ ok: true, price });
    }
  });

  it('a broke Maya with no coffee can still get one on the kiosk tab, so the chain never dead-ends', () => {
    const state = createState();
    talk(state, 'kiosk', ['tab']);
    expect(itemCount(state, 'coffee')).toBe(1);
    expect(state.money).toBe(0);
  });
});
