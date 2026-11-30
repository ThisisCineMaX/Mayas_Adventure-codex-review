import { describe, expect, it } from 'vitest';
import { buildContent, type RawContent } from './registry';
import { validRaw } from './testFixtures';
import { findReferenceErrors } from './validate';

type Loose = Record<string, any>;
const npc = (raw: RawContent) => (raw.npcs as Loose)['npcs/sam.json'];
const dlg = (raw: RawContent) => (raw.dialogues as Loose)['dialogue/sam.json'];
const quest = (raw: RawContent) => (raw.quests as Loose)['quests/q.json'];
const shoot = (raw: RawContent) => (raw.shoots as Loose)['shoots/s.json'];
const cutscene = (raw: RawContent) => (raw.cutscenes as Loose)['cutscenes/intro.json'];
const sprite = (raw: RawContent) => (raw.sprites as Loose)['sprites/hero.json'];

/** Breaks the fixture with `mutate`, then returns the reference errors. */
function refErrors(mutate: (raw: RawContent) => void): string[] {
  const raw = validRaw();
  mutate(raw);
  return findReferenceErrors(buildContent(raw));
}

function expectOne(errors: string[], text: string): void {
  expect(errors).toHaveLength(1);
  expect(errors[0]).toContain(text);
}

describe('findReferenceErrors', () => {
  it('finds nothing in valid content', () => {
    expect(findReferenceErrors(buildContent(validRaw()))).toEqual([]);
  });

  it('flags a node next that points at a missing node', () => {
    expectOne(refErrors((r) => (dlg(r).nodes.hello.next = 'yse')), 'dialogue sam: node "hello" → missing node "yse"');
  });

  it('flags a choice next that points at a missing node', () => {
    expectOne(refErrors((r) => (dlg(r).nodes.pitch.choices[0].next = 'nope')), 'missing node "nope"');
  });

  it('flags an entry that starts at a missing node', () => {
    expectOne(refErrors((r) => (dlg(r).entries[1].node = 'ghost')), 'missing node "ghost"');
  });

  it('flags a dialogue whose last entry has a condition (no fallback)', () => {
    expectOne(refErrors((r) => (dlg(r).entries[1].if = [{ type: 'flag', flag: 'x' }])), 'dialogue sam: the last entry must have no "if"');
  });

  it('flags a hearts condition naming a missing NPC', () => {
    expectOne(refErrors((r) => (dlg(r).entries[0].if = [{ type: 'hearts', npc: 'ghost', min: 1 }])), 'missing NPC "ghost"');
  });

  it('flags an addHearts effect naming a missing NPC', () => {
    expectOne(
      refErrors((r) => dlg(r).nodes.yes.effects.push({ type: 'addHearts', npc: 'ghost', amount: 1 })),
      'missing NPC "ghost"',
    );
  });

  it('flags an NPC gift naming a missing item', () => {
    expectOne(refErrors((r) => (npc(r).gifts = { liked: ['trufle'] })), 'npc sam: gifts.liked names missing item "trufle"');
  });

  it('flags an unknown speaker', () => {
    expectOne(refErrors((r) => (dlg(r).nodes.hello.speaker = 'bob')), 'unknown speaker "bob"');
  });

  it('flags an NPC with a missing dialogue', () => {
    expectOne(refErrors((r) => (npc(r).dialogue = 'nobody')), 'missing dialogue "nobody"');
  });

  it('flags an NPC with a missing sprite', () => {
    expectOne(refErrors((r) => (npc(r).sprite = 'ghost')), 'missing sprite "ghost"');
  });

  it('flags a quest with a missing giver', () => {
    expectOne(refErrors((r) => (quest(r).giver = 'nobody')), 'missing NPC "nobody"');
  });

  it('flags startQuest and startShoot naming missing ids', () => {
    const errors = refErrors((r) => {
      dlg(r).nodes.yes.effects = [
        { type: 'startQuest', quest: 'nope_q' },
        { type: 'startShoot', shoot: 'nope_s' },
      ];
    });
    expect(errors).toHaveLength(2);
    expect(errors.join('\n')).toContain('missing quest "nope_q"');
    expect(errors.join('\n')).toContain('missing shoot "nope_s"');
  });

  it('flags questDone, questAt and shootStars naming missing ids', () => {
    const errors = refErrors((r) => {
      dlg(r).entries[0].if = [
        { type: 'questDone', quest: 'x_q' },
        { type: 'questAt', quest: 'y_q', step: 'a' },
        { type: 'shootStars', shoot: 'z_s', min: 1 },
      ];
    });
    expect(errors).toHaveLength(3);
    expect(errors.join('\n')).toContain('missing quest "x_q"');
    expect(errors.join('\n')).toContain('missing quest "y_q"');
    expect(errors.join('\n')).toContain('missing shoot "z_s"');
  });

  it('flags questAt naming a step the quest lacks', () => {
    expectOne(
      refErrors((r) => (dlg(r).entries[0].if = [{ type: 'questAt', quest: 'q', step: 'zzz' }])),
      'quest "q" has no step "zzz"',
    );
  });

  it('checks conditions inside quest steps too', () => {
    expectOne(refErrors((r) => (quest(r).steps[1].completeWhen[0].shoot = 'gone')), 'missing shoot "gone"');
  });

  it('flags a sprite texture that is not a spritesheet asset', () => {
    expectOne(refErrors((r) => (sprite(r).texture = 'nope_tex')), 'texture "nope_tex" is not in assets.spritesheets');
  });

  it('flags a shoot background that is not an image asset', () => {
    expectOne(refErrors((r) => (shoot(r).background = 'nope_bg')), 'background "nope_bg" is not in assets.images');
  });

  it('flags a shoot with a missing NPC or subject sprite', () => {
    // The contract for sam then also has no shoot; only the shoot's own error is checked here.
    const errors = refErrors((r) => (shoot(r).npc = 'nobody'));
    expect(errors.filter((e) => e.startsWith('shoot s'))).toEqual(['shoot s: missing NPC "nobody"']);
    expectOne(refErrors((r) => (shoot(r).subject.sprite = 'ghost')), 'missing sprite "ghost"');
  });
});

