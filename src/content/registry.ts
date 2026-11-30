import type { z } from 'zod';
import {
  AssetsSchema,
  DialogueSchema,
  NpcSchema,
  QuestSchema,
  ShootSchema,
  SpriteSchema,
  TuningSchema,
  type Assets,
  type Dialogue,
  type Npc,
  type Quest,
  type Shoot,
  type Sprite,
  type Tuning,
} from './schema';

/** Content files keyed by path relative to src/data/, e.g. "npcs/samantha.json". */
export type RawContent = {
  npcs: Record<string, unknown>;
  dialogues: Record<string, unknown>;
  quests: Record<string, unknown>;
  shoots: Record<string, unknown>;
  sprites: Record<string, unknown>;
  assets: unknown;
  tuning: unknown;
};

export type ContentDb = {
  npcs: Map<string, Npc>;
  dialogues: Map<string, Dialogue>;
  quests: Map<string, Quest>;
  shoots: Map<string, Shoot>;
  sprites: Map<string, Sprite>;
  assets: Assets;
  tuning: Tuning;
};

export class ContentError extends Error {
  readonly errors: string[];
  constructor(errors: string[]) {
    super(`Content has ${errors.length} problem(s):\n${errors.join('\n')}`);
    this.name = 'ContentError';
    this.errors = errors;
  }
}

/** Built-in speakers that are not NPC files. */
export const SPEAKERS: Readonly<Record<string, string>> = { maya: 'Maya', glorp: 'Mr. Glorp' };

export function speakerName(db: ContentDb, id: string): string {
  return db.npcs.get(id)?.name ?? SPEAKERS[id] ?? id;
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
  const sprites = parseFolder(SpriteSchema, raw.sprites, errors);
  const assets = parseOne(AssetsSchema, 'assets.json', raw.assets, errors);
  const tuning = parseOne(TuningSchema, 'tuning.json', raw.tuning, errors);
  if (errors.length > 0 || !assets || !tuning) throw new ContentError(errors);
  return { npcs, dialogues, quests, shoots, sprites, assets, tuning };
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
    sprites: rekey(import.meta.glob('../data/sprites/*.json', { eager: true, import: 'default' })),
    assets: Object.values(import.meta.glob('../data/assets.json', { eager: true, import: 'default' }))[0],
    tuning: Object.values(import.meta.glob('../data/tuning.json', { eager: true, import: 'default' }))[0],
  });
}
