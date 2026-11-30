import { z } from 'zod';

/** Zod schemas for every content file in src/data/. Formats are documented in CLAUDE.md. */

export const DIRECTIONS = ['down', 'up', 'left', 'right'] as const;
export type Direction = (typeof DIRECTIONS)[number];

const Id = z.string().regex(/^[a-z0-9_]+$/, 'ids are snake_case');
const Text = z.string().min(1);
const Unit = z.number().min(0).max(1);
/** Dialogue text-blip pitch in Hz. */
const Blip = z.number().min(80).max(1200);
const Point = z.strictObject({ x: z.number(), y: z.number() });
const Hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'colours are #RRGGBB');
const Ms = z.number().min(0);

export const ConditionSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('flag'), flag: Id }),
  z.strictObject({ type: z.literal('notFlag'), flag: Id }),
  z.strictObject({ type: z.literal('questActive'), quest: Id }),
  z.strictObject({ type: z.literal('questAt'), quest: Id, step: Id }),
  z.strictObject({ type: z.literal('questDone'), quest: Id }),
  z.strictObject({ type: z.literal('shootStars'), shoot: Id, min: z.number().int().min(0).max(3) }),
  z.strictObject({ type: z.literal('hasItem'), item: Id, count: z.number().int().min(1).optional() }),
  z.strictObject({ type: z.literal('hearts'), npc: Id, min: z.number().int().min(0).max(5) }),
  z.strictObject({ type: z.literal('rentOwed') }),
]);
export type Condition = z.infer<typeof ConditionSchema>;

export const EffectSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('setFlag'), flag: Id }),
  z.strictObject({ type: z.literal('clearFlag'), flag: Id }),
  z.strictObject({ type: z.literal('startQuest'), quest: Id }),
  z.strictObject({ type: z.literal('startShoot'), shoot: Id }),
  z.strictObject({ type: z.literal('openShop'), shop: Id }),
  z.strictObject({ type: z.literal('addMoney'), amount: z.number().int() }),
  z.strictObject({ type: z.literal('giveItem'), item: Id, count: z.number().int().min(1).optional() }),
  z.strictObject({ type: z.literal('takeItem'), item: Id, count: z.number().int().min(1).optional() }),
  /** Whole hearts (may be negative); the state stores points. */
  z.strictObject({ type: z.literal('addHearts'), npc: Id, amount: z.number().int() }),
  z.strictObject({ type: z.literal('payRent') }),
]);
export type Effect = z.infer<typeof EffectSchema>;

const Conditions = z.array(ConditionSchema).optional();
const Effects = z.array(EffectSchema).optional();

export const NpcSchema = z.strictObject({
  id: Id,
  name: Text,
  role: z.enum(['target', 'townsfolk']),
  sprite: Id,
  tint: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'tint must be #RRGGBB').optional(),
  dialogue: Id,
  portrait: Id.optional(),
  blip: Blip.optional(),
  /** Album-only targets and shoot targets get a page: `order` sorts pages, `teaser` shows while locked. */
  album: z.strictObject({ order: z.number().int(), teaser: Text }).optional(),
  /** Item ids this NPC loves, likes or hates as gifts; anything else is neutral. */
  gifts: z.strictObject({ loved: z.array(Id).optional(), liked: z.array(Id).optional(), hated: z.array(Id).optional() }).optional(),
});
export type Npc = z.infer<typeof NpcSchema>;

const ChoiceSchema = z.strictObject({ text: Text, next: Id.nullable(), if: Conditions });

export const DialogueNodeSchema = z
  .strictObject({
    speaker: Id,
    text: Text,
    effects: Effects,
    next: Id.optional(),
    choices: z.array(ChoiceSchema).min(1).optional(),
  })
  .refine((n) => !(n.next !== undefined && n.choices !== undefined), {
    message: 'a node has at most one of "next" or "choices"',
  });
export type DialogueNode = z.infer<typeof DialogueNodeSchema>;

export const DialogueSchema = z.strictObject({
  id: Id,
  entries: z.array(z.strictObject({ if: Conditions, node: Id })).min(1),
  nodes: z.record(Id, DialogueNodeSchema),
});
export type Dialogue = z.infer<typeof DialogueSchema>;

export const QuestSchema = z.strictObject({
  id: Id,
  title: Text,
  giver: Id,
  steps: z
    .array(
      z.strictObject({
        id: Id,
        hint: Text,
        completeWhen: z.array(ConditionSchema).min(1),
        onComplete: Effects,
      }),
    )
    .min(1),
});
export type Quest = z.infer<typeof QuestSchema>;

