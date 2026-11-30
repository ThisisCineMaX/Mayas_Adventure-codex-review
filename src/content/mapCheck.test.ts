import { describe, expect, it } from 'vitest';
import { findMapErrors } from './mapCheck';
import { buildContent, type ContentDb } from './registry';
import { validRaw } from './testFixtures';

function db(withMaya = true): ContentDb {
  const raw = validRaw();
  if (withMaya) {
    (raw.sprites as Record<string, unknown>)['sprites/maya.json'] = {
      ...(raw.sprites as Record<string, Record<string, unknown>>)['sprites/hero.json'],
      id: 'maya',
    };
  }
  return buildContent(raw);
}

function map() {
  return {
    width: 2,
    height: 2,
    tilewidth: 16,
    tilesets: [{ name: 'tiles', firstgid: 1 }],
    layers: [
      { name: 'ground', type: 'tilelayer', data: [1, 1, 1, 1] },
      { name: 'above', type: 'tilelayer', data: [0, 0, 0, 0] },
      {
        name: 'entities',
        type: 'objectgroup',
        objects: [
          { name: 'player', type: 'spawn', x: 8, y: 8 },
          { name: 'sam', type: 'npc', x: 24, y: 8, properties: [{ name: 'npcId', type: 'string', value: 'sam' }] },
        ],
      },
    ],
  };
}

describe('findMapErrors', () => {
  it('finds nothing in a valid map', () => {
    expect(findMapErrors('m', map(), db())).toEqual([]);
  });

  it('flags a missing layer', () => {
    const m = map();
    m.layers = m.layers.filter((l) => l.name !== 'above');
    expect(findMapErrors('m', m, db())).toEqual(['map m: needs a tile layer named "above"']);
  });

  it('flags a tileset that assets.json does not load', () => {
    const m = map();
    m.tilesets[0]!.name = 'other';
    expect(findMapErrors('m', m, db())).toEqual(['map m: tileset "other" is not in assets.tilesets']);
  });

  it('flags a missing player spawn', () => {
    const m = map();
    m.layers[2]!.objects = m.layers[2]!.objects!.filter((o) => o.type !== 'spawn');
    expect(findMapErrors('m', m, db())).toEqual(['map m: needs exactly one "spawn" object named "player" (found 0)']);
  });

  it('flags an NPC object naming an unknown npcId', () => {
    const m = map();
    m.layers[2]!.objects![1]!.properties![0]!.value = 'nobody';
    expect(findMapErrors('m', m, db())).toEqual(['map m: npc object "sam" names unknown npcId "nobody"']);
  });

  it('flags missing sprites/maya.json', () => {
    expect(findMapErrors('m', map(), db(false))).toEqual(['map m: the player spawn needs sprites/maya.json']);
  });

  it('flags something that is not a map at all', () => {
    expect(findMapErrors('m', null, db())).toEqual(['map m: not a Tiled JSON map']);
  });
});
