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
