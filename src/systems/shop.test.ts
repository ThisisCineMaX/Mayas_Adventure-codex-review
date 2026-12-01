import { beforeEach, describe, expect, it } from 'vitest';
import { buildContent, type ContentDb } from '../content/registry';
import { validRaw } from '../content/testFixtures';
import { itemCount } from './inventory';
import { buy, shopStock } from './shop';
import { createState, type GameState } from './state';

let db: ContentDb;
let state: GameState;

beforeEach(() => {
  const raw = validRaw();
  raw.shops = {
    'shops/kiosk.json': {
      id: 'kiosk',
      name: 'Kiosk',
      stock: [{ item: 'coffee' }, { item: 'truffle', price: 50, if: [{ type: 'flag', flag: 'truffle_open' }] }],
    },
    'shops/cheap.json': { id: 'cheap', name: 'Cheap', stock: [{ item: 'coffee', price: 2 }] },
  };
  db = buildContent(raw);
  state = createState();
});

describe('shop', () => {
  it('buy takes money and gives the item', () => {
    state.money = 12;
    expect(buy(state, db, 'kiosk', 'coffee')).toEqual({ ok: true, price: 5 });
    expect(state.money).toBe(7);
    expect(itemCount(state, 'coffee')).toBe(1);
  });

  it('buy without enough money changes nothing', () => {
    state.money = 4;
    expect(buy(state, db, 'kiosk', 'coffee')).toEqual({ ok: false, reason: 'money' });
    expect(state.money).toBe(4);
    expect(itemCount(state, 'coffee')).toBe(0);
  });

  it("hidden stock can't be bought", () => {
    state.money = 100;
    expect(buy(state, db, 'kiosk', 'truffle')).toEqual({ ok: false, reason: 'notStocked' });
    expect(buy(state, db, 'kiosk', 'nothing')).toEqual({ ok: false, reason: 'notStocked' });
    expect(buy(state, db, 'nowhere', 'coffee')).toEqual({ ok: false, reason: 'notStocked' });
    expect(state.money).toBe(100);
    state.flags['truffle_open'] = true;
    expect(buy(state, db, 'kiosk', 'truffle')).toEqual({ ok: true, price: 50 });
  });

  it('entry price overrides item price', () => {
    expect(shopStock(db, state, 'cheap').map((s) => [s.item.id, s.price])).toEqual([['coffee', 2]]);
    expect(shopStock(db, state, 'kiosk').map((s) => [s.item.id, s.price])).toEqual([['coffee', 5]]);
    expect(shopStock(db, state, 'nowhere')).toEqual([]);
  });

  it('buy advances a quest waiting for the item', () => {
    db.quests.get('q')!.steps[0]!.completeWhen = [{ type: 'hasItem', item: 'coffee' }];
    state.quests['q'] = { step: 0, done: false };
    state.money = 12;
    buy(state, db, 'kiosk', 'coffee');
    expect(state.quests['q']?.step).toBe(1);
  });
});
