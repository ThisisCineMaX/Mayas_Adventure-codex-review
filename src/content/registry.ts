import type { z } from 'zod';
import {
  AssetsSchema,
  ContractSchema,
  CutsceneSchema,
  DialogueSchema,
  ItemSchema,
  ShopSchema,
  NpcSchema,
  PlaceSchema,
  QuestSchema,
  SfxSchema,
  ShootSchema,
  SpeakersSchema,
  SpriteSchema,
  TuningSchema,
  UiSchema,
  WorldSchema,
  type Assets,
  type Contract,
  type Cutscene,
  type Dialogue,
  type Item,
  type Shop,
  type Npc,
  type Place,
  type Quest,
  type Sfx,
  type Shoot,
  type Speaker,
  type Sprite,
  type Tuning,
  type Ui,
  type World,
} from './schema';

/** Content files keyed by path relative to src/data/, e.g. "npcs/samantha.json". */
export type RawContent = {
  npcs: Record<string, unknown>;
  dialogues: Record<string, unknown>;
  quests: Record<string, unknown>;
  shoots: Record<string, unknown>;
  cutscenes: Record<string, unknown>;
  sprites: Record<string, unknown>;
  items: Record<string, unknown>;
  shops: Record<string, unknown>;
  contracts: Record<string, unknown>;
  places: Record<string, unknown>;
  assets: unknown;
  tuning: unknown;
  ui: unknown;
  speakers: unknown;
  sfx: unknown;
  world: unknown;
};

export type ContentDb = {
  npcs: Map<string, Npc>;
  dialogues: Map<string, Dialogue>;
  quests: Map<string, Quest>;
  shoots: Map<string, Shoot>;
  cutscenes: Map<string, Cutscene>;
  sprites: Map<string, Sprite>;
  items: Map<string, Item>;
  shops: Map<string, Shop>;
  contracts: Map<string, Contract>;
  places: Map<string, Place>;
  assets: Assets;
  tuning: Tuning;
  ui: Ui;
  speakers: Record<string, Speaker>;
  sfx: Sfx;
  world: World;
};

export class ContentError extends Error {
  readonly errors: string[];
  constructor(errors: string[]) {
    super(`Content has ${errors.length} problem(s):\n${errors.join('\n')}`);
    this.name = 'ContentError';
    this.errors = errors;
  }
}

export type SpeakerInfo = { name: string; portrait: string | null; blip: number };

const DEFAULT_BLIP = 440;

/** Name, portrait key and text-blip pitch for a speaker id: an NPC, else speakers.json, else defaults. */
export function speakerInfo(db: ContentDb, id: string): SpeakerInfo {
  const npc = db.npcs.get(id);
  const speaker = db.speakers[id];
  return {
    name: npc?.name ?? speaker?.name ?? id,
    portrait: npc?.portrait ?? speaker?.portrait ?? null,
    blip: npc?.blip ?? speaker?.blip ?? DEFAULT_BLIP,
  };
}

/** Default soles row: 2 px above the frame bottom, where the placeholder frames put them. */
const DEFAULT_FEET_INSET = 2;

/** Origin Y (0-1) that puts a sprite's soles on its position: `feetY` from the layout, else frameHeight - 2. */
export function feetOriginY(sprite: Sprite): number {
  return (sprite.feetY ?? sprite.frameHeight - DEFAULT_FEET_INSET) / sprite.frameHeight;
}

export function speakerName(db: ContentDb, id: string): string {
  return speakerInfo(db, id).name;
}

function parseOne<T>(schema: z.ZodType<T>, file: string, data: unknown, errors: string[]): T | undefined {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  for (const issue of result.error.issues) {
    const path = issue.path.map(String).join('.') || '(root)';
    errors.push(`${file}: ${path}: ${issue.message}`);
  }
  return undefined;
}

function parseFolder<T extends { id: string }>(
  schema: z.ZodType<T>,
  files: Record<string, unknown>,
  errors: string[],
): Map<string, T> {
  const map = new Map<string, T>();
  for (const [file, data] of Object.entries(files)) {
    const parsed = parseOne(schema, file, data, errors);
    if (!parsed) continue;
    const expected = (file.split('/').pop() ?? file).replace(/\.json$/, '');
    if (parsed.id !== expected) {
      errors.push(`${file}: id: id "${parsed.id}" must match the file name "${expected}"`);
      continue;
    }
    map.set(parsed.id, parsed);
  }
  return map;
}

