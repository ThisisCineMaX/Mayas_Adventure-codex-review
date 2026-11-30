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
    delete (raw.ui as Loose).album.closeHint;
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

describe('items', () => {
  it('accepts the fixture items and rejects a negative price', () => {
    expect(buildContent(validRaw()).items.get('coffee')?.price).toBe(5);
    const raw = validRaw();
    (raw.items as Loose)['items/coffee.json'].price = -1;
    expect(errorsOf(raw).join(' ')).toContain('items/coffee.json');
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

describe('final-review data additions', () => {
  const sprite = (raw: RawContent) => (raw.sprites as Loose)['sprites/hero.json'];
  const prop = { color: '#D9A25B', stroke: '#8B5E3C', w: 90, h: 14, yFrac: 0.56, angle: -8, fidget: { state: 'pose', px: 2 } };

  it('loads reveal hurry, reveal pacing, HUD timing and the interact cooldown from tuning', () => {
    const { tuning } = buildContent(validRaw());
    expect(tuning.shoot.hurryScale).toBe(4);
    expect(tuning.shoot.leaveGraceMs).toBe(400);
    expect(tuning.reveal.popHoldMs).toBe(450);
    expect(tuning.reveal.starStaggerMs).toBe(280);
    expect(tuning.hud.moneyCountMs).toBe(600);
    expect(tuning.hud.toastMs).toBeGreaterThan(0);
    expect(tuning.interact.cooldownMs).toBe(150);
  });

  it('rejects a hurry scale below 1 (it would slow the reveal down)', () => {
    const raw = validRaw();
    (raw.tuning as Loose).shoot.hurryScale = 0.5;
    expect(errorsOf(raw).join('\n')).toContain('hurryScale');
  });

  it('rejects tuning missing the reveal group', () => {
    const raw = validRaw();
    delete (raw.tuning as Loose).reveal;
    expect(errorsOf(raw).join('\n')).toContain('tuning.json');
  });

  it('has the review labels, quote, album counter and sound toasts in ui', () => {
    const { ui } = buildContent(validRaw());
    expect(ui.shoot.framing).toBeTruthy();
    expect(ui.shoot.timing).toBeTruthy();
    expect(ui.shoot.quote).toContain('{text}');
    expect(ui.album.counter).toContain('{page}');
    expect(ui.album.closeHint).toBeTruthy();
    expect(ui.sound.on).toBeTruthy();
    expect(ui.sound.off).toBeTruthy();
  });

  it('rejects the retired ui.shoot.bestShot key', () => {
    const raw = validRaw();
    (raw.ui as Loose).shoot.bestShot = 'BEST SHOT';
    expect(errorsOf(raw).join('\n')).toContain('bestShot');
  });

  it('rejects an album counter without {page} and {total}, and a quote without {text}', () => {
    const raw = validRaw();
    (raw.ui as Loose).album.counter = '{page}';
    (raw.ui as Loose).shoot.quote = 'quote';
    const text = errorsOf(raw).join('\n');
    expect(text).toContain('{total}');
    expect(text).toContain('{text}');
  });

  it('accepts a shoot without a prop and with one; rejects a bad prop colour', () => {
    expect(buildContent(validRaw()).shoots.get('s')?.subject.prop).toBeUndefined();
    const ok = validRaw();
    shoot(ok).subject.prop = prop;
    expect(buildContent(ok).shoots.get('s')?.subject.prop?.w).toBe(90);
    const bad = validRaw();
    shoot(bad).subject.prop = { ...prop, color: 'bread' };
    expect(errorsOf(bad).join('\n')).toContain('prop');
  });

  it('accepts pose-named animations like "hair_flip-down" so shoot pose art drops in by data', () => {
    const raw = validRaw();
    sprite(raw).animations['hair_flip-down'] = { frames: [3], fps: 6 };
    expect(buildContent(raw).sprites.get('hero')?.animations['hair_flip-down']?.fps).toBe(6);
  });

  it('accepts an optional sprite feetY inside the frame and rejects one below it', () => {
    const ok = validRaw();
    sprite(ok).feetY = 60;
    expect(buildContent(ok).sprites.get('hero')?.feetY).toBe(60);
    const bad = validRaw();
    sprite(bad).feetY = 65;
    expect(errorsOf(bad).join('\n')).toContain('feetY');
  });
});
