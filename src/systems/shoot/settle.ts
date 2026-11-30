import type { ContentDb } from '../../content/registry';
import { recordShootResult } from '../effects';
import type { GameState, Stars } from '../state';

export type Settlement = {
  stars: Stars;
  /** The improvement over the previous best's pay (0 on an equal or worse retake). */
  paid: number;
  improved: boolean;
  /** Image key of the developed photo, or null for a 0-star miss (the reveal shows the empty set). */
  image: string | null;
  /** The reviewer's comment for these stars. */
  review: string;
};

/**
 * Ends a shoot: records the best shot (paying only the improvement) and says what the reveal shows.
 * Call it once per shoot; a repeat call with the same shot is not an improvement and pays nothing.
 */
export function settleShoot(state: GameState, db: ContentDb, shootId: string, best: { stars: Stars; total: number }): Settlement {
  const shoot = db.shoots.get(shootId);
  if (!shoot) throw new Error(`unknown shoot "${shootId}"`);
  const { improved, paid } = recordShootResult(state, shootId, best.stars, best.total, db);
  const image = best.stars === 0 ? null : shoot.reveal[String(best.stars) as '1' | '2' | '3'];
  return { stars: best.stars, paid, improved, image, review: shoot.reviews[String(best.stars) as '0' | '1' | '2' | '3'] };
}
