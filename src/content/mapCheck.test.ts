import { describe, expect, it } from 'vitest';
import { findMapErrors } from './mapCheck';
import { findWorldErrors } from './mapWorld';
import { buildContent, type ContentDb, type RawContent } from './registry';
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

  it('flags a map without any spawn', () => {
    const m = map();
    m.layers[2]!.objects = m.layers[2]!.objects!.filter((o) => o.type !== 'spawn');
    expect(findMapErrors('m', m, db())).toEqual(['map m: needs at least one "spawn" object']);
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

const exitObj = (over: Record<string, unknown> = {}) => ({
  name: 'door', type: 'exit', x: 0, y: 0, width: 16, height: 16,
  properties: [{ name: 'to', type: 'string', value: 'old_harbor' }, { name: 'spawn', type: 'string', value: 'player' }],
  ...over,
});

describe('exits, actions and spawns', () => {
  it('rejects a spawn inside an exit', () => {
    const m = map();
    m.layers[2]!.objects!.push(exitObj({ x: 0, y: 0, width: 16, height: 16 }) as never);
    expect(findMapErrors('m', m, db())).toEqual(['map m: spawn "player" lies inside the exit to "old_harbor"']);
  });

  it('accepts a spawn just outside an exit', () => {
    const m = map();
    m.layers[2]!.objects!.push(exitObj({ x: 8, y: 8, width: 16, height: 16 }) as never);
    m.layers[2]!.objects![0]!.x = 7;
    expect(findMapErrors('m', m, db())).toEqual([]);
  });

  it('accepts a spawn on the right or bottom edge of an exit (the same rule Town walks by)', () => {
    const right = map();
    right.layers[2]!.objects!.push(exitObj({ x: -8, y: 0, width: 16, height: 16 }) as never);
    expect(findMapErrors('m', right, db())).toEqual([]);
    const bottom = map();
    bottom.layers[2]!.objects!.push(exitObj({ x: 0, y: -8, width: 16, height: 16 }) as never);
    expect(findMapErrors('m', bottom, db())).toEqual([]);
  });

  it('rejects an exit to an unknown place', () => {
    const m = map();
    m.layers[2]!.objects!.push(exitObj({ x: 100, y: 100, properties: [{ name: 'to', type: 'string', value: 'mars' }, { name: 'spawn', type: 'string', value: 'player' }] }) as never);
    expect(findMapErrors('m', m, db())).toEqual(['map m: exit names unknown place "mars"']);
  });

  it('rejects duplicate spawn names', () => {
    const m = map();
    m.layers[2]!.objects!.push({ name: 'player', type: 'spawn', x: 50, y: 50 } as never);
    expect(findMapErrors('m', m, db())).toEqual(['map m: duplicate spawn name "player"']);
  });

  it('rejects an unknown action', () => {
    const m = map();
    m.layers[2]!.objects!.push({ name: 'a', type: 'action', x: 60, y: 60, properties: [{ name: 'action', type: 'string', value: 'dance' }] } as never);
    expect(findMapErrors('m', m, db())).toEqual(['map m: action object at 60,60 has unknown action "dance"']);
  });

  it('accepts sleep and board actions', () => {
    const m = map();
    for (const a of ['sleep', 'board']) {
      m.layers[2]!.objects!.push({ name: a, type: 'action', x: 60, y: 60, properties: [{ name: 'action', type: 'string', value: a }] } as never);
    }
    expect(findMapErrors('m', m, db())).toEqual([]);
  });
});

function twoPlaceRaw(): RawContent {
  const raw = validRaw();
  (raw.sprites as Record<string, Record<string, unknown>>)['sprites/maya.json'] = {
    ...(raw.sprites as Record<string, Record<string, unknown>>)['sprites/hero.json'],
    id: 'maya',
  };
  (raw.assets as { tilemaps: Record<string, string> }).tilemaps['room_map'] = 'assets/room.json';
  (raw.places as Record<string, unknown>)['places/room.json'] = { id: 'room', name: 'Room', map: 'room_map', kind: 'interior' };
  return raw;
}

describe('findWorldErrors', () => {
  const room = () => {
    const m = map();
    m.layers[2]!.objects = [
      { name: 'door_in', type: 'spawn', x: 40, y: 40 },
      exitObj({ x: 0, y: 0, properties: [{ name: 'to', type: 'string', value: 'old_harbor' }, { name: 'spawn', type: 'string', value: 'from_room' }] }),
    ] as never;
    return m;
  };
  const harbor = () => {
    const m = map();
    m.layers[2]!.objects!.push(exitObj({ x: 100, y: 100, properties: [{ name: 'to', type: 'string', value: 'room' }, { name: 'spawn', type: 'string', value: 'door_in' }] }) as never);
    m.layers[2]!.objects!.push({ name: 'from_room', type: 'spawn', x: 120, y: 140 } as never);
    return m;
  };

  it('accepts a two-place fixture world', () => {
    const d = buildContent(twoPlaceRaw());
    expect(findWorldErrors({ map: harbor(), room_map: room() }, d)).toEqual([]);
    expect(findMapErrors('map', harbor(), d)).toEqual([]);
    expect(findMapErrors('room_map', room(), d)).toEqual([]);
  });

  it('rejects an exit whose target spawn is missing', () => {
    const h = harbor();
    h.layers[2]!.objects![2]!.properties![1]!.value = 'nowhere';
    expect(findWorldErrors({ map: h, room_map: room() }, buildContent(twoPlaceRaw()))).toEqual([
      'place old_harbor: exit to "room" names missing spawn "nowhere"',
    ]);
  });

  it('world.start must point at an existing spawn', () => {
    const raw = twoPlaceRaw();
    (raw.world as { start: { spawn: string } }).start.spawn = 'nope';
    expect(findWorldErrors({ map: harbor(), room_map: room() }, buildContent(raw))).toEqual([
      'world.json: start.spawn "nope" is not a spawn in place "old_harbor"',
    ]);
  });

  it('rejects a place whose map is not loaded by assets.json', () => {
    const raw = twoPlaceRaw();
    delete (raw.assets as { tilemaps: Record<string, string> }).tilemaps['room_map'];
    expect(findWorldErrors({ map: harbor() }, buildContent(raw))).toContain('place room: map "room_map" is not in assets.tilemaps');
  });
});
