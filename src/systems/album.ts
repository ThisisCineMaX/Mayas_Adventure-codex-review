import type { ContentDb } from '../content/registry';
import type { GameState, Stars } from './state';
import { isBetterShot } from './shoot/scoring';

export type AlbumPage = {
  npcId: string;
  name: string;
  teaser: string;
  stars: Stars | null;
  reveal: string | null;
  review: string | null;
};

/** One page per NPC with an `album` entry, ordered by `album.order`, filled from the best shoot result for that NPC. */
export function albumPages(db: ContentDb, state: GameState): AlbumPage[] {
  const targets = [...db.npcs.values()].filter((n) => n.album).sort((a, b) => (a.album?.order ?? 0) - (b.album?.order ?? 0));
  return targets.map((npc) => {
    let best: { stars: Stars; score: number; shootId: string } | null = null;
    for (const shoot of db.shoots.values()) {
      const result = state.shoots[shoot.id];
      if (shoot.npc !== npc.id || !result) continue;
      const cand = { stars: result.bestStars, score: result.bestScore, shootId: shoot.id };
      if (!best || isBetterShot(cand, best)) best = cand;
    }
    const shoot = best && db.shoots.get(best.shootId);
    const reveal = shoot && best && best.stars > 0 ? (shoot.reveal[String(best.stars) as '1' | '2' | '3'] ?? null) : null;
    const review = shoot && best ? shoot.reviews[String(best.stars) as '0' | '1' | '2' | '3'] : null;
    return { npcId: npc.id, name: npc.name, teaser: npc.album?.teaser ?? '', stars: best?.stars ?? null, reveal, review };
  });
}
