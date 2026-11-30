import type { ContentDb } from '../content/registry';
import { createState, type GameState } from '../systems/state';

/** The live game: validated content plus the one GameState. Set up by Boot. */
type Session = { db: ContentDb; state: GameState };

let session: Session | null = null;

export function initSession(db: ContentDb, state?: GameState): void {
  session = { db, state: state ?? createState(db.world) };
}

export function getSession(): Session {
  if (!session) throw new Error('session not initialized; Boot must run first');
  return session;
}
