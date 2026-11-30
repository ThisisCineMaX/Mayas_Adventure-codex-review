import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildContent } from '../content/registry';
import { validRaw } from '../content/testFixtures';
import { getSfx, initSfx, muteKeyHandler, Sfx } from './sfx';

const defs = buildContent(validRaw()).sfx;

/** A fake AudioContext that records what the synth asked for. */
function fakeCtx(opts: { resumeWorks?: boolean; rejectResume?: boolean } = {}) {
  const log = { oscillators: [] as { type: string; freqs: [number, number] }[], buffers: 0, gains: 0, started: 0, resumed: 0 };
  const param = () => ({ value: 0, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
  const ctx = {
    currentTime: 0,
    sampleRate: 8000,
    state: 'suspended',
    destination: {},
    resume: () => {
      log.resumed++;
      if (opts.rejectResume) return Promise.reject(new Error('not allowed'));
      if (opts.resumeWorks !== false) ctx.state = 'running';
      return Promise.resolve();
    },
    createGain: () => { log.gains++; return { gain: param(), connect: vi.fn() }; },
    createOscillator: () => {
      const rec = { type: '', freqs: [0, 0] as [number, number] };
      log.oscillators.push(rec);
      const frequency = {
        value: 0,
        setValueAtTime: (v: number) => { rec.freqs[0] = v; },
        linearRampToValueAtTime: (v: number) => { rec.freqs[1] = v; },
      };
      return {
        set type(t: string) { rec.type = t; },
        frequency, connect: vi.fn(), start: () => { log.started++; }, stop: vi.fn(),
      };
    },
    createBuffer: (_c: number, len: number) => { log.buffers++; return { getChannelData: () => new Float32Array(len) }; },
    createBufferSource: () => ({ buffer: null, connect: vi.fn(), start: () => { log.started++; }, stop: vi.fn() }),
  };
  return { ctx: ctx as unknown as AudioContext, log };
}

afterEach(() => vi.unstubAllGlobals());

describe('Sfx', () => {
  it('sfx calls are no-ops before unlock', () => {
    const { ctx, log } = fakeCtx();
    const factory = vi.fn(() => ctx);
    const sfx = new Sfx(defs, factory);
    sfx.play('shutter');
    sfx.blip(440);
    expect(factory).not.toHaveBeenCalled();
    expect(log.started).toBe(0);
  });

  it('plays one source after unlock', () => {
    const { ctx, log } = fakeCtx();
    const sfx = new Sfx(defs, () => ctx);
    sfx.unlock();
    sfx.play('shutter');
    expect(log.started).toBe(1);
    expect(log.resumed).toBe(1);
  });

  it('ramps oscillator frequency and applies freqScale', () => {
    const { ctx, log } = fakeCtx();
    const sfx = new Sfx(defs, () => ctx);
    sfx.unlock();
    sfx.play('star', { freqScale: 2 });
    expect(log.oscillators[0]).toEqual({ type: 'square', freqs: [880, 440] });
  });

  it('noise uses a buffer source, not an oscillator', () => {
    const { ctx, log } = fakeCtx();
    const sfx = new Sfx({ ...defs, shutter: { wave: 'noise', freq: [1, 1], durationMs: 90, volume: 0.3 } }, () => ctx);
    sfx.unlock();
    sfx.play('shutter');
    expect(log.buffers).toBe(1);
    expect(log.oscillators).toHaveLength(0);
    expect(log.started).toBe(1);
  });

  it('blip plays at the given pitch', () => {
    const { ctx, log } = fakeCtx();
    const sfx = new Sfx(defs, () => ctx);
    sfx.unlock();
    sfx.blip(560);
    expect(log.oscillators[0]?.freqs).toEqual([560, 560]);
  });

  it('ignores unknown names', () => {
    const { ctx, log } = fakeCtx();
    const sfx = new Sfx(defs, () => ctx);
    sfx.unlock();
    expect(() => sfx.play('nope')).not.toThrow();
    expect(log.started).toBe(0);
  });

  it('toggleMute stops playback and toggles back', () => {
    const { ctx, log } = fakeCtx();
    const sfx = new Sfx(defs, () => ctx);
    sfx.unlock();
    sfx.toggleMute();
    expect(sfx.muted).toBe(true);
    sfx.play('shutter');
    sfx.blip(440);
    expect(log.started).toBe(0);
    sfx.toggleMute();
    sfx.play('shutter');
    expect(log.started).toBe(1);
  });

  it('persists mute in localStorage', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
    const sfx = new Sfx(defs, () => null);
    sfx.toggleMute();
    expect(store.get('maya.muted')).toBe('1');
    expect(new Sfx(defs, () => null).muted).toBe(true);
  });

  it('never throws when the context factory throws or returns null', () => {
    const throwing = new Sfx(defs, () => { throw new Error('no audio'); });
    expect(() => { throwing.unlock(); throwing.play('shutter'); throwing.blip(300); }).not.toThrow();
    const none = new Sfx(defs, () => null);
    expect(() => { none.unlock(); none.play('shutter'); }).not.toThrow();
  });

  it('never throws when the audio graph fails mid-play', () => {
    const { ctx } = fakeCtx();
    (ctx as unknown as { createGain: () => never }).createGain = () => { throw new Error('boom'); };
    const sfx = new Sfx(defs, () => ctx);
    sfx.unlock();
    expect(() => sfx.play('shutter')).not.toThrow();
  });

  it('retries unlock after a resume that left the context suspended', async () => {
    const { ctx, log } = fakeCtx({ resumeWorks: false });
    const sfx = new Sfx(defs, () => ctx);
    expect(await sfx.unlock()).toBe(false);
    expect((ctx as unknown as { state: string }).state).toBe('suspended');
    (ctx as unknown as { state: string }).state = 'suspended';
    // a later gesture succeeds
    (ctx as unknown as { resume: () => Promise<void> }).resume = () => {
      (ctx as unknown as { state: string }).state = 'running';
      return Promise.resolve();
    };
    expect(await sfx.unlock()).toBe(true);
    sfx.play('shutter');
    expect(log.started).toBe(1);
  });

  it('play while suspended makes no source and requests resume', () => {
    const { ctx, log } = fakeCtx({ resumeWorks: false });
    const sfx = new Sfx(defs, () => ctx);
    void sfx.unlock();
    const before = log.resumed;
    sfx.play('shutter');
    sfx.blip(440);
    expect(log.started).toBe(0);
    expect(log.gains).toBe(0);
    expect(log.resumed).toBe(before + 2);
  });

  it('a rejected resume never throws out', async () => {
    const { ctx } = fakeCtx({ rejectResume: true });
    const sfx = new Sfx(defs, () => ctx);
    await expect(sfx.unlock()).resolves.toBe(false);
    expect(() => sfx.play('shutter')).not.toThrow();
    await Promise.resolve();
  });
});

describe('M mutes everywhere', () => {
  const key = (code: string, repeat = false) => ({ code, repeat });

  it('M toggles mute, reports the new state, silences and restores playback', () => {
    const { ctx, log } = fakeCtx();
    const sfx = new Sfx(defs, () => ctx);
    sfx.unlock();
    const toggled: boolean[] = [];
    const onKey = muteKeyHandler(sfx, (muted) => toggled.push(muted));
    const before = sfx.muted;
    onKey(key('KeyM'));
    expect(sfx.muted).toBe(!before);
    onKey(key('KeyM'));
    expect(sfx.muted).toBe(before);
    expect(toggled).toEqual([!before, before]);
    if (sfx.muted) sfx.toggleMute();
    onKey(key('KeyM'));
    sfx.play('shutter');
    expect(log.started).toBe(0);
    onKey(key('KeyM'));
    sfx.play('shutter');
    expect(log.started).toBe(1);
  });

  it('ignores key repeat and other keys', () => {
    const sfx = new Sfx(defs, () => null);
    const toggled: boolean[] = [];
    const onKey = muteKeyHandler(sfx, (muted) => toggled.push(muted));
    const before = sfx.muted;
    onKey(key('KeyM', true));
    onKey(key('KeyN'));
    onKey(key('Space'));
    expect(sfx.muted).toBe(before);
    expect(toggled).toEqual([]);
  });

  it('initSfx listens for M on the window and reports each toggle', () => {
    const listeners: ((e: unknown) => void)[] = [];
    vi.stubGlobal('window', {
      addEventListener: (_type: string, fn: (e: unknown) => void) => listeners.push(fn),
      removeEventListener: (_type: string, fn: (e: unknown) => void) => listeners.splice(listeners.indexOf(fn), 1),
    });
    const { ctx } = fakeCtx();
    vi.stubGlobal('AudioContext', vi.fn(function () { return ctx; }));
    const toggled: boolean[] = [];
    const sfx = initSfx(buildContent(validRaw()), (muted) => toggled.push(muted));
    expect(getSfx()).toBe(sfx);
    const before = sfx.muted;
    for (const fn of [...listeners]) fn(key('KeyM'));
    expect(sfx.muted).toBe(!before);
    expect(toggled).toEqual([!before]);
  });
});
