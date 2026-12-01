import { beforeEach, describe, expect, it } from 'vitest';
import { buildContent, type ContentDb } from '../content/registry';
import { validRaw } from '../content/testFixtures';
import { parseSave, SAVE_VERSION, serializeSave } from './save';
import { createState, type GameState } from './state';

let db: ContentDb;
let full: GameState;

beforeEach(() => {
  db = buildContent(validRaw()); // quest q, shoot s, npc sam
  full = createState(db.world);
  full.flags['agreed'] = true;
  full.quests['q'] = { step: 1, done: false };
  full.shoots['s'] = { bestStars: 2, bestScore: 0.7 };
  full.money = 55;
  full.items['coffee'] = 2;
  full.hearts['sam'] = { points: 140, giftDay: 3, chatDay: 4 };
  full.day = 9;
  full.rentOwed = 30;
  full.place = 'old_harbor';
  full.position = { x: 120, y: 80 };
  full.contracts['c1'] = 'claimed';
  full.nudges['q:a'] = true;
});

function withState(patch: (s: Record<string, unknown>) => void): string {
  const s = JSON.parse(JSON.stringify(full)) as Record<string, unknown>;
  patch(s);
  return JSON.stringify({ version: SAVE_VERSION, state: s });
}

describe('save', () => {
  it('round-trips a state', () => {
    expect(parseSave(serializeSave(full), db)).toEqual(full);
  });

  it('rejects garbage', () => {
    expect(parseSave('{nope', db)).toBeNull();
    expect(parseSave(null, db)).toBeNull();
    expect(parseSave('{"version":99,"state":{}}', db)).toBeNull();
    expect(parseSave(withState((s) => delete s['money']), db)).toBeNull();
  });

  it('drops ids the content no longer has', () => {
    const text = withState((s) => {
      (s['quests'] as Record<string, unknown>)['gone'] = { step: 0, done: false };
      (s['shoots'] as Record<string, unknown>)['gone'] = { bestStars: 1, bestScore: 0.1 };
      (s['hearts'] as Record<string, unknown>)['gone'] = { points: 10, giftDay: 0, chatDay: 0 };
    });
    const got = parseSave(text, db);
    expect(got?.quests).toEqual({ q: { step: 1, done: false } });
    expect(got?.shoots).toEqual({ s: { bestStars: 2, bestScore: 0.7 } });
    expect(got?.hearts).toEqual({ sam: { points: 140, giftDay: 3, chatDay: 4 } });
  });

  it('parseSave resets an unknown place to world.start.place with position null', () => {
    const got = parseSave(withState((s) => { s['place'] = 'atlantis'; }), db);
    expect(got?.place).toBe(db.world.start.place);
    expect(got?.position).toBeNull();
  });

  it('parseSave drops zero or fractional counts of known items', () => {
    const text = withState((s) => {
      const items = s['items'] as Record<string, unknown>;
      items['truffle'] = 1.5;
      items['coffee'] = 2;
    });
    expect(parseSave(text, db)?.items).toEqual({ coffee: 2 });
  });

  it('parseSave breaks a save holding an item the content no longer has', () => {
    expect(parseSave(withState((s) => { (s['items'] as Record<string, unknown>)['gone'] = 3; }), db)).toBeNull();
  });

  it('parseSave breaks a save whose active quest step no longer exists', () => {
    expect(parseSave(withState((s) => { (s['quests'] as Record<string, unknown>)['q'] = { step: 2, done: false }; }), db)).toBeNull();
    // A finished quest is harmless whatever its step.
    expect(parseSave(withState((s) => { (s['quests'] as Record<string, unknown>)['q'] = { step: 5, done: true }; }), db)).not.toBeNull();
  });

  it('parseSave drops unknown contracts', () => {
    const text = withState((s) => {
      (s['contracts'] as Record<string, unknown>)['gone'] = 'claimed';
    });
    expect(parseSave(text, db)?.contracts).toEqual({ c1: 'claimed' });
  });

  it('clamps impossible numbers', () => {
    const got = parseSave(
      withState((s) => {
        s['money'] = -5;
        s['rentOwed'] = -1;
        s['day'] = 0;
      }),
      db,
    );
    expect(got).toMatchObject({ money: 0, rentOwed: 0, day: 1 });
  });
});
