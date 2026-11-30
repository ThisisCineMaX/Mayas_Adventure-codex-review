const ADULT_KEY = 'maya.adult';

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStorage(): StorageLike | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

/** True once the player confirmed they are 18+. Storage failures (private mode) count as "not confirmed". */
export function isAdultConfirmed(storage: StorageLike | undefined = defaultStorage()): boolean {
  try {
    return storage?.getItem(ADULT_KEY) === '1';
  } catch {
    return false;
  }
}

export function confirmAdult(storage: StorageLike | undefined = defaultStorage()): void {
  try {
    storage?.setItem(ADULT_KEY, '1');
  } catch {
    // Storage unavailable: the gate just shows again next launch.
  }
}
