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
  unlock(): void {
    try {
      this.ctx ??= this.ctxFactory();
      if (this.ctx?.state === 'suspended') void this.ctx.resume().catch(() => undefined);
    } catch {
      this.ctx = null;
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

let instance: Sfx | null = null;

/** Creates the singleton and arms a one-time unlock on the first key press. */
export function initSfx(db: ContentDb): Sfx {
  const sfx = new Sfx(db.sfx, () => new AudioContext());
  instance = sfx;
  window.addEventListener('keydown', () => sfx.unlock(), { once: true });
  return sfx;
}

/** The shared Sfx. Before initSfx() runs it is a silent stand-in, so callers never need a null check. */
export function getSfx(): Sfx {
  instance ??= new Sfx({}, () => null);
  return instance;
}
