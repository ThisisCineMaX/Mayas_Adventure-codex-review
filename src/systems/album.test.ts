import { beforeEach, describe, expect, it } from 'vitest';
import { buildContent, type ContentDb } from '../content/registry';
import { validRaw } from '../content/testFixtures';
import { albumPages } from './album';
import { createState, type GameState } from './state';

let db: ContentDb;
let state: GameState;

beforeEach(() => {
  db = buildContent(validRaw()); // npc sam, shoot s (npc sam, reveal 1-3, reviews 0-3)
  const sam = db.npcs.get('sam')!;
  db.npcs.set('sam', { ...sam, album: { order: 2, teaser: 'Sam teaser' } });
  db.npcs.set('ann', { ...sam, id: 'ann', name: 'Ann', album: { order: 1, teaser: 'Ann teaser' } });
  db.npcs.set('bob', { ...sam, id: 'bob', name: 'Bob' }); // no album: never listed
  state = createState();
});

describe('albumPages', () => {
  it('lists only NPCs with an album entry, ordered by album.order', () => {
    expect(albumPages(db, state).map((p) => p.npcId)).toEqual(['ann', 'sam']);
  });

  it('gives locked pages null stars, reveal and review, plus name and teaser', () => {
    const [ann, sam] = albumPages(db, state);
    expect(ann).toEqual({ npcId: 'ann', name: 'Ann', teaser: 'Ann teaser', stars: null, reveal: null, review: null });
    expect(sam?.stars).toBeNull();
  });

  it('fills a page from the best result of its shoot', () => {
    state.shoots['s'] = { bestStars: 2, bestScore: 0.7 };
    const sam = albumPages(db, state).find((p) => p.npcId === 'sam');
    expect(sam).toMatchObject({ stars: 2, reveal: 'reveal_2', review: 'two' });
  });

  it('takes the best across several shoots of the same NPC (stars, then score)', () => {
    const s = db.shoots.get('s')!;
    db.shoots.set('s2', { ...s, id: 's2', reveal: { '1': 'x1', '2': 'x2', '3': 'x3' }, reviews: { '0': 'a', '1': 'b', '2': 'c', '3': 'd' } });
    state.shoots['s'] = { bestStars: 2, bestScore: 0.7 };
    state.shoots['s2'] = { bestStars: 2, bestScore: 0.8 };
    expect(albumPages(db, state).find((p) => p.npcId === 'sam')).toMatchObject({ stars: 2, reveal: 'x2', review: 'c' });
    state.shoots['s'] = { bestStars: 3, bestScore: 0.1 };
    expect(albumPages(db, state).find((p) => p.npcId === 'sam')).toMatchObject({ stars: 3, reveal: 'reveal_3' });
  });

  it('a 0-star result has a review but no reveal image', () => {
    state.shoots['s'] = { bestStars: 0, bestScore: 0 };
    expect(albumPages(db, state).find((p) => p.npcId === 'sam')).toMatchObject({ stars: 0, reveal: null, review: 'zero' });
  });
});
