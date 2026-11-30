/**
 * Remembers key presses between frames. Phaser's JustDown loses a tap whose key-down and key-up
 * land in the same frame (Key.onUp clears the flag), so scenes record key-down events here instead.
 * Auto-repeat from a held key is ignored: holding Space presses it once.
 */
export class PressLatch {
  private readonly pending = new Set<string>();

  onKeyDown(key: string, repeat: boolean): void {
    if (!repeat) this.pending.add(key);
  }

  consume(key: string): boolean {
    return this.pending.delete(key);
  }

  /** True if any of the keys was pressed; clears all of them. */
  consumeAny(...keys: string[]): boolean {
    let hit = false;
    for (const key of keys) hit = this.consume(key) || hit;
    return hit;
  }

  clear(): void {
    this.pending.clear();
  }
}

/** Feeds a scene's key-down events for the given Phaser key names (e.g. "SPACE", "E") into a latch. */
export function latchKeys(
  keyboard: { on(event: string, fn: (e: KeyboardEvent) => void): unknown },
  keys: string[],
): PressLatch {
  const latch = new PressLatch();
  for (const key of keys) keyboard.on(`keydown-${key}`, (e: KeyboardEvent) => latch.onKeyDown(key, e.repeat));
  return latch;
}