const PoseSchema = z.strictObject({
  state: Id,
  cue: Text,
  quality: Unit,
  durationMs: z
    .tuple([z.number().positive(), z.number().positive()])
    .refine(([min, max]) => min <= max, { message: 'durationMs is [min, max] with min <= max' }),
  weight: z.number().positive(),
  moves: z.boolean(),
  windup: z
    .strictObject({
      cue: Text,
      durationMs: z
        .tuple([z.number().positive(), z.number().positive()])
        .refine(([min, max]) => min <= max, { message: 'durationMs is [min, max] with min <= max' }),
    })
    .optional(),
});

export const ShootSchema = z.strictObject({
  id: Id,
  npc: Id,
  background: Id,
  shots: z.number().int().min(1),
  subject: z.strictObject({
    sprite: Id,
    scale: z.number().positive(),
    box: z.strictObject({ w: z.number().positive(), h: z.number().positive() }),
    focus: Point,
    path: z.array(Point).min(1),
    speed: z.number().min(0),
    /** Optional placeholder prop drawn over the subject (the baguette). Absent = no prop. */
    prop: z
      .strictObject({
        color: Hex,
        stroke: Hex,
        w: z.number().positive(),
        h: z.number().positive(),
        /** Height of the prop's centre inside the hit box, 0 = top, 1 = feet. */
        yFrac: z.number().min(0).max(1),
        angle: z.number(),
        /** While the pose `state` plays, the prop shifts `px` right and up. */
        fidget: z.strictObject({ state: Id, px: z.number() }).optional(),
      })
      .optional(),
  }),
  poses: z.array(PoseSchema).min(1),
  viewfinder: z.strictObject({
    aspect: z.number().positive(),
    widths: z.array(z.number().positive()).min(1),
    speed: z.number().positive(),
  }),
  scoring: z.strictObject({
    weights: z.strictObject({ framing: z.number().min(0), timing: z.number().min(0) }),
    framing: z.strictObject({
      thirds: z.number().min(0),
      fill: z.number().min(0),
      idealFill: z.number().gt(0).max(1),
    }),
    thresholds: z
      .strictObject({ two: Unit, three: Unit })
      .refine((t) => t.two < t.three, { message: 'thresholds.two must be below thresholds.three' }),
  }),
  reviews: z.strictObject({ '0': Text, '1': Text, '2': Text, '3': Text }),
  pay: z
    .tuple([z.number().int().min(0), z.number().int().min(0), z.number().int().min(0), z.number().int().min(0)])
    .refine((p) => p.every((v, i) => i === 0 || v >= (p[i - 1] ?? 0)), { message: 'pay must not decrease with more stars' }),
  reviewer: Id,
  reveal: z.strictObject({ '1': Id, '2': Id, '3': Id }),
});
export type Shoot = z.infer<typeof ShootSchema>;

export const SpriteSchema = z
  .strictObject({
    id: Id,
    texture: Id,
    frameWidth: z.number().int().positive(),
    frameHeight: z.number().int().positive(),
    /** Pixel row of the soles, from the frame top. Default frameHeight - 2. */
    feetY: z.number().int().min(0).optional(),
    body: z.strictObject({
      w: z.number().positive(),
      h: z.number().positive(),
      offsetX: z.number(),
      offsetY: z.number(),
    }),
    animations: z.record(
      z.string().regex(/^[a-z0-9_]+-(down|up|left|right)$/, 'animation names are <action>-<down|up|left|right>'),
      z.strictObject({ frames: z.array(z.number().int().min(0)).min(1), fps: z.number().positive() }),
    ),
  })
  .refine((s) => s.feetY === undefined || s.feetY <= s.frameHeight, { message: 'feetY must be inside the frame', path: ['feetY'] });
export type Sprite = z.infer<typeof SpriteSchema>;

export const CutsceneSchema = z.strictObject({
  id: Id,
  background: Id,
  actors: z
    .array(
      z.strictObject({
        id: Id,
        sprite: Id,
        x: z.number(),
        y: z.number(),
        facing: z.enum(DIRECTIONS),
        tint: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'tint must be #RRGGBB').optional(),
        scale: z.number().positive().optional(),
      }),
    )
    .min(1),
  dialogue: Id,
  then: z.literal('town'),
});
export type Cutscene = z.infer<typeof CutsceneSchema>;

const AssetMap = z.record(Id, Text);
export const AssetsSchema = z.strictObject({
  images: AssetMap,
  spritesheets: AssetMap,
  tilesets: AssetMap,
  tilemaps: AssetMap,
});
export type Assets = z.infer<typeof AssetsSchema>;