/** Validates raw content against the schemas. Throws ContentError listing every problem. */
export function buildContent(raw: RawContent): ContentDb {
  const errors: string[] = [];
  const npcs = parseFolder(NpcSchema, raw.npcs, errors);
  const dialogues = parseFolder(DialogueSchema, raw.dialogues, errors);
  const quests = parseFolder(QuestSchema, raw.quests, errors);
  const shoots = parseFolder(ShootSchema, raw.shoots, errors);
  const cutscenes = parseFolder(CutsceneSchema, raw.cutscenes, errors);
  const sprites = parseFolder(SpriteSchema, raw.sprites, errors);
  const items = parseFolder(ItemSchema, raw.items, errors);
  const shops = parseFolder(ShopSchema, raw.shops, errors);
  const contracts = parseFolder(ContractSchema, raw.contracts, errors);
  const places = parseFolder(PlaceSchema, raw.places, errors);
  const assets = parseOne(AssetsSchema, 'assets.json', raw.assets, errors);
  const tuning = parseOne(TuningSchema, 'tuning.json', raw.tuning, errors);
  const ui = parseOne(UiSchema, 'ui.json', raw.ui, errors);
  const speakers = parseOne(SpeakersSchema, 'speakers.json', raw.speakers, errors);
  const sfx = parseOne(SfxSchema, 'sfx.json', raw.sfx, errors);
  const world = parseOne(WorldSchema, 'world.json', raw.world, errors);
  if (errors.length > 0 || !assets || !tuning || !ui || !speakers || !sfx || !world) throw new ContentError(errors);
  return { npcs, dialogues, quests, shoots, cutscenes, sprites, items, shops, contracts, places, assets, tuning, ui, speakers, sfx, world };
}

/** Re-keys Vite glob results from "../data/npcs/x.json" to "npcs/x.json". */
function rekey(files: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(files).map(([path, data]) => [path.replace(/^\.\.\/data\//, ''), data]),
  );
}

/** Loads every content file in src/data/ (found by glob, so new files need no code change). */
export function loadContent(): ContentDb {
  return buildContent({
    npcs: rekey(import.meta.glob('../data/npcs/*.json', { eager: true, import: 'default' })),
    dialogues: rekey(import.meta.glob('../data/dialogue/*.json', { eager: true, import: 'default' })),
    quests: rekey(import.meta.glob('../data/quests/*.json', { eager: true, import: 'default' })),
    shoots: rekey(import.meta.glob('../data/shoots/*.json', { eager: true, import: 'default' })),
    cutscenes: rekey(import.meta.glob('../data/cutscenes/*.json', { eager: true, import: 'default' })),
    sprites: rekey(import.meta.glob('../data/sprites/*.json', { eager: true, import: 'default' })),
    items: rekey(import.meta.glob('../data/items/*.json', { eager: true, import: 'default' })),
    shops: rekey(import.meta.glob('../data/shops/*.json', { eager: true, import: 'default' })),
    contracts: rekey(import.meta.glob('../data/contracts/*.json', { eager: true, import: 'default' })),
    places: rekey(import.meta.glob('../data/places/*.json', { eager: true, import: 'default' })),
    assets: Object.values(import.meta.glob('../data/assets.json', { eager: true, import: 'default' }))[0],
    tuning: Object.values(import.meta.glob('../data/tuning.json', { eager: true, import: 'default' }))[0],
    ui: Object.values(import.meta.glob('../data/ui.json', { eager: true, import: 'default' }))[0],
    speakers: Object.values(import.meta.glob('../data/speakers.json', { eager: true, import: 'default' }))[0],
    sfx: Object.values(import.meta.glob('../data/sfx.json', { eager: true, import: 'default' }))[0],
    world: Object.values(import.meta.glob('../data/world.json', { eager: true, import: 'default' }))[0],
  });
}
