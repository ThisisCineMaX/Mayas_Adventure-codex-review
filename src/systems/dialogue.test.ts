import { beforeEach, describe, expect, it } from 'vitest';
import { buildContent, loadContent, type ContentDb } from '../content/registry';
import { validRaw } from '../content/testFixtures';
import { DialogueRunner } from './dialogue';
import { createState, type GameState } from './state';

const db: ContentDb = loadContent();
let state: GameState;

function samantha(): DialogueRunner {
  return new DialogueRunner(db.dialogues.get('samantha')!, state, db);
}

beforeEach(() => {
  state = createState();
});

describe('DialogueRunner', () => {
  it('starts at hello for a stranger', () => {
    const view = samantha().start();
    expect(view.speakerId).toBe('samantha');
    expect(view.speaker).toBe('Chef Samantha');
    expect(view.text.startsWith('Camera girl!')).toBe(true);
    expect(view.choices).toEqual([]);
  });

  it('walks hello → hello2 → hello3 → pitch with two choices', () => {
    const r = samantha();
    r.start();
    expect(r.advance()?.speaker).toBe('Maya');
    expect(r.advance()?.text).toContain('soufflé');
    const pitch = r.advance();
    expect(pitch?.text).toContain('bathtub of beans');
    expect(pitch?.choices.map((c) => c.text)).toEqual(["Apron only? I'm in.", 'Keep the oven mitts on.']);
  });

  it(`choosing "Apron only? I'm in." starts the quest and names the truffle, but no shoot yet`, () => {
    const r = samantha();
    r.start();
    r.advance();
    r.advance();
    const pitch = r.advance()!;
    const yes = r.advance(pitch.choices[0]!.index);
    expect(yes?.text).toContain('load-bearing');
    expect(state.quests['samantha_hot_buns']).toEqual({ step: 0, done: false });
    expect(r.advance()?.text).toContain('truffle');
    let view = r.advance();
    while (view) view = r.advance();
    expect(r.pendingShoot).toBeNull();
    expect(r.ended).toBe(true);
  });

  it('starts at ready (Make me look edible! → shoot) once she has the truffle and a heart', () => {
    state.flags['samantha_got_truffle'] = true;
    state.hearts['samantha'] = { points: 100, giftDay: 0, chatDay: 0 };
    const r = samantha();
    const ready = r.start();
    expect(ready.text).toContain('caramelize');
    expect(r.advance(ready.choices[0]!.index)?.text).toContain('Make me look edible!');
    expect(r.pendingShoot).toBe('samantha_hot_buns');
  });

  it('starts at after once the quest is done', () => {
    state.quests['samantha_hot_buns'] = { step: 0, done: true };
    expect(samantha().start().text).toContain('million copies');
  });

  it('hides a choice whose condition fails', () => {
    const fixture = buildContent(validRaw());
    state.flags['agreed'] = true;
    const r = new DialogueRunner(fixture.dialogues.get('sam')!, state, fixture);
    r.start();
    const pitch = r.advance()!;
    expect(pitch.choices).toEqual([{ index: 1, text: 'No' }]);
  });

  it('choice with next null ends the dialogue', () => {
    state.quests['samantha_hot_buns'] = { step: 0, done: true };
    const r = samantha();
    r.start();
    const after2 = r.advance()!;
    const fame = after2.choices.find((c) => c.text === 'Enjoy the fame.')!;
    expect(r.advance(fame.index)).toBeNull();
    expect(r.ended).toBe(true);
    expect(r.pendingShoot).toBeNull();
  });

  it('a line with no next and no choices ends on the next advance', () => {
    const r = samantha();
    r.start();
    r.advance();
    r.advance();
    const pitch = r.advance()!;
    expect(r.advance(pitch.choices[1]!.index)?.text).toContain('Marinating');
    expect(r.advance()).toBeNull();
  });

  it('advance() after the end returns null and changes nothing', () => {
    state.quests['samantha_hot_buns'] = { step: 0, done: true };
    const r = samantha();
    r.start();
    r.advance(r.advance()!.choices[1]!.index);
    const before = structuredClone(state);
    expect(r.advance()).toBeNull();
    expect(r.advance(0)).toBeNull();
    expect(state).toEqual(before);
  });

  it('advance() with a hidden or out-of-range choice index throws RangeError', () => {
    const fixture = buildContent(validRaw());
    state.flags['agreed'] = true;
    const r = new DialogueRunner(fixture.dialogues.get('sam')!, state, fixture);
    r.start();
    r.advance();
    expect(() => r.advance(0)).toThrow(RangeError); // hidden
    expect(() => r.advance(5)).toThrow(RangeError); // out of range
    expect(() => r.advance()).toThrow(RangeError); // missing
  });

  describe('intro', () => {
    it('sets intro_done once, however often it is played, without throwing', () => {
      const play = () => {
        const r = new DialogueRunner(db.dialogues.get('intro')!, state, db);
        let view = r.start();
        let lines = 1;
        for (let next = r.advance(view.choices[0]?.index); next; next = r.advance(view.choices[0]?.index)) {
          view = next;
          lines++;
        }
        expect(view.speakerId).toBe('maya');
        return lines;
      };
      expect(state.flags.intro_done).toBeUndefined();
      expect(play()).toBeGreaterThanOrEqual(10);
      expect(state.flags.intro_done).toBe(true);
      expect(play()).toBeGreaterThanOrEqual(10);
      expect(Object.keys(state.flags).filter((f) => f === 'intro_done')).toHaveLength(1);
    });
  });

  it('openShop sets pendingShop and the next advance ends', () => {
    const raw = validRaw();
    const nodes = (raw.dialogues as Record<string, { nodes: Record<string, unknown> }>)['dialogue/sam.json']!.nodes;
    nodes['hello'] = { speaker: 'sam', text: 'Shop?', effects: [{ type: 'openShop', shop: 'kiosk' }] };
    raw.shops = { 'shops/kiosk.json': { id: 'kiosk', name: 'K', stock: [{ item: 'coffee' }] } };
    const fixture = buildContent(raw);
    const r = new DialogueRunner(fixture.dialogues.get('sam')!, state, fixture);
    expect(r.pendingShop).toBeNull();
    r.start();
    expect(r.pendingShop).toBe('kiosk');
    expect(r.advance()).toBeNull();
    expect(r.ended).toBe(true);
  });
});
