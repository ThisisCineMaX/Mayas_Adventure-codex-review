# Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A playable browser prototype: Maya walks one screen of Old Harbor in 4 directions, talks to Chef Samantha through data-driven dialogue, and plays one photo shoot that scores framing and timing with 1–3 stars. It answers the roadmap question "Is the shoot fun?"

**Architecture:** Three layers (see [CLAUDE.md](../../../CLAUDE.md)): JSON content in `src/data/` validated by Zod in `src/content/`; pure, unit-tested rules in `src/systems/`; thin Phaser scenes in `src/scenes/`, `src/entities/`, `src/ui/`. One JSON-serializable `GameState` holds flags, quest progress and best shoot results.

**Tech Stack:** Phaser 4.2, TypeScript 7 (strict), Vite 8, Vitest 5, Zod 4, pngjs + tsx for placeholder generation, Tiled JSON maps.

**Spec:** [docs/Maya's Adventuretrip — Concept Design.md](../../Maya's%20Adventuretrip%20—%20Concept%20Design.md) (Roadmap step 1, Systems → Photo shoot) and [docs/Maya Sprite Brief.md](../../Maya%20Sprite%20Brief.md). Data formats: [CLAUDE.md](../../../CLAUDE.md) "Data formats". Executors read all three.

## Global Constraints

- Content (NPCs, dialogue, quests, shoots, sprite layouts, tuning numbers) lives in `src/data/*.json`; no player-facing text or tuning numbers in `.ts` files.
- `src/systems/` and `src/content/` never import `phaser`; no `Math.random()` or `Date.now()` there (seeded RNG and elapsed time are passed in).
- Resolution 640×360, `pixelArt: true`; tiles 16×16; character frames 48×64.
- Placeholder Maya uses the Sprite Brief palette: hair `#F4ECD8/#E0CFA8/#B39C70`, skin `#F3D2C1/#E0AE98/#B98270`, dress `#E2E2E6/#A9A9B3/#6E6E7A`, stockings `#4A4048/#2E2A30/#1A1A1F`, shoes/trim `#2A2A2E/#1A1A1F/#0E0E10`, lips `#D9666E`.
- Shoot: 3 shots; score 1–3 stars (0 only for a total miss); keep the best shot; retakes never lower a result.
- Consent on screen before any shoot; all characters adults; no sex acts. The prototype shoot is the cheeky tier (nude behind a load-bearing baguette), drawn with placeholder art only.
- Cast is almost exclusively women; tone is naughty and over the top (CLAUDE.md "Tone and cast").
- Keyboard only for the prototype: arrows/WASD move, Space or E interact/confirm, Esc back; shoot adds Q/E zoom and Space shutter.
- `npm run check` passes at the end of every task; commit after every task.

## Review Focus

1. **Space pressed on the last dialogue line** must close the dialogue, not reopen it on the same press. Expect: one press closes, the next press reopens. Pinned in Task 3 (`advance()` after end returns `null`) and Task 7 (manual check 3).
2. **Retake that scores worse** must not lower Samantha's stored stars or reopen a finished quest. Pinned in Task 2 (`recordShootResult keeps the best`).
3. **Viewfinder pushed against the screen edge or the subject walking out of frame**: frame stays on screen; a shot with no subject is a 0-star miss that uses a shot, with no crash. Pinned in Task 4 (`clampFrame`, `scoreShot miss`).
4. **Long frame gap** (tab in background, then back): the pose timeline jumps through several poses correctly instead of stalling or throwing. Pinned in Task 4 (`PoseTimeline handles a dt spanning many poses`).
5. **A typo in a content file** (bad node id, missing NPC) shows a readable error naming the file on screen at boot, not a black canvas. Pinned in Task 1 (error messages name file and field) and Task 6 (manual check 1).

---

### Task 0: Commit the setup (done except the commit)