export const TuningSchema = z.strictObject({
  player: z.strictObject({ walkSpeed: z.number().positive() }),
  interact: z.strictObject({
    range: z.number().positive(),
    /** After a dialogue closes or Town wakes, interact is ignored this long so one press can't reopen it. */
    cooldownMs: Ms,
  }),
  dialogue: z.strictObject({ charsPerSecond: z.number().positive() }),
  shoot: z.strictObject({
    flashMs: z.number().min(0),
    reviewHoldMs: z.number().min(0),
    /** How long the reveal polaroid takes to develop untouched (ms). */
    developMs: z.number().positive(),
    /** Share of the remaining develop time each shake cuts (0-1). */
    shakeCut: z.number().min(0).max(1),
    /** Space/Esc while the reveal presents speeds its clock and tweens up by this factor. */
    hurryScale: z.number().min(1),
    /** Once the reveal is done, presses are ignored this long so mashing can't leave before the pay is read. */
    leaveGraceMs: Ms,
  }),
  /** Pacing of the developing-polaroid reveal, in ms. */
  reveal: z.strictObject({
    slideMs: Ms,
    popHoldMs: Ms,
    restMs: Ms,
    starsBeforeMs: Ms,
    starStaggerMs: Ms,
    portraitSlideMs: Ms,
    payBeforeMs: Ms,
    payCountMs: Ms,
    hintBeforeMs: Ms,
    hintBlinkMs: z.number().positive(),
  }),
  /** Town HUD and overlay feel, in ms. */
  hud: z.strictObject({ moneyCountMs: Ms, moneyBumpMs: Ms, toastMs: z.number().positive() }),
  /** Hearts economy: points per heart, the cap in hearts, and points per gift kind and daily chat. */
  hearts: z.strictObject({
    pointsPerHeart: z.number().int().positive(),
    max: z.number().int().positive(),
    loved: z.number().int(),
    liked: z.number().int(),
    neutral: z.number().int(),
    hated: z.number().int(),
    chat: z.number().int(),
  }),
  economy: z.strictObject({
    rentAmount: z.number().int().min(0),
    rentEveryDays: z.number().int().positive(),
    hintPrice: z.number().int().min(0),
  }),
});
export type Tuning = z.infer<typeof TuningSchema>;

export const SpeakerSchema = z.strictObject({ name: Text, portrait: Id.optional(), blip: Blip });
export type Speaker = z.infer<typeof SpeakerSchema>;
export const SpeakersSchema = z.record(Id, SpeakerSchema);

export const SFX_NAMES = ['shutter', 'flash', 'star', 'cash', 'select', 'confirm', 'deny', 'develop', 'blip'] as const;

export const SfxDefSchema = z.strictObject({
  wave: z.enum(['sine', 'square', 'triangle', 'sawtooth', 'noise']),
  freq: z.tuple([z.number().positive(), z.number().positive()]),
  durationMs: z.number().positive(),
  volume: Unit,
});
export type SfxDef = z.infer<typeof SfxDefSchema>;
export const SfxSchema = z.record(Id, SfxDefSchema).superRefine((defs, ctx) => {
  for (const name of SFX_NAMES) {
    if (!(name in defs)) ctx.addIssue({ code: 'custom', message: `missing required sound "${name}"` });
  }
});
export type Sfx = z.infer<typeof SfxSchema>;

/** A UI template that must contain every listed `{placeholder}`. */
const Template = (...keys: string[]) =>
  Text.superRefine((s, ctx) => {
    for (const k of keys) if (!s.includes(`{${k}}`)) ctx.addIssue({ code: 'custom', message: `must contain {${k}}` });
  });
const AmountText = Template('amount');

export const UiSchema = z.strictObject({
  title: z.strictObject({ name: Text, tagline: Text, pressKey: Text }),
  ageGate: z.strictObject({ question: Text, details: Text, yes: Text, no: Text, refused: Text }),
  shoot: z.strictObject({
    controls: Text,
    framing: Text,
    timing: Text,
    /** Wraps a review in quote marks: must contain {text}. */
    quote: Template('text'),
    backToTown: Text,
    shakeIt: Text,
    developing: Text,
    paid: AmountText,
    unpaid: Text,
  }),
  town: z.strictObject({ money: AmountText, albumHint: Text }),
  album: z.strictObject({ title: Text, locked: Text, empty: Text, closeHint: Text, counter: Template('page', 'total') }),
  sound: z.strictObject({ on: Text, off: Text }),
  errors: z.strictObject({ header: Text }),
});
export type Ui = z.infer<typeof UiSchema>;

/** Phase B schemas live in worldSchema.ts. */
export * from './worldSchema';
