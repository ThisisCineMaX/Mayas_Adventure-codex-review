import { describe, expect, it } from 'vitest';
import { buildContent, ContentError, type RawContent } from './registry';
import { validRaw } from './testFixtures';

/** Runs buildContent and returns its error list ([] when it succeeds). */
function errorsOf(raw: RawContent): string[] {
  try {
    buildContent(raw);
    return [];
  } catch (e) {
    if (e instanceof ContentError) return e.errors;
    throw e;
  }
}

// Untyped handle on the fixture so tests can break it freely.
type Loose = Record<string, any>;
const dlg = (raw: RawContent) => (raw.dialogues as Loose)['dialogue/sam.json'];
const shoot = (raw: RawContent) => (raw.shoots as Loose)['shoots/s.json'];

describe('buildContent', () => {
  it('accepts a minimal valid content set', () => {
    const db = buildContent(validRaw());
    expect(db.npcs.get('sam')?.name).toBe('Sam');
    expect(db.dialogues.get('sam')?.nodes['hello']?.text).toBe('Hi.');
    expect(db.shoots.get('s')?.poses).toHaveLength(2);
    expect(db.tuning.player.walkSpeed).toBe(90);
  });

  it('accepts an NPC album entry and rejects a malformed one', () => {
    const ok = validRaw();
    (ok.npcs as Loose)['npcs/sam.json'].album = { order: 1, teaser: 'Allegedly.' };
    expect(buildContent(ok).npcs.get('sam')?.album?.order).toBe(1);
    const bad = validRaw();
    (bad.npcs as Loose)['npcs/sam.json'].album = { order: 1.5, teaser: 'x' };
    expect(errorsOf(bad).join('\n')).toContain('npcs/sam.json');
  });

  it('rejects a dialogue node with both next and choices', () => {
    const raw = validRaw();
    dlg(raw).nodes.pitch.next = 'hello';
    const msg = errorsOf(raw).join('\n');
    expect(msg).toContain('dialogue/sam.json');
    expect(msg).toContain('nodes.');
  });

  it('rejects an id that differs from its file name', () => {
    const raw = validRaw();
    (raw.npcs as Loose)['npcs/sam.json'].id = 'samuel';
    const msg = errorsOf(raw).join('\n');
    expect(msg).toContain('npcs/sam.json');
    expect(msg).toContain('samuel');
  });

  it('rejects thresholds.two >= thresholds.three', () => {
    const raw = validRaw();
    shoot(raw).scoring.thresholds = { two: 0.9, three: 0.8 };
    expect(errorsOf(raw).join('\n')).toContain('shoots/s.json');
  });

  it('rejects durationMs with min > max', () => {
    const raw = validRaw();
    shoot(raw).poses[0].durationMs = [1400, 900];
    expect(errorsOf(raw).join('\n')).toContain('poses.0.durationMs');
  });

  it('rejects a pose without a cue', () => {
    const raw = validRaw();
    shoot(raw).poses[0].cue = '';
    expect(errorsOf(raw).join('\n')).toContain('poses.0.cue');
  });

  it('reports every broken file, not just the first', () => {
    const raw = validRaw();
    (raw.npcs as Loose)['npcs/sam.json'].tint = 'pink';
    shoot(raw).shots = 0;
    const errors = errorsOf(raw);
    expect(errors.some((e) => e.includes('npcs/sam.json'))).toBe(true);
    expect(errors.some((e) => e.includes('shoots/s.json'))).toBe(true);
  });
});

describe('hook data schemas', () => {
  it('loads speakers and ui into the db', () => {
    const db = buildContent(validRaw());
    expect(db.speakers['glorp']?.blip).toBe(110);
    expect(db.ui.shoot.paid).toContain('{amount}');
  });

  it('accepts shoot pay, reviewer and reveal, and an optional pose windup', () => {
    const raw = validRaw();
    shoot(raw).poses[0].windup = { cue: 'huff', durationMs: [200, 400] };
    const db = buildContent(raw);
    expect(db.shoots.get('s')?.pay).toEqual([0, 40, 90, 200]);
  });

  it('rejects a zero-length windup duration', () => {
    const raw = validRaw();
    shoot(raw).poses[0].windup = { cue: 'huff', durationMs: [0, 0] };
    expect(errorsOf(raw).length).toBeGreaterThan(0);
  });

  it('rejects a windup duration with min > max', () => {
    const raw = validRaw();
    shoot(raw).poses[0].windup = { cue: 'huff', durationMs: [400, 200] };
    expect(errorsOf(raw).join(' ')).toContain('min <= max');
  });

  it('rejects pay that decreases', () => {
    const raw = validRaw();
    shoot(raw).pay = [0, 40, 30, 200];
    expect(errorsOf(raw).join('\n')).toContain('pay');
  });

  it('rejects a shoot without reveal images', () => {
    const raw = validRaw();
    delete shoot(raw).reveal['2'];
    expect(errorsOf(raw).join('\n')).toContain('reveal');
  });

  it('rejects a blip out of range', () => {
    const raw = validRaw();
    (raw.speakers as Loose)['maya'].blip = 5000;
    expect(errorsOf(raw).join('\n')).toContain('speakers.json');
  });

  it('accepts optional portrait and blip on an NPC', () => {
    const raw = validRaw();
    Object.assign((raw.npcs as Loose)['npcs/sam.json'], { portrait: 'portrait_maya', blip: 700 });
    expect(buildContent(raw).npcs.get('sam')?.blip).toBe(700);
  });

  it('rejects ui.json with a missing key', () => {
    const raw = validRaw();
    delete (raw.ui as Loose).album.close;
    expect(errorsOf(raw).join('\n')).toContain('ui.json');
  });

  it('rejects a paid message without an {amount} placeholder', () => {
    const raw = validRaw();
    (raw.ui as Loose).shoot.paid = 'Paid';
    expect(errorsOf(raw).join('\n')).toContain('amount');
  });

  it('accepts the addMoney effect and rejects a non-integer amount', () => {
    const raw = validRaw();
    dlg(raw).nodes.after.effects = [{ type: 'addMoney', amount: -5 }];
    expect(errorsOf(raw)).toEqual([]);
    dlg(raw).nodes.after.effects = [{ type: 'addMoney', amount: 1.5 }];
    expect(errorsOf(raw).length).toBeGreaterThan(0);
  });
});

describe('sfx.json', () => {
  it('loads into the db', () => {
    expect(buildContent(validRaw()).sfx['shutter']?.wave).toBe('square');
  });

  it('rejects a missing required sound, naming it', () => {
    const raw = validRaw();
    delete (raw.sfx as Loose)['develop'];
    expect(errorsOf(raw).join('\n')).toContain('missing required sound "develop"');
  });

  it('rejects a bad wave and an out-of-range volume', () => {
    const raw = validRaw();
    (raw.sfx as Loose)['star'].wave = 'cowbell';
    (raw.sfx as Loose)['cash'].volume = 3;
    const text = errorsOf(raw).join('\n');
    expect(text).toContain('sfx.json');
    expect(text).toContain('wave');
    expect(text).toContain('volume');
  });
});