Already in place: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.ts`, `src/config.ts`, `src/scenes/BootScene.ts` (shows "prototype setup OK"), `CLAUDE.md`, `AGENTS.md`, git repo.

- [ ] **Step 1:** `npm run check` → typecheck passes, "No test files found" exits 0.
- [ ] **Step 2:** `git add -A && git commit -m "chore: project setup, CLAUDE.md, prototype plan"`

---

### Task 1: Content schemas, loading, validation and the prototype content

**Files:**
- Create: `src/content/schema.ts`, `src/content/registry.ts`, `src/content/validate.ts`
- Create: `src/data/npcs/samantha.json`, `src/data/dialogue/samantha.json`, `src/data/quests/samantha_hot_buns.json`, `src/data/shoots/samantha_hot_buns.json`, `src/data/sprites/maya.json`, `src/data/sprites/npc_placeholder.json`, `src/data/assets.json`, `src/data/tuning.json`
- Test: `src/content/schema.test.ts`, `src/content/content.test.ts`

**Interfaces:**
- Produces (`schema.ts`): Zod schemas `ConditionSchema`, `EffectSchema`, `NpcSchema`, `DialogueSchema`, `QuestSchema`, `ShootSchema`, `SpriteSchema`, `AssetsSchema`, `TuningSchema`, and their `z.infer` types `Condition`, `Effect`, `Npc`, `Dialogue`, `DialogueNode`, `Quest`, `Shoot`, `Sprite`, `Assets`, `Tuning`. Shapes exactly as in CLAUDE.md "Data formats". `Direction = 'down' | 'up' | 'left' | 'right'`.
- Produces (`registry.ts`):
  - `type RawContent = { npcs: Record<string, unknown>; dialogues: …; quests: …; shoots: …; sprites: …; assets: unknown; tuning: unknown }` (keys are file paths)
  - `type ContentDb = { npcs: Map<string, Npc>; dialogues: Map<string, Dialogue>; quests: Map<string, Quest>; shoots: Map<string, Shoot>; sprites: Map<string, Sprite>; assets: Assets; tuning: Tuning }`
  - `buildContent(raw: RawContent): ContentDb` — throws `ContentError` (`errors: string[]`) listing every schema failure and every `id` ≠ file name.
  - `loadContent(): ContentDb` — `import.meta.glob('../data/<kind>/*.json', { eager: true, import: 'default' })` per kind, then `buildContent`.
  - `SPEAKERS = { maya: 'Maya', glorp: 'Mr. Glorp' }`; `speakerName(db, id): string` (NPC name or built-in).
- Produces (`validate.ts`): `findReferenceErrors(db: ContentDb): string[]`.

**Schema rules beyond shape:** dialogue node has at most one of `next`/`choices`; `durationMs` is `[min, max]` with `0 < min ≤ max`; `weight > 0`; `quality`, `idealFill` in 0–1; `thresholds.two < thresholds.three`; `shots ≥ 1`; `widths` non-empty; `shootStars.min` in 0–3; `reviews` has keys `"0"`–`"3"`; every pose has a non-empty `cue`; `tint` matches `#RRGGBB`.

**`tuning.json`** (format already in CLAUDE.md):
```json
{ "player": { "walkSpeed": 90 }, "interact": { "range": 28 }, "dialogue": { "charsPerSecond": 45 },
  "shoot": { "flashMs": 120, "reviewHoldMs": 900 } }
```

**Prototype content (exact copy):**
- `npcs/samantha.json`: `id samantha`, name `Chef Samantha`, role `target`, sprite `npc_placeholder`, tint `#E8A0BF`, dialogue `samantha`.
- `dialogue/samantha.json` entries: `questDone samantha_hot_buns` → `after`; `flag samantha_agreed` → `ready`; default → `hello`. Nodes:

| id | speaker | text | then |
| --- | --- | --- | --- |
| hello | samantha | Camera girl! My cookbook "Hot Buns" needs a cover and my photographer fainted. | next `hello2` |
| hello2 | maya | From the heat of the kitchen? | next `hello3` |
| hello3 | samantha | From the heat of ME. I posed in nothing but an apron. He went down like a soufflé. | next `pitch` |
| pitch | maya | I've shot a countess in a bathtub of beans. I don't faint. | choices: "Apron only? I'm in." → `yes` (if `notFlag samantha_agreed`); "Keep the oven mitts on." → `bye` |
| yes | samantha | Darling, the apron is negotiable. The baguette stays. It's load-bearing. | effects `setFlag samantha_agreed`, `startQuest samantha_hot_buns`; next `go` |
| go | samantha | Yes, I want this. Make me look edible! | effects `startShoot samantha_hot_buns` |
| bye | samantha | Coward. I'll be here. Marinating. | end |
| ready | samantha | I'm oiled, I'm basted, I'm ready. Shoot me before I caramelize! | effects `startShoot samantha_hot_buns` |
| after | samantha | The publisher printed a million copies. The baguette has an agent now. | next `after2` |
| after2 | maya | Want a retake? I can get your good side. All of them. | choices: "Retake." → `retake`; "Enjoy the fame." → null |
| retake | samantha | Bring the camera. I'll bring the whipped cream. | effects `startShoot samantha_hot_buns` |

