import type { ContentDb } from '../content/registry';
import { parseSave, serializeSave } from '../systems/save';
import type { GameState } from '../systems/state';

const SAVE_KEY = 'maya.save';

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function defaultStorage(): StorageLike | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

/** The saved game, or null when there is none, it is broken, or storage fails. */
export function loadSlot(db: ContentDb, storage: StorageLike | undefined = defaultStorage()): GameState | null {
  try {
    return parseSave(storage?.getItem(SAVE_KEY) ?? null, db);
  } catch {
    return null;
  }
}

export function writeSlot(state: GameState, storage: StorageLike | undefined = defaultStorage()): void {
  try {
    storage?.setItem(SAVE_KEY, serializeSave(state));
  } catch {
    // Storage unavailable or full: the game just goes unsaved.
  }
}

export function clearSlot(storage: StorageLike | undefined = defaultStorage()): void {
  try {
    storage?.removeItem(SAVE_KEY);
  } catch {
    // Nothing to clear if storage is unavailable.
  }
}

export function hasSlot(storage: StorageLike | undefined = defaultStorage()): boolean {
  try {
    return storage?.getItem(SAVE_KEY) != null;
  } catch {
    return false;
  }
}
