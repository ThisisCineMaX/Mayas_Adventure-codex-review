import type { ContentDb } from '../content/registry';

type Defs = ContentDb['sfx'];

const MUTE_KEY = 'maya.muted';
const ATTACK_S = 0.005;
const FLOOR_GAIN = 0.0001;

function readMuted(): boolean {
  try {
    return globalThis.localStorage?.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Synthesized sound effects (Web Audio, no files). Every method is a silent no-op until unlock(),
 * while muted, or when audio is unavailable: sound must never break the game.
 */
export class Sfx {
  private ctx: AudioContext | null = null;
  private _muted = readMuted();

  constructor(
    private readonly defs: Defs,
    private readonly ctxFactory: () => AudioContext | null,
  ) {}

  get muted(): boolean {
    return this._muted;
  }

  /** Creates the AudioContext. Call from a user gesture (browsers refuse audio before one). */
  unlock(): Promise<boolean> {
    try {
      this.ctx ??= this.ctxFactory();
    } catch {
      this.ctx = null;
    }
    return this.resume();
  }

  /** Asks a not-running context to run (fire-and-forget safe: never rejects). Resolves true once running. */
  private async resume(): Promise<boolean> {
    const ctx = this.ctx;
    if (!ctx) return false;
    try {
      if (ctx.state !== 'running') await ctx.resume();
      return ctx.state === 'running';
    } catch {
      return false;
    }
  }

  toggleMute(): void {
    this._muted = !this._muted;
    try {
      globalThis.localStorage?.setItem(MUTE_KEY, this._muted ? '1' : '0');
    } catch {
      // storage unavailable: the mute just won't persist
    }
  }

  play(name: string, opts: { freqScale?: number } = {}): void {
    const def = this.defs[name];
    if (def) this.tone(def, opts.freqScale ?? 1);
  }

  /** A dialogue text blip at the speaker's pitch, using the "blip" entry for wave, length and volume. */
  blip(hz: number): void {
    const def = this.defs['blip'];
    if (def) this.tone({ ...def, freq: [hz, hz] }, 1);
  }

  private tone(def: Defs[string], scale: number): void {
    const ctx = this.ctx;
    if (!ctx || this._muted) return;
    if (ctx.state !== 'running') {
      // Queued sounds on a suspended clock would all fire at once on resume: drop this one, retry the resume.
      void this.resume();
      return;
    }
    try {
      const now = ctx.currentTime;
      const dur = def.durationMs / 1000;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(FLOOR_GAIN, now);
      gain.gain.linearRampToValueAtTime(def.volume, now + Math.min(ATTACK_S, dur / 2));
      gain.gain.exponentialRampToValueAtTime(FLOOR_GAIN, now + dur);
      gain.connect(ctx.destination);
      if (def.wave === 'noise') {
        const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(gain);
        source.start(now);
      } else {
        const osc = ctx.createOscillator();
        osc.type = def.wave;
        osc.frequency.setValueAtTime(def.freq[0] * scale, now);
        osc.frequency.linearRampToValueAtTime(def.freq[1] * scale, now + dur);
        osc.connect(gain);
        osc.start(now);
        osc.stop(now + dur);
      }
    } catch {
      // a failed sound is not worth a crash
    }
  }
}

/** The global mute key (KeyboardEvent.code). */
export const MUTE_CODE = 'KeyM';

/** A keydown handler: M toggles mute (held-key repeats ignored) and reports the new muted state. */
export function muteKeyHandler(sfx: Sfx, onToggle: (muted: boolean) => void): (e: Pick<KeyboardEvent, 'code' | 'repeat'>) => void {
  return (e) => {
    if (e.code !== MUTE_CODE || e.repeat) return;
    sfx.toggleMute();
    onToggle(sfx.muted);
  };
}

let instance: Sfx | null = null;
let initialized = false;
let removeUnlock: (() => void) | null = null;

/**
 * Creates the singleton once: arms the unlock on the first key press and makes M mute anywhere in the game.
 * `onMuteToggled` is told the new state after each M press (the game shows a toast).
 */
export function initSfx(db: ContentDb, onMuteToggled: (muted: boolean) => void = () => {}): Sfx {
  if (initialized && instance) return instance;
  initialized = true;
  const sfx = new Sfx(db.sfx, () => new AudioContext());
  instance = sfx;
  window.addEventListener('keydown', muteKeyHandler(sfx, onMuteToggled));
  // Keep trying on every key press until the context is really running (a Shift/Esc press may not count as a gesture).
  const onKey = (): void => {
    void sfx.unlock().then((running) => {
      if (running) removeUnlock?.();
    });
  };
  removeUnlock = () => {
    window.removeEventListener('keydown', onKey);
    removeUnlock = null;
  };
  window.addEventListener('keydown', onKey);
  return sfx;
}

/** The shared Sfx. Before initSfx() runs it is a silent stand-in, so callers never need a null check. */
export function getSfx(): Sfx {
  instance ??= new Sfx({}, () => null);
  return instance;
}