- `quests/samantha_hot_buns.json`: title `Hot Buns`, giver `samantha`, one step `shoot`, hint `Samantha wants a cookbook cover. Catch her mid-smolder, baguette and all.`, `completeWhen: [shootStars samantha_hot_buns min 1]`, `onComplete: [setFlag samantha_hot_buns_shot]`.
- `shoots/samantha_hot_buns.json`: exactly the CLAUDE.md example (background `bg_pier_placeholder`, the four poses, the reviews).
- `sprites/maya.json` and `sprites/npc_placeholder.json`: 48×64 frames, sheet of 5 columns × 4 rows, rows in order down, up, left, right; column 0 = stand, 1–4 = walk. Animations `idle-<dir>` = `[row*5]` at 1 fps, `walk-<dir>` = `[row*5+1 … row*5+4]` at 8 fps. Body `{ w: 20, h: 10, offsetX: 14, offsetY: 52 }`. Textures `maya_placeholder`, `npc_placeholder`.
- `assets.json`: images `bg_pier_placeholder` → `assets/backgrounds/pier_placeholder.png`; spritesheets `maya_placeholder`, `npc_placeholder` → `assets/sprites/<key>.png`; tilesets `harbor_placeholder` → `assets/tilesets/harbor_placeholder.png`; tilemaps `old_harbor` → `assets/maps/old_harbor.json`.

- [ ] **Step 1: Write failing tests in `schema.test.ts`** (inline fixtures, call `buildContent`):
  - `accepts a minimal valid content set`
  - `rejects a dialogue node with both next and choices` → `ContentError`, `errors.join()` contains `dialogue/` file path and `nodes.`
  - `rejects an id that differs from its file name` → message contains both the file name and the id
  - `rejects thresholds.two >= thresholds.three` and `rejects durationMs with min > max`
- [ ] **Step 2:** `npx vitest run src/content` → FAIL (module not found).
- [ ] **Step 3: Implement `schema.ts` and `registry.ts`.** Error strings formatted `"<file>: <dotted.path>: <zod message>"`.
- [ ] **Step 4: Write failing tests for `findReferenceErrors`** (in `schema.test.ts`, each with one broken fixture, assert one error containing the quoted text):
  - node `next` to missing node → `dialogue samantha: node "pitch" → missing node "yse"`
  - choice `next` to missing node; NPC `dialogue` missing; NPC `sprite` missing; quest `giver` missing
  - effect `startQuest`/`startShoot` and condition `questAt`/`questDone`/`shootStars` naming missing ids; `questAt` naming a step the quest lacks
  - speaker that is neither an NPC nor `maya`/`glorp`; dialogue entry `node` missing
  - sprite `texture` not in `assets.spritesheets`; shoot `background` not in `assets.images`; shoot `npc` or `subject.sprite` missing. (Frame indices beyond the sheet are checked against the real PNG in Task 5.)