describe('item references', () => {
  it('flags an unknown item in a condition and an effect', () => {
    expectOne(refErrors((r) => (dlg(r).entries[0].if = [{ type: 'hasItem', item: 'trufle' }])), 'missing item "trufle"');
    expectOne(
      refErrors((r) => dlg(r).nodes.yes.effects.push({ type: 'giveItem', item: 'trufle' })),
      'missing item "trufle"',
    );
    expectOne(
      refErrors((r) => dlg(r).nodes.yes.effects.push({ type: 'takeItem', item: 'trufle' })),
      'missing item "trufle"',
    );
  });

  it('flags an icon that is not in assets.images', () => {
    expectOne(refErrors((r) => ((r.items as Loose)['items/coffee.json'].icon = 'x')), 'icon "x" is not in assets.images');
  });
});

describe('hook data references', () => {
  it('flags a speaker portrait that is not an image', () => {
    expectOne(refErrors((r) => ((r.speakers as Loose)['maya'].portrait = 'nope')), 'speaker maya: portrait "nope"');
  });

  it('flags an NPC portrait that is not an image', () => {
    expectOne(refErrors((r) => (npc(r).portrait = 'nope')), 'npc sam: portrait "nope"');
  });

  it('flags an unknown shoot reviewer', () => {
    expectOne(refErrors((r) => (shoot(r).reviewer = 'bob')), 'shoot s: unknown reviewer "bob"');
  });

  it('accepts an NPC as reviewer', () => {
    expect(refErrors((r) => (shoot(r).reviewer = 'sam'))).toEqual([]);
  });

  it('flags a missing reveal image', () => {
    expectOne(refErrors((r) => (shoot(r).reveal['3'] = 'nope')), 'shoot s: reveal "nope"');
  });

  it('requires maya and glorp speakers', () => {
    const errors = refErrors((r) => delete (r.speakers as Loose)['glorp']);
    expect(errors).toContain('speakers.json: missing built-in speaker "glorp"');
  });

  it('accepts any speakers.json id as a dialogue speaker', () => {
    const errors = refErrors((r) => {
      (r.speakers as Loose)['narrator'] = { name: 'Narrator', blip: 300 };
      dlg(r).nodes.after.speaker = 'narrator';
    });
    expect(errors).toEqual([]);
  });

  describe('cutscenes', () => {
    it('flags a missing background', () => {
      expectOne(refErrors((r) => (cutscene(r).background = 'nope')), 'cutscene intro: background "nope" is not in assets.images');
    });

    it('flags a missing actor sprite', () => {
      expectOne(refErrors((r) => (cutscene(r).actors[0].sprite = 'ghost')), 'missing sprite "ghost"');
    });

    it('flags an actor who is neither an NPC nor a speaker', () => {
      expectOne(refErrors((r) => (cutscene(r).actors[0].id = 'bob')), 'unknown actor "bob"');
    });

    it('flags a missing dialogue', () => {
      expectOne(refErrors((r) => (cutscene(r).dialogue = 'nobody')), 'missing dialogue "nobody"');
    });
  });

  describe('ids the code starts by name', () => {
    it('requires the intro cutscene the title screen starts, naming the file to add', () => {
      const errors = refErrors((r) => delete (r.cutscenes as Loose)['cutscenes/intro.json']);
      expectOne(errors, 'cutscenes/intro.json');
      expect(errors[0]).toContain('"intro"');
    });

    it('requires the title background image, naming assets.json', () => {
      const errors = refErrors((r) => delete (r.assets as Loose).images['bg_pier_placeholder']);
      expectOne(errors, 'assets.json');
      expect(errors[0]).toContain('"bg_pier_placeholder"');
    });
  });

  it('accepts a shoot prop whose fidget names a pose state, and flags one that does not', () => {
    const prop = { color: '#D9A25B', stroke: '#8B5E3C', w: 90, h: 14, yFrac: 0.56, angle: -8, fidget: { state: 'blink', px: 2 } };
    expect(refErrors((r) => (shoot(r).subject.prop = prop))).toEqual([]);
    expectOne(
      refErrors((r) => (shoot(r).subject.prop = { ...prop, fidget: { state: 'wiggle', px: 2 } })),
      'shoot s: prop fidget state "wiggle" is not one of its poses',
    );
  });

  it('flags shop stock with a missing item or no price, and openShop naming a missing shop', () => {
    const shops = (raw: RawContent) => raw.shops as Loose;
    expectOne(refErrors((r) => { shops(r)['shops/kiosk.json'].stock = [{ item: 'ghost' }]; }), 'missing item "ghost"');
    expectOne(refErrors((r) => { shops(r)['shops/kiosk.json'].stock = [{ item: 'truffle' }]; }), 'has no price');
    expectOne(
      refErrors((r) => { dlg(r).nodes.hello.effects = [{ type: 'openShop', shop: 'nope_shop' }]; }),
      'nope_shop',
    );
  });

  it('flags a contract target that is not an NPC, and a contract reward naming a missing item', () => {
    const contract = (raw: RawContent) => (raw.contracts as Loose)['contracts/c1.json'];
    expectOne(refErrors((r) => { contract(r).targets = ['ghost']; }), 'contract c1: missing NPC "ghost"');
    expectOne(
      refErrors((r) => { contract(r).reward = [{ type: 'giveItem', item: 'nope_item' }]; }),
      'contract c1: missing item "nope_item"',
    );
  });

  it('flags a contract in an unknown place', () => {
    expectOne(refErrors((r) => { (r.contracts as Loose)['contracts/c1.json'].place = 'mars'; }), 'contract c1: missing place "mars"');
  });

  it('flags a contract target that has no shoot', () => {
    expectOne(
      refErrors((r) => {
        (r.npcs as Loose)['npcs/kim.json'] = { id: 'kim', name: 'Kim', role: 'target', sprite: 'hero', dialogue: 'sam' };
        (r.contracts as Loose)['contracts/c1.json'].targets = ['kim'];
      }),
      'contract c1: target "kim" has no shoot',
    );
  });

  it('flags a contract reward that would be ignored', () => {
    for (const effect of [{ type: 'startShoot', shoot: 's' }, { type: 'openShop', shop: 'kiosk' }, { type: 'claimContract', contract: 'c1' }]) {
      expectOne(refErrors((r) => { (r.contracts as Loose)['contracts/c1.json'].reward = [effect]; }), `reward may not use "${effect.type}"`);
    }
  });

  it('flags a shop stock condition naming a missing quest', () => {
    const stock = [{ item: 'coffee', if: [{ type: 'questDone', quest: 'nope_quest' }] }];
    expectOne(refErrors((r) => { (r.shops as Loose)['shops/kiosk.json'].stock = stock; }), 'missing quest "nope_quest"');
  });

  it('accepts glorp as an NPC instead of a speaker', () => {
    const errors = refErrors((r) => {
      delete (r.speakers as Loose)['glorp'];
      (r.npcs as Loose)['npcs/glorp.json'] = { id: 'glorp', name: 'Mr. Glorp', role: 'townsfolk', sprite: 'hero', dialogue: 'sam' };
    });
    expect(errors).toEqual([]);
  });
});