- [ ] **Step 5: Implement `validate.ts`**, run → PASS.
- [ ] **Step 6: Write the content files above and `content.test.ts`:** `real content loads` (`loadContent()` doesn't throw) and `real content has no broken references` (`findReferenceErrors(loadContent())` equals `[]`). Run `npm run check` → PASS.
- [ ] **Step 7:** `git commit -m "feat(content): schemas, validation and prototype content"`.

---

### Task 2: Game state, conditions, effects, quest tracker

**Files:**
- Create: `src/systems/state.ts`, `src/systems/conditions.ts`, `src/systems/effects.ts`, `src/systems/quests.ts`, `src/systems/rng.ts`
- Test: `src/systems/rules.test.ts`, `src/systems/rng.test.ts`

**Interfaces:**
- Consumes: `ContentDb`, `Condition`, `Effect`, `Quest` (Task 1).
- Produces:
  - `type GameState = { flags: Record<string, true>; quests: Record<string, { step: number; done: boolean }>; shoots: Record<string, { bestStars: 0|1|2|3; bestScore: number }> }`
  - `createState(): GameState`
  - `checkCondition(state, cond: Condition, db): boolean`; `checkAll(state, conds: Condition[] | undefined, db): boolean` (undefined/empty → true)
  - `type EffectRequests = { startShoot: string | null }`
  - `applyEffects(state, effects: Effect[] | undefined, db): EffectRequests` — mutates `state`, then calls `updateQuests`.
  - `updateQuests(state, db): void` — loops until no step completes (handles a step whose conditions are already true).
  - `recordShootResult(state, shootId: string, stars: 0|1|2|3, score: number, db): void` — keeps the higher result (compare `score`), then `updateQuests`.
  - `createRng(seed: number): () => number` — mulberry32, returns [0, 1).

Systems mutate the `GameState` they are given and nothing else.

- [ ] **Step 1: Write failing tests** (fixture db with quest `q` of steps `a` → `b`):
  - each condition type true and false case; `questAt` on a not-started quest → false
  - `setFlag` twice leaves one flag; `clearFlag` on unset flag is fine
  - `startQuest` sets `{ step: 0, done: false }`; second `startQuest` doesn't reset progress
  - `startShoot` returns `{ startShoot: 'id' }` and changes no state
  - `updateQuests` advances `a` → `b` when `a.completeWhen` passes and applies `a.onComplete`; finishing `b` sets `done: true`
  - `updateQuests` chains two steps completed by the same state change
  - `recordShootResult keeps the best`: record (2, 0.7) then (1, 0.4) → stored `bestStars 2, bestScore 0.7`; then (3, 0.9) → 3
  - `createRng(42)` gives the same first 5 values twice; values in [0, 1)
- [ ] **Step 2:** `npx vitest run src/systems` → FAIL.
- [ ] **Step 3: Implement the five files.**
- [ ] **Step 4:** `npm run check` → PASS.
- [ ] **Step 5:** `git commit -m "feat(systems): game state, conditions, effects, quest tracker"`

---

### Task 3: Dialogue runner

**Files:**
- Create: `src/systems/dialogue.ts`
- Test: `src/systems/dialogue.test.ts`

**Interfaces:**
- Consumes: `Dialogue`, `ContentDb`, `GameState`, `checkAll`, `applyEffects`, `speakerName`.
- Produces:
  - `type DialogueView = { speakerId: string; speaker: string; text: string; choices: { index: number; text: string }[] }` (`choices` empty when the line has none or all are hidden)
  - `class DialogueRunner { constructor(dialogue: Dialogue, state: GameState, db: ContentDb); start(): DialogueView; advance(choiceIndex?: number): DialogueView | null; readonly pendingShoot: string | null; readonly ended: boolean }`
  - `choiceIndex` is the `index` from the view (the position in the node's full `choices` array), required when the view has choices, otherwise ignored.

Behavior: `start()` picks the first entry whose `if` passes and shows its node. Showing a node applies its effects. If those effects request a shoot, `pendingShoot` is set and the next `advance()` ends the dialogue. A node with no `next` and no visible choices ends on the next `advance()`.

- [ ] **Step 1: Write failing tests** using the real `samantha` content (`loadContent()`), fresh state per test:
  - `starts at hello for a stranger` → speaker `Chef Samantha`, text starts `Camera girl!`
  - `walks hello → hello2 → hello3 → pitch with two choices`
  - `choosing "Apron only? I'm in." sets samantha_agreed, starts the quest, then ends with pendingShoot samantha_hot_buns`
  - `starts at ready once samantha_agreed is set` and `starts at after once the quest is done`
  - `hides "Apron only? I'm in." when samantha_agreed is set` (fixture: reach `pitch` with the flag set → 1 choice)
  - `choice with next null ends the dialogue` (`after2` → "Enjoy the fame." → `advance` returns `null`)
  - `advance() after the end returns null and changes nothing`
  - `advance() with a hidden or out-of-range choice index throws RangeError`
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** `npm run check` → PASS.
- [ ] **Step 5:** `git commit -m "feat(systems): dialogue runner"`

---

### Task 4: Photo shoot rules: scoring, poses, path, session

**Files:**
- Create: `src/systems/shoot/geometry.ts`, `src/systems/shoot/scoring.ts`, `src/systems/shoot/poses.ts`, `src/systems/shoot/path.ts`, `src/systems/shoot/session.ts`
- Test: `src/systems/shoot/scoring.test.ts`, `poses.test.ts`, `path.test.ts`, `session.test.ts`

**Interfaces:**
- Consumes: `Shoot` (Task 1), `createRng` (Task 2).
- Produces:
  - `geometry.ts`: `type Point = { x: number; y: number }`, `type Rect = { x: number; y: number; w: number; h: number }`, `intersectArea(a: Rect, b: Rect): number`, `clampFrame(frame: Rect, bounds: Rect): Rect`
  - `scoring.ts`:
    - `framingScore(frame: Rect, box: Rect, focus: Point, cfg: Shoot['scoring']['framing']): { score: number; inFrame: number }`
    - `timingScore(quality: number, progress: number): number`
    - `type ShotResult = { framing: number; timing: number; total: number; stars: 0|1|2|3 }`
    - `scoreShot(frame: Rect, box: Rect, focus: Point, pose: { quality: number; progress: number }, scoring: Shoot['scoring']): ShotResult` (`focus` in screen coordinates)
  - `poses.ts`: `type PoseSample = { state: string; quality: number; moves: boolean; progress: number }`; `class PoseTimeline { constructor(poses: Shoot['poses'], rng: () => number); update(dtMs: number): void; get current(): PoseSample }`
  - `path.ts`: `pathLength(path: Point[]): number`; `pathPosition(path: Point[], distance: number): Point` (closed loop, distance wraps)
  - `session.ts`: `class ShootSession { constructor(shoot: Shoot); takeShot(result: ShotResult): void; get shotsLeft(): number; get best(): ShotResult | null; get done(): boolean; get shots(): readonly ShotResult[] }` (best = highest `total`; `takeShot` when done throws)

**Scoring algorithm** (all clamped to 0–1):
```
inFrame  = intersectArea(frame, box) / (box.w * box.h)
thirds   = 1 - min(1, nearestDist(focus, 4 thirds points of frame) / (0.25 * hypot(frame.w, frame.h)))
fill     = 1 - min(1, |intersectArea / (frame.w*frame.h) - idealFill| / idealFill)
framing  = inFrame² * (cfg.thirds*thirds + cfg.fill*fill) / (cfg.thirds + cfg.fill)
timing   = quality * (0.75 + 0.25 * (1 - |2*progress - 1|))
total    = (w.framing*framing + w.timing*timing) / (w.framing + w.timing)
stars    = inFrame == 0 ? 0 : total >= three ? 3 : total >= two ? 2 : 1
```

- [ ] **Step 1: Write failing tests:**
  - `scoreShot miss`: box fully outside frame → `stars 0`, `framing 0`
  - `perfect shot`: frame `{0,0,300,200}`, focus at `(100, 66.67)`, box inside with area = 0.4 × frame area, pose `{1, 0.5}`, default scoring → `total ≈ 1`, `stars 3`
  - `half cut off`: same box shifted so `inFrame = 0.5` → `framing ≤ 0.25`
  - `timingScore`: `(1, 0.5) → 1`, `(1, 0) → 0.75`, `(1, 1) → 0.75`, `(0, 0.5) → 0`, `(0.5, 0.5) → 0.5`
  - `stars at exact thresholds`: total exactly 0.6 → 2, exactly 0.82 → 3 (stub inputs so totals land on the values, or test a small exported `starsFor(total, inFrame, thresholds)`)
  - `clampFrame` keeps a frame dragged past each edge fully inside `{0,0,640,360}`; a frame larger than bounds is centered
  - `pathPosition`: distance 0 → first point; distance = first segment length → second point; distance = `pathLength` → first point; negative distance wraps
  - `PoseTimeline` same seed → same 20 states; every duration within its `durationMs`; over 10,000 picks each state's share is within 0.03 of `weight / sum(weights)`; `progress` goes 0→1 within a pose
  - `PoseTimeline handles a dt spanning many poses`: one `update(60_000)` doesn't throw and leaves a valid `current` with `progress` in [0, 1)
  - `ShootSession`: 3 shots then `done`; `best` is the highest total, not the last; `takeShot` after done throws
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** `npm run check` → PASS.
- [ ] **Step 5:** `git commit -m "feat(shoot): scoring, pose timeline, subject path, shot session"`

---

### Task 5: Placeholder art and the Old Harbor map

**Files:**
- Create: `scripts/gen-placeholders.ts`, `scripts/gen-map.ts`, `scripts/png.ts` (tiny pixel helpers on pngjs: `fillRect`, `setPixel`, `save`)
- Generated (committed): `public/assets/sprites/maya_placeholder.png`, `public/assets/sprites/npc_placeholder.png`, `public/assets/tilesets/harbor_placeholder.png`, `public/assets/backgrounds/pier_placeholder.png`, `public/assets/maps/old_harbor.json`
- Modify: `package.json` (`"gen:placeholders": "tsx scripts/gen-placeholders.ts && tsx scripts/gen-map.ts"`)
- Test: `src/content/assets.test.ts`

**Interfaces:**
- Consumes: `loadContent` (Task 1) in the test; layout and frame order from `sprites/*.json`.
- Produces: files at the `assets.json` paths; map `old_harbor` with layers `ground`, `above`, `entities`; tileset named `harbor_placeholder` (embedded).

**Art:**
- Character sheets 240×256 (5×4 frames of 48×64). Maya in the brief palette: waist-long hair (covers the whole back when facing up), grey dress with a 1 px black trim, charcoal stockings, black block shoes; face pixels only when facing down; side views show hair trailing behind. Walk frames: legs alternate and a 1 px bob on frames 2 and 4. The NPC sheet is the same figure shape in light greys (no hair), so `setTint` colors it.
- Tileset 128×16, 8 tiles: 0 cobble, 1 grass, 2 water (`collides`), 3 pier planks, 4 wall (`collides`), 5 roof (drawn on `above`), 6 crate (`collides`), 7 stall counter (`collides`).
- Background 640×360: sky band, sea, pier planks across the lower third, a lamp post at x≈520 for scale.

**Map:** 40×23 tiles. `gen-map.ts` holds an ASCII layout (one char per tile: `.` cobble, `,` grass, `~` water, `=` pier, `#` wall, `^` roof, `x` crate, `s` stall) and writes Tiled 1.10 JSON with the tileset embedded and `collides` tile properties. Layout: building row with roofs along the top, cobbled square in the middle, a fish stall (`s`) left of center, water along the bottom 6 rows and the right edge, a pier reaching into the water. Entities: `spawn` named `player` at the square's center; `npc` with `npcId: "samantha"` next to the stall.

- [ ] **Step 1: Write failing `assets.test.ts`:**
  - every path in `assets.json` exists under `public/`
  - map has tile layers `ground` and `above` and object layer `entities`; its embedded tileset name is a key in `assets.tilesets`
  - exactly one `spawn` named `player`; every `npc` object's `npcId` is in `ContentDb.npcs`
  - no entity stands on a `collides` tile
  - each spritesheet PNG's width/height equals `frameWidth*5` × `frameHeight*4` of the sprite file that uses it (read the PNG header with pngjs), and every animation frame index is below `(width/frameWidth) * (height/frameHeight)`
- [ ] **Step 2:** run → FAIL. **Step 3:** write the scripts; `npm run gen:placeholders`. **Step 4:** run → PASS; open the PNGs and check Maya's 4 facings read clearly.
- [ ] **Step 5:** `git commit -m "feat(assets): placeholder art and Old Harbor map"`

---

### Task 6: Boot and Town: Maya walks the harbor

**Files:**
- Create: `src/game/session.ts`, `src/game/events.ts`, `src/systems/movement.ts`, `src/entities/animations.ts`, `src/entities/Player.ts`, `src/scenes/TownScene.ts`
- Modify: `src/scenes/BootScene.ts`, `src/main.ts`
- Test: `src/systems/movement.test.ts`

**Interfaces:**
- Consumes: `loadContent`, `findReferenceErrors`, `ContentDb`, `Sprite`, `Tuning`, `createState`, `Direction`.
- Produces:
  - `session.ts`: `initSession(db: ContentDb): void`; `getSession(): { db: ContentDb; state: GameState }` (throws if not initialized)
  - `events.ts`: `GameEvents = { DialogueOpen: 'dialogue:open', DialogueClosed: 'dialogue:closed', ShootFinished: 'shoot:finished' } as const` and payload types `DialogueOpen { npcId: string }`, `DialogueClosed { pendingShoot: string | null }`, `ShootFinished { shootId: string }`
  - `movement.ts`: `type MoveInput = { up: boolean; down: boolean; left: boolean; right: boolean }`; `moveVector(input: MoveInput, speed: number, prevFacing: Direction): { vx: number; vy: number; facing: Direction; moving: boolean }`
  - `animations.ts`: `registerAnimations(scene: Phaser.Scene, sprite: Sprite): void` (keys `<spriteId>:<anim>`, e.g. `maya:walk-down`)
  - `Player`: `class Player extends Phaser.Physics.Arcade.Sprite { constructor(scene, x, y, sprite: Sprite, speed: number); setFrozen(frozen: boolean): void; readonly facing: Direction }` — reads arrows + WASD in `preUpdate`.

**Behavior:** Boot loads everything in `assets.json` (spritesheet frame sizes from the sprite file naming that texture), builds content, and on `ContentError` or reference errors draws the error list (red, 10 px monospace, wrapped) and stops. Otherwise it registers animations, calls `initSession`, starts `Town` and launches `UI` (UI is added in Task 7; until then only Town). Town builds the tilemap, sets collision by the `collides` property, puts `above` at depth 10000, spawns the player at `spawn`, collides player with `ground`, camera follows with map bounds and `roundPixels`. Characters' depth = their `y`.

**Movement rule:** diagonal speed is normalized; opposite keys cancel; `facing` = the pressed axis if only one is pressed; with both axes pressed, keep `prevFacing` if it is one of the two, else the horizontal one; not moving keeps `prevFacing`.

- [ ] **Step 1: Write failing `movement.test.ts`:** right → `vx = speed, facing right`; up+left from `prevFacing up` → `|v| = speed`, `facing up`; up+left from `down` → `facing left`; left+right → `moving false`, facing unchanged; nothing → `moving false`.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement `movement.ts`, then the Phaser files. **Step 4:** `npm run check` → PASS.
- [ ] **Step 5: Manual check** with `npm run dev` (use the `run` skill for screenshots):
  1. Break `dialogue/samantha.json` (`"next": "hello9"`): the page shows the error naming the file. Revert.
  2. Maya walks in all 4 directions with the matching walk animation, idles facing the last direction, same speed diagonally.
  3. Water, walls, crates and the stall block her at the feet, not the head; roofs draw over her.
- [ ] **Step 6:** `git commit -m "feat(town): boot loader, Old Harbor map, Maya movement"`

---

### Task 7: Samantha and the dialogue box

**Files:**
- Create: `src/systems/interact.ts`, `src/entities/NpcSprite.ts`, `src/scenes/UIScene.ts`, `src/ui/DialogueBox.ts`
- Modify: `src/scenes/TownScene.ts`, `src/main.ts`
- Test: `src/systems/interact.test.ts`

**Interfaces:**
- Consumes: `DialogueRunner`, `DialogueView`, `GameEvents`, `getSession`, `registerAnimations`, `Tuning`.
- Produces:
  - `interact.ts`: `findInteractTarget(player: Point, facing: Direction, npcs: { id: string; x: number; y: number }[], range: number): string | null` — nearest NPC within `range` (feet to feet) whose direction from the player is within 90° of `facing`.
  - `NpcSprite`: `class NpcSprite extends Phaser.Physics.Arcade.Sprite { constructor(scene, x, y, npc: Npc, sprite: Sprite); readonly npcId: string; showPrompt(on: boolean): void }` (immovable body, tint, plays `idle-down`, a bobbing "!" above when `showPrompt(true)`)
  - `DialogueBox`: `open(runner: DialogueRunner): void`, closes itself and emits `DialogueClosed`.

**Behavior:** Town spawns an `NpcSprite` per `npc` object, colliding with the player. Each frame it computes `findInteractTarget` and toggles prompts. Interact (Space/E, `JustDown`) on a target freezes the player, turns Samantha to face Maya and emits `DialogueOpen`. UIScene creates a `DialogueRunner` and opens the box: a 600×88 panel at the bottom, speaker name above the text, typewriter at `tuning.dialogue.charsPerSecond`. Space/E while typing shows the full line; otherwise advances. Choices: up/down to select (marker `>`), Space/E to pick. On end the box emits `DialogueClosed`; Town unfreezes Maya and ignores interact for the rest of that frame and the next 150 ms. If `pendingShoot` is set, Town sleeps itself and UI, then launches `PhotoShoot` with `{ shootId }`.

- [ ] **Step 1: Write failing `interact.test.ts`:** NPC 20 px to the right, facing right, range 28 → `'samantha'`; facing left → `null`; 40 px away → `null`; two in range → the nearer one; facing down with NPC diagonally down-right at 45° → found.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** `npm run check` → PASS.
- [ ] **Step 5: Manual check:**
  1. "!" shows only when Maya is close and facing Samantha.
  2. Full conversation reads correctly; "Keep the oven mitts on." ends it; talking again restarts at `hello`.
  3. Holding or mashing Space on the last line closes the box once and doesn't reopen it on the same press.
  4. Maya can't walk while the box is open.
  5. "Apron only? I'm in." ends on "Make me look edible!" and switches scene (PhotoShoot can be an empty stub that returns on Esc until Task 8).
- [ ] **Step 6:** `git commit -m "feat(dialogue): Samantha NPC, interaction and dialogue box"`

---

### Task 8: The photo shoot scene

**Files:**
- Create: `src/scenes/PhotoShootScene.ts`, `src/ui/Viewfinder.ts`, `src/ui/StarRating.ts`, `src/ui/ShootResults.ts`
- Modify: `src/scenes/TownScene.ts` (wake on `ShootFinished`), `src/main.ts`

**Interfaces:**
- Consumes: `Shoot`, `PoseTimeline`, `pathPosition`, `pathLength`, `scoreShot`, `clampFrame`, `ShootSession`, `recordShootResult`, `createRng`, `getSession`, `GameEvents`, `Tuning`.
- Produces: scene key `PhotoShoot`, `init(data: { shootId: string })`; emits `ShootFinished` and stops itself.
- `Viewfinder`: `class Viewfinder { constructor(scene, cfg: Shoot['viewfinder'], bounds: Rect); update(input: MoveInput, zoomIn: boolean, zoomOut: boolean, dtMs: number): void; get frame(): Rect }` — draws corner brackets, a thirds grid and 50% black outside the frame; starts at the middle zoom step, centered; zoom keeps the center; always `clampFrame`d.
- `StarRating`: `show(stars: 0|1|2|3, x, y): void` (★ filled / ☆ empty, pops in one by one).

**Behavior:**
- Background image; subject = `subject.sprite` scaled by `subject.scale`, tinted with the NPC's tint, moving along `path` at `speed` while `pose.moves`; `box` centered on the sprite's feet-up bounds, `focus` relative to the box.
- The current pose's `cue` text from the shoot data shows above the subject's head (no cue text in code). The cue is the only way to read timing, so make it large and instant, with a small pop-in tween. Placeholder prop: a baguette-colored rectangle drawn across the subject's middle, moved by 2 px during `fidget`.
- HUD: shots left as ◉/○ top left; "Q/E zoom · Space shoot · Esc leave" bottom.
- Space: `scoreShot`, white full-screen flash for `tuning.shoot.flashMs`, 2 px camera shake, freeze subject and poses for `reviewHoldMs` while showing the stars plus two small bars labeled FRAMING and TIMING; then continue. After the last shot, show `ShootResults`.
- `ShootResults`: best shot's stars large, `reviews[stars]` attributed to Mr. Glorp, "Space: back to town". On confirm: `recordShootResult` (only if at least one shot was taken), emit `ShootFinished`.
- Esc before the last shot: if any shot taken, go to results; if none, leave with no result (Samantha's `ready` entry lets you come back).
- RNG seed: `Date.now()` is fine here (glue), passed into `createRng`.
- Dev only (`import.meta.env.DEV`): F2 toggles a live readout of framing, timing and total for the current frame, for tuning.

- [ ] **Step 1:** Implement the scene and widgets. `npm run check` → PASS.
- [ ] **Step 2: Manual check:**
  1. Viewfinder moves and zooms smoothly and never leaves the screen.
  2. Shooting empty sky gives 0 stars and uses a shot; nothing breaks.
  3. A centered, mid-pose shot at a sensible zoom gets 2–3 stars; a shot during "–_–" or "ACHOO! *flour cloud*" gets 1.
  4. After 3 shots the results show the best shot and the matching Glorp review; back in town, Maya is where she was.
  5. Talk to Samantha: she's on `after`; retake with a worse result → her stored stars stay (check with F2 readout or a dev log of `state.shoots`).
  6. Esc with no shots → back in town; talking to Samantha starts at `ready`.
- [ ] **Step 3:** `git commit -m "feat(shoot): photo shoot scene with viewfinder, cues and results"`

---

### Task 9: Playtest and tune: is the shoot fun?

**Files:**
- Modify: `src/data/shoots/samantha_hot_buns.json`, `src/data/tuning.json` (numbers only)
- Create: `docs/playtest-notes.md`

- [ ] **Step 1:** Play the full loop 5 times. Record per run: stars, how many shots felt unfair, whether the pose cue was readable in time.
- [ ] **Step 2:** Tune only data until: a careless shot (subject roughly in frame, random timing) gets 1 star; a well-framed shot at random timing gets 2; 3 stars needs framing *and* catching the pose. Typical knobs: `durationMs`, `weight`, `idealFill`, `thresholds`, `viewfinder.speed`.
- [ ] **Step 3:** `npm run check` → PASS (content test catches tuning typos).
- [ ] **Step 4:** Write `docs/playtest-notes.md`: final numbers, what felt good, what didn't, and a one-paragraph answer to "Is the shoot fun?" with the 3 changes that would most improve it (input for the systems stage).
- [ ] **Step 5:** `git commit -m "chore: prototype playtest tuning and notes"`
