# Phase B "The Loop" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the one-screen prototype into the Frank-style loop: items, gifts and hearts, a shop, a day counter with rent, Glorp's contract, the scandal board, saving, and an Old Harbor that is 3×3 screens with interiors, ending in Samantha's full truffle chain (and Grace's, once Max's sheet exists).

**Architecture:** Every new rule is a pure system in `src/systems/` (inventory, hearts, days, shop, contracts, board, save) driven by new conditions and effects, so chains stay pure JSON. Places are Tiled maps listed in `src/data/places/`, joined by `exit` objects; `TownScene` becomes generic and loads whichever place the state is in. New overlay scenes (Bag, Shop, Board) follow the Album pattern: Town pauses, UI sleeps.

**Tech Stack:** Phaser 4, TypeScript 7 strict, Vite 8, Vitest, Zod 4, Tiled JSON (generated placeholder maps).

**Spec:** [docs/superpowers/specs/2026-11-30-world-and-loop-design.md](../specs/2026-11-30-world-and-loop-design.md) (Phase B row of "Build order", "Systems the loop needs", "Architecture changes"). Project rules: [CLAUDE.md](../../../CLAUDE.md).

## Global Constraints

- Three layers: `src/systems/` never imports Phaser and never calls `Math.random()` or `Date.now()`; scenes hold no game-rule `if`s.
- Content is JSON in `src/data/`; every new kind of content gets a Zod schema in `src/content/schema.ts` first, is loaded by glob in `src/content/registry.ts`, cross-checked in `src/content/validate.ts`, and added to `validRaw` in `src/content/testFixtures.ts`.
- Ids are `snake_case`, unique per folder, equal to the file name.
- Feel and economy numbers go in `src/data/tuning.json`; player-facing text goes in `src/data/ui.json` or content files; scenes never hard-code strings.
- Key presses go through `PressLatch` (`src/ui/pressLatch.ts`), never Phaser `JustDown`.
- Files under ~200 lines; named exports; no `any`; types from `z.infer`.
- Hearts: 0–5 per NPC, 100 points per heart. Gift loved +40, liked +15, hated −20, once per in-game day per NPC; chatting +5 once per day. A finished favour gives +1 heart (through an `addHearts` effect in content).
- Rent is due weekly. No game over: money never goes below 0, the rest becomes debt.
- The hint button costs money and gives a nudge, never the full answer.
- Autosave to browser storage on every place change, after a shoot is settled and after sleeping.
- Content rules (CLAUDE.md): consent on screen before every shoot, every character clearly adult, no sex acts, original IP. The cast is almost exclusively women; the tone is naughty and over the top.
- Grace is Max's character: never invent her role, look or lines. Her task runs only from `docs/characters/grace.md`.
- Run `npm run check` (never `npx vitest`) before calling any task done.

## Review Focus

1. **A broken or old save** (hand-edited localStorage, a save from before an item was renamed): the game starts a fresh game, never crashes or soft-locks. → Task 1 tests.
2. **Gifting away a quest item:** key items can never be gifted, so a chain can't be broken by the bag. → Task 3 test.
3. **Arriving on an exit:** a spawn point inside an exit rectangle would bounce Maya back and forth forever. Map checks reject it. → Task 7 test.
4. **Buying while broke or rent day while broke:** nothing is bought, money never goes negative, debt is kept and paid later. → Tasks 4 and 5 tests.
5. **A gift on the same day twice, or giving an item you don't have:** refused, no item taken, no points. → Task 3 tests.

---

### Task 1: State, world start and saves

**Files:**
- Modify: `src/systems/state.ts`, `src/content/schema.ts`, `src/content/registry.ts`, `src/content/testFixtures.ts`, `src/game/session.ts`
- Create: `src/data/world.json`, `src/systems/save.ts`, `src/game/saveSlot.ts`
- Test: `src/systems/save.test.ts`, `src/game/saveSlot.test.ts`

**Interfaces:**
- Produces:
  - `GameState` gains `items: Record<string, number>`, `hearts: Record<string, { points: number; giftDay: number; chatDay: number }>`, `day: number` (starts at 1), `rentOwed: number`, `place: string`, `position: { x: number; y: number } | null`, `contracts: Record<string, 'claimed'>`, `nudges: Record<string, true>` (key `"<quest>:<step>"`).
  - `createState(world?: World): GameState` (place = `world.start.place`, money = `world.start.money`; without a world: place `''`, money 0).
  - `WorldSchema` / `World` = `{ start: { place: Id, spawn: string, money: int ≥ 0 } }`, loaded as `db.world` from `src/data/world.json`: `{ "start": { "place": "old_harbor", "spawn": "player", "money": 25 } }`.
  - `SAVE_VERSION = 1`; `serializeSave(state: GameState): string`; `parseSave(text: string | null, db: ContentDb): GameState | null`.
  - `loadSlot(db): GameState | null`, `writeSlot(state): void`, `clearSlot(): void`, `hasSlot(): boolean` in `src/game/saveSlot.ts` (localStorage key `maya.save`, same try/catch style as `src/game/ageFlag.ts`).
  - `initSession(db, state?: GameState)` uses the given state or `createState(db.world)`.

- [ ] **Step 1: Failing tests** in `save.test.ts`:
  - `round-trips a state` — `parseSave(serializeSave(s), db)` deep-equals `s` for a state with flags, items, hearts, day 9, rentOwed 30, place, position.
  - `rejects garbage` — `parseSave('{nope', db)`, `parseSave(null, db)`, `parseSave('{"version":99,"state":{}}', db)` and a state missing `money` all return `null`.
  - `drops ids the content no longer has` — quest, shoot and heart entries with unknown ids are removed. (Tasks 2, 6 and 7 extend this sanitizer and its test for items, contracts and the place, when that content exists.)
  - `clamps impossible numbers` — negative money and rentOwed become 0; `day < 1` becomes 1.
  - In `saveSlot.test.ts`: write then load returns the state; `clearSlot` makes `hasSlot()` false; a throwing localStorage makes load return `null` and write a no-op.
- [ ] **Step 2:** `npm test` → the new tests FAIL (missing module).
- [ ] **Step 3:** Implement. `parseSave` validates the stored `{ version, state }` with a Zod schema of `GameState` defined in `save.ts`, then sanitizes against `db` as the tests say. Update every `createState()` caller and fixture; add `world` to `RawContent`, `ContentDb`, `loadContent` and `validRaw`; add the cross-check "world.start.place is a place" in Task 7 (no places yet).
- [ ] **Step 4:** `npm run check` → PASS.
- [ ] **Step 5:** Commit `feat(save): extended GameState, world start and versioned saves`.

---

### Task 2: Items and inventory

**Files:**
- Modify: `src/content/schema.ts`, `src/content/registry.ts`, `src/content/validate.ts`, `src/content/testFixtures.ts`, `src/systems/state.ts`, `src/systems/conditions.ts`, `scripts/gen-placeholders.ts`, `src/data/assets.json`
- Create: `src/systems/inventory.ts`, `src/data/items/coffee.json` (seed item so the folder is non-empty)
- Test: `src/systems/inventory.test.ts`, `src/content/schema.test.ts`, `src/content/validate.test.ts`

**Interfaces:**
- Produces:
  - `ItemSchema` / `Item` = `{ id, name: Text, description: Text, icon: Id (image key), tint?: Hex, price?: int ≥ 0, key?: boolean }`, `db.items: Map<string, Item>` from `src/data/items/*.json`.
  - Condition `{ "type": "hasItem", "item": Id, "count"?: int ≥ 1 }` (default 1).
  - Effects `{ "type": "giveItem", "item": Id, "count"?: int ≥ 1 }`, `{ "type": "takeItem", "item": Id, "count"?: int ≥ 1 }` handled in `applyStateEffect`.
  - `itemCount(state, itemId): number`, `addItem(state, itemId, n): void`, `removeItem(state, itemId, n): number` (removes at most what exists, returns how many; deletes the key at 0), `inventoryList(state, db): { item: Item; count: number }[]` (in `db.items` order).
  - Placeholder image `icon_placeholder` (16×16, white rounded square with a dark outline, tinted per item) at `assets/icons/icon_placeholder.png`.

- [ ] **Step 1: Failing tests:** `parseSave drops unknown items` (in `save.test.ts`); `takeItem never goes below zero` (have 1, take 3 → count 0, key deleted); `hasItem respects count` (2 coffees: count 2 passes, 3 fails); `inventoryList skips zero counts and keeps content order`; schema rejects an item with `price: -1`; validation reports `missing item "trufle"` for a condition or effect naming an unknown item and `icon "x" is not in assets.images`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implement; `coffee.json`: name "Coffee", price 5, icon `icon_placeholder`, tint `#6F4E37`, a one-line joke description.
- [ ] **Step 4:** `npm run check` → PASS (asset test finds the new PNG after `npm run gen:placeholders`).
- [ ] **Step 5:** Commit `feat(items): items, inventory, hasItem/giveItem/takeItem`.

---

### Task 3: Hearts and gifts

**Files:**
- Modify: `src/content/schema.ts` (NPC `gifts`, tuning `hearts`), `src/data/tuning.json`, `src/systems/state.ts`, `src/systems/conditions.ts`, `src/systems/effects.ts`, `src/systems/quests.ts`, `src/content/validate.ts`
- Create: `src/systems/hearts.ts`
- Test: `src/systems/hearts.test.ts`

**Interfaces:**
- Consumes: Task 2 `removeItem`, `itemCount`.
- Produces:
  - `applyStateEffect(state, effect, db)` now takes `db` (quests pass it through).
  - NPC field `gifts?: { loved?: Id[]; liked?: Id[]; hated?: Id[] }` (item ids; validated).
  - Tuning `hearts: { pointsPerHeart: 100, max: 5, loved: 40, liked: 15, neutral: 5, hated: -20, chat: 5 }`.
  - Condition `{ "type": "hearts", "npc": Id, "min": int 0–5 }`. Effect `{ "type": "addHearts", "npc": Id, "amount": int }` (whole hearts, may be negative).
  - `heartsOf(state, db, npcId): number`, `addHeartPoints(state, db, npcId, points): void` (clamped 0…max × pointsPerHeart), `recordChat(state, db, npcId): boolean` (true when points were added today), `giveGift(state, db, npcId, itemId): GiftResult` with `GiftResult = { kind: 'loved' | 'liked' | 'neutral' | 'hated' | 'already' | 'key' | 'none'; points: number }`.

- [ ] **Step 1: Failing tests:** `loved gift adds 40 and takes one item`; `second gift the same day is 'already' and takes nothing`; `key items are refused as 'key'`; `gift without the item is 'none'`; `hated gift subtracts but never below 0`; `chat adds 5 once per day` (twice on day 1 → 5, then `state.day = 2` → 10); `hearts cap at 5` (addHearts 9 → `heartsOf` 5, points 500); `hearts condition` (`min 1` fails at 99 points, passes at 100).
- [ ] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** `npm run check` PASS.
- [ ] **Step 5:** Commit `feat(hearts): hearts, gifts and daily chat`.

---

### Task 4: Days and rent

**Files:**
- Modify: `src/content/schema.ts` (tuning `economy`), `src/data/tuning.json`, `src/systems/conditions.ts`, `src/systems/effects.ts`, `src/systems/state.ts`
- Create: `src/systems/days.ts`
- Test: `src/systems/days.test.ts`

**Interfaces:**
- Produces:
  - Tuning `economy: { rentAmount: 150, rentEveryDays: 7, hintPrice: 10 }`.
  - `weekday(day: number): number` (0 = Monday, day 1 is a Monday).
  - `sleep(state, db): { day: number; rentCharged: number; paid: number; owed: number }`: day += 1; if `(day - 1) % rentEveryDays === 0` add `rentAmount` to `rentOwed`; then pay `min(money, rentOwed)`; then `updateQuests`.
  - `payRent(state): number` (pays `min(money, rentOwed)`, returns it). Effect `{ "type": "payRent" }`. Condition `{ "type": "rentOwed" }` (passes when `rentOwed > 0`).

- [ ] **Step 1: Failing tests:** `day 7 → 8 charges rent once` (money 200 → 50, owed 0); `broke on rent day keeps debt` (money 40 → 0, owed 110); `debt is paid on a later sleep` (then money 120 → 10, owed 0); `no charge on other days`; `weekday(1) is 0 and weekday(8) is 0`; `payRent effect pays what it can`.
- [ ] **Step 2–4:** FAIL → implement → `npm run check` PASS.
- [ ] **Step 5:** Commit `feat(days): day counter, sleep and weekly rent`.

---

### Task 5: Shops

**Files:**
- Modify: `src/content/schema.ts`, `src/content/registry.ts`, `src/content/validate.ts`, `src/content/testFixtures.ts`, `src/systems/effects.ts`, `src/systems/dialogue.ts`, `src/game/events.ts`
- Create: `src/systems/shop.ts`, `src/data/shops/kiosk.json` (stock: coffee)
- Test: `src/systems/shop.test.ts`, `src/systems/dialogue.test.ts`

**Interfaces:**
- Consumes: Task 2 items.
- Produces:
  - `ShopSchema` / `Shop` = `{ id, name: Text, stock: { item: Id; price?: int ≥ 0; if?: Conditions }[] (min 1) }`, `db.shops`.
  - Effect `{ "type": "openShop", "shop": Id }`: a request like `startShoot`. `EffectRequests` = `{ startShoot: string | null; openShop: string | null }`; `DialogueRunner.pendingShop`; the dialogue ends on the next advance; `DialogueClosed` payload becomes `{ pendingShoot: string | null; pendingShop: string | null }`.
  - `shopStock(db, state, shopId): { item: Item; price: number }[]` (entries whose `if` passes; price = entry price, else item price).
  - `buy(state, db, shopId, itemId): { ok: true; price: number } | { ok: false; reason: 'money' | 'notStocked' }`.
- Validation: every stock item exists and has a price (entry or item), `openShop` names a shop.

- [ ] **Step 1: Failing tests:** `buy takes money and gives the item`; `buy without enough money changes nothing` (reason `'money'`); `hidden stock can't be bought` (reason `'notStocked'`); `entry price overrides item price`; dialogue test: a node with `openShop` sets `pendingShop` and the next advance ends.
- [ ] **Step 2–4:** FAIL → implement → `npm run check` PASS.
- [ ] **Step 5:** Commit `feat(shop): shops and the openShop effect`.

---

### Task 6: Contracts, Glorp as an NPC, and the scandal board

**Files:**
- Modify: `src/content/schema.ts` (contracts, quest step `nudge`), `src/content/registry.ts`, `src/content/validate.ts`, `src/content/testFixtures.ts`, `src/systems/effects.ts`, `src/systems/conditions.ts`, `src/data/speakers.json`, `src/data/assets.json` if needed
- Create: `src/systems/contracts.ts`, `src/systems/board.ts`, `src/data/contracts/old_harbor.json`, `src/data/npcs/glorp.json`, `src/data/dialogue/glorp.json` (two placeholder lines; Task 12 writes the real ones)
- Test: `src/systems/contracts.test.ts`, `src/systems/board.test.ts`, `src/content/validate.test.ts`

**Interfaces:**
- Produces:
  - `ContractSchema` / `Contract` = `{ id, place: Id, title: Text, targets: Id[] (min 1, NPC ids), bonus: int ≥ 0, reward?: Effects }`, `db.contracts`.
  - `contractProgress(db, state, id): { shot: number; total: number; complete: boolean; claimed: boolean }`: a target counts as shot when any shoot whose `npc` is that target has `bestStars ≥ 1`.
  - `claimContract(state, db, id): { paid: number } | null` (null when incomplete or already claimed; otherwise adds `bonus`, applies `reward`, sets `state.contracts[id] = 'claimed'`).
  - Condition `{ "type": "contractComplete", "contract": Id }` (complete and not claimed), `{ "type": "contractClaimed", "contract": Id }`; effect `{ "type": "claimContract", "contract": Id }`.
  - Quest step optional `nudge: Text`.
  - `BoardCard = { kind: 'quest'; questId: string; title: string; giver: string; hint: string; nudge: string | null; nudgeAvailable: boolean } | { kind: 'contract'; contractId: string; title: string; shot: number; total: number; complete: boolean }`; `boardCards(db, state): BoardCard[]` (unclaimed contracts first, then active quests in start order); `buyNudge(state, db, questId): 'ok' | 'money' | 'none'` (costs `economy.hintPrice`; `'none'` when the step has no nudge or it's already bought).
  - Glorp becomes NPC `glorp` (role `townsfolk`, sprite `npc_placeholder`, tint `#8FBF6A`, portrait `portrait_glorp`, blip 110, dialogue `glorp`) and leaves `speakers.json`; the built-in speaker check becomes "`maya` in speakers; `glorp` in speakers or NPCs".
  - `old_harbor` contract: place `old_harbor`, title "Old Harbor", targets `["samantha"]`, bonus 150, reward `giveItem neon_wristband` + `setFlag neon_mile_unlocked` (the item file comes in Task 12; add a minimal `items/neon_wristband.json` here with `key: true` so validation passes).

- [ ] **Step 1: Failing tests:** `parseSave drops unknown contracts` (in `save.test.ts`); `contract completes when every target has a 1★ shoot`; `claim pays the bonus once` (second claim → null, money unchanged); `claim applies reward effects`; `board lists the unclaimed contract then active quests`; `board hides done quests`; `buyNudge charges once and reveals the nudge` (money 25 → 15; second call `'none'`); `buyNudge when broke returns 'money'`; validation reports a contract target that is not an NPC.
- [ ] **Step 2–4:** FAIL → implement → `npm run check` PASS (Phase A tests that used the `glorp` speaker must still pass).
- [ ] **Step 5:** Commit `feat(contracts): Glorp's contracts, scandal board cards and nudges`.

---

### Task 7: Places, exits and map checks

**Files:**
- Modify: `src/content/schema.ts`, `src/content/registry.ts`, `src/content/mapCheck.ts`, `src/content/validate.ts`, `src/content/testFixtures.ts`, `src/scenes/BootScene.ts` (run the world check after the per-map checks)
- Create: `src/data/places/old_harbor.json` (`{ "id": "old_harbor", "name": "Old Harbor", "map": "old_harbor", "kind": "outdoor" }`)
- Test: `src/content/mapCheck.test.ts`, `src/content/validate.test.ts`

**Interfaces:**
- Produces:
  - `PlaceSchema` / `Place` = `{ id, name: Text, map: Id (tilemap key), kind: 'outdoor' | 'interior' }`, `db.places`.
  - Map object types in layer `entities`: `spawn` (point, unique `name` per map), `npc` (point, `npcId`, unchanged), `exit` (rectangle with width and height > 0; string properties `to` = place id and `spawn` = spawn name in that place's map), `action` (point; string property `action` = `sleep` | `board`).
  - `findMapErrors(key, data, db)`: needs at least one spawn with unique names (no longer requires `player`); exits need a known `to` and a `spawn`; actions need a known action; no spawn may lie inside an exit rectangle of the same map.
  - `findWorldErrors(maps: Record<string, unknown>, db): string[]`: every place's `map` is in `assets.tilemaps`; every exit's `spawn` exists in the target place's map; `world.start.place` is a place whose map has `world.start.spawn`.
  - `mapObjects(data): { spawns: Map<string, {x, y}>; exits: { x; y; width; height; to; spawn }[]; actions: { x; y; action }[]; npcs: { x; y; npcId }[] }`, a pure parser shared by the checks and by Town.

- [ ] **Step 1: Failing tests:** `parseSave resets an unknown place to world.start.place with position null` (in `save.test.ts`); `rejects a spawn inside an exit`; `rejects an exit to an unknown place`; `rejects an exit whose target spawn is missing` (world check across two fixture maps); `rejects duplicate spawn names`; `rejects an unknown action`; `accepts a two-place fixture world`; `world.start must point at an existing spawn`.
- [ ] **Step 2–4:** FAIL → implement → `npm run check` PASS.
- [ ] **Step 5:** Commit `feat(places): places, exits, actions and world map checks`.

---

### Task 8: The placeholder Old Harbor and its interiors

**Files:**
- Modify: `scripts/gen-placeholders.ts` (bigger `harbor_placeholder` tileset), `scripts/gen-map.ts` (several maps), `src/data/assets.json`, `src/content/assets.test.ts`
- Create: `src/data/places/maya_flat.json`, `bistro.json`, `peachy_post.json` (kind `interior`); generated `public/assets/maps/{old_harbor,maya_flat,bistro,peachy_post}.json`
- Test: `src/content/assets.test.ts`

**Interfaces:**
- Consumes: Task 7 object types and checks.
- Produces: four maps that pass `findMapErrors` and `findWorldErrors`.

**Layout (the lead's call; the implementer arranges the details):**
- `harbor_placeholder` keeps tile indices 0–7 as they are and appends bright, clearly distinct blocks: sand, cobblestone, pastel walls (pink, yellow, mint, sky), terracotta roof, door, wood floor, interior wall, counter, bed, rug, corkboard, lamp post, flowerbed. Walls, roofs, counter, bed, corkboard, lamp posts and water collide.
- **Old Harbor**, 120×68 tiles (3×3 screens): the town square with a fountain in the middle; Maya's building (door → `maya_flat`) and the landlady's spot top-left; The Peachy Post (door → `peachy_post`) and the kiosk on the square; the rival chef's stall and the fish market on the right; the waterfront along the bottom with Samantha's pink bistro (door → `bistro`), the pier and a lighthouse on a spit at the bottom right (no interior yet); the postwoman near the square. Spawns: `player` (start, outside Maya's building) and one outside every door. NPC points: `rival_chef`, `postwoman`, `kiosk`, `landlady` (their NPC files come in Task 12; add minimal placeholder NPC and dialogue files now so validation passes). Samantha moves inside the bistro.
- **maya_flat** (about 20×12): bed (`action: sleep`), corkboard (`action: board`), door exit back to Old Harbor.
- **bistro** (about 20×12): Samantha behind the counter, door exit.
- **peachy_post** (about 20×12): Glorp at a desk, door exit.
- Exits are door-sized rectangles; each target spawn stands one tile outside the matching door.

- [ ] **Step 1: Failing test** in `assets.test.ts`: `every place map passes the map and world checks` (loads every map file through `findMapErrors` and `findWorldErrors`), and `no entity stands on a colliding tile` runs for every map.
- [ ] **Step 2:** FAIL (maps missing). **Step 3:** generate the maps with `npm run gen:placeholders`. **Step 4:** `npm run check` PASS.
- [ ] **Step 5:** Commit `feat(map): 3×3-screen Old Harbor with flat, bistro and Peachy Post interiors`.

---

### Task 9: Town loads any place; exits, actions, saving and Continue

**Files:**
- Modify: `src/scenes/TownScene.ts` (split helpers into `src/scenes/town/` if it passes ~200 lines), `src/scenes/TitleScene.ts`, `src/scenes/CutsceneScene.ts`, `src/scenes/PhotoShootScene.ts` (autosave after settle), `src/scenes/UIScene.ts`, `src/game/events.ts`, `src/data/ui.json`, `src/content/schema.ts` (ui + tuning keys), `src/data/tuning.json`, `src/systems/interact.ts`
- Test: `src/systems/interact.test.ts`; the rest is checked by running the game

**Interfaces:**
- Consumes: Tasks 1, 3, 4, 7 (`mapObjects`, `sleep`, `recordChat`, `writeSlot`, `loadSlot`).
- Produces:
  - `scene.start('Town', { place: string; spawn?: string })`. Without `spawn`, Town uses `state.position` when it is set, else `world.start.spawn`.
  - Walking into an exit: fade out (`tuning.place.fadeMs`, 250), set `state.place`, `state.position = null`, `writeSlot`, restart Town at the target spawn. Interiors smaller than the screen are centred.
  - `action` objects are interactable like NPCs (same prompt): `sleep` calls `sleep()`, then shows a toast built from `ui.town.slept` (`{day}`, `{weekday}`) plus `ui.town.rentPaid` / `ui.town.rentOwed` (`{amount}`) when rent moved, then autosaves; `board` opens the Board scene (Task 11).
  - Talking to an NPC calls `recordChat`.
  - `GameEvents.Toast` (`{ text: string }`); `ToastScene` shows it like the sound toast.
  - UI HUD: under the money, `ui.town.day` (`{day}`, `{weekday}`) with `ui.town.weekdays` (7 names).
  - Title: when `hasSlot()`, the menu shows `ui.title.continue` and `ui.title.newGame`; Continue → `loadSlot` (a `null` result shows `ui.title.saveBroken` as a toast and starts a new game); New game → `clearSlot`, then the intro.
  - `findInteractTarget` accepts NPCs and actions in one list (`{ id: string; x; y }`), unchanged rules.
- [ ] **Step 1: Failing test:** `interact picks the nearest of NPCs and actions in front of Maya`.
- [ ] **Step 2–4:** FAIL → implement → `npm run check` PASS.
- [ ] **Step 5: Manual check** (`npm run dev`): walk through every door and back; sleep twice; reload the page, Continue lands in the same place; corrupt `maya.save` by hand → toast plus a fresh game; mash E at a door; Tab and C still work in interiors.
- [ ] **Step 6:** Commit `feat(town): places, doors, sleeping, autosave and Continue`.

---

### Task 10: The bag and gifting

**Files:**
- Create: `src/scenes/BagScene.ts`
- Modify: `src/scenes/TownScene.ts` (I opens the bag while walking freely; passes the interact target), `src/main.ts`, `src/ui/DialogueBox.ts` (hearts after an NPC's name), `src/data/ui.json`, `src/content/schema.ts`
- Test: run the game (rules are in Task 3)

**Interfaces:**
- Consumes: Task 2 `inventoryList`, Task 3 `giveGift`, `heartsOf`.
- Produces: `scene.launch('Bag', { giftTo: string | null })`; `GameEvents.BagClosed` wakes Town like `AlbumClosed`.

**Behaviour:** I in town (not while talking) opens the bag: a grid of item icons with counts, the selected item's name and description, `ui.bag.empty` when empty. When Maya faced an NPC as she opened it, Space gives the selected item as a gift (`giveGift`) and shows a toast from `ui.gift.<kind>` (`{name}`, `{item}`); `key` and `already` show their own line and keep the bag open. Esc or I closes. The dialogue box shows `♥` × hearts and `♡` for the rest after an NPC speaker's name (not for Maya or speakers).

- [ ] **Step 1:** Implement. **Step 2: Manual check:** empty bag; gift to the rival chef with a loved, a liked and a hated item; a second gift the same day; try to gift the truffle (key) → refused; hearts appear in the dialogue name plate.
- [ ] **Step 3:** `npm run check` PASS. Commit `feat(bag): bag screen, gifts and hearts in the name plate`.

---

### Task 11: The shop and the scandal board screens

**Files:**
- Create: `src/scenes/ShopScene.ts`, `src/scenes/BoardScene.ts`
- Modify: `src/scenes/TownScene.ts` (open the shop on `pendingShop`; J opens the board anywhere in town, the corkboard action opens it too), `src/main.ts`, `src/data/ui.json`, `src/content/schema.ts`
- Test: run the game (rules in Tasks 5 and 6)

**Interfaces:**
- Consumes: `shopStock`, `buy`, `boardCards`, `buyNudge`.
- Produces: `scene.launch('Shop', { shopId })`, `scene.launch('Board')`; `GameEvents.ShopClosed`, `GameEvents.BoardClosed`.

**Behaviour:**
- **Shop:** title is the shop name; a list of stock with icon, name, price and how many Maya has; up and down to pick, Space buys (`cash` sound, the money HUD counts down) or plays `deny` with `ui.shop.broke`; Esc leaves.
- **Board:** a corkboard of cards: the contract card (`ui.board.contract`, `{shot}`/`{total}`), then one card per active quest with the giver's name, the step hint, and the nudge if bought. H on a selected quest card buys its nudge (`ui.board.buyNudge` shows the price; `deny` when broke). Esc or J closes. Red string between cards is decoration only.

- [ ] **Step 1:** Implement. **Step 2: Manual check:** buy coffee with $25 (→ $20); buy until broke; the board after starting Samantha's quest; buy a nudge; reopen the board after sleeping.
- [ ] **Step 3:** `npm run check` PASS. Commit `feat(ui): shop and scandal board screens`.

---

### Task 12: Content — Samantha's truffle chain and the Old Harbor townsfolk (writer)

**Files (writer agent):** `src/data/items/*.json`, `src/data/npcs/{rival_chef,postwoman,kiosk,landlady}.json`, `src/data/dialogue/{samantha,rival_chef,postwoman,kiosk,landlady,glorp}.json`, `src/data/shops/kiosk.json`, `src/data/quests/samantha_hot_buns.json`, `src/data/contracts/old_harbor.json`, text fields in `src/data/ui.json`.

**The chain (structure is fixed; names, personalities and every line are the writer's, all women, naughty and over the top, consent on screen):**
1. Samantha (in the bistro) wants the rival chef's secret truffle in her cover shot. Talking starts `samantha_hot_buns`.
2. The rival chef won't sell it, but trades it for a love letter that went astray (`hasItem love_letter` choice → `takeItem love_letter`, `giveItem truffle`).
3. The postwoman has the letter and gives it up for a coffee (`hasItem coffee` → `takeItem coffee`, `giveItem love_letter`).
4. The kiosk sells coffee (`openShop kiosk`), plus gifts: chocolates ($12), roses ($15), cheap wine ($8).
5. Back at Samantha: a "Give her the truffle" choice (`hasItem truffle`) → `takeItem truffle`, `setFlag samantha_got_truffle`, `addHearts samantha 1`. She agrees on screen; the shoot needs `hearts samantha ≥ 1`.
- Quest `samantha_hot_buns` steps: `truffle` (`completeWhen` flag `samantha_got_truffle`; hint plus nudge) → `shoot` (`shootStars ≥ 1`; hint plus nudge). Hints are nudges, never the answer.
- Items: `coffee`, `love_letter` (key), `truffle` (key), `chocolates`, `roses`, `cheap_wine`, `neon_wristband` (key, the contract reward). Each has a funny description.
- Every NPC gets `gifts` (loved, liked, hated from the gift items), a portrait-less placeholder sprite with its own tint, and a blip.
- **Landlady:** nags when `rentOwed`, offers a "Pay what I've got" choice (`payRent`), and has a funny threat line. She is never a photo target in this phase.
- **Glorp** (Peachy Post office): explains contracts; shows progress; on `contractComplete old_harbor` hands over the bonus (`claimContract`) and the Neon Mile wristband with a teaser for Phase C; after `contractClaimed` a short "more humans needed" line.
- The Phase A Samantha lines that still fit (the baguette, "Make me look edible!", retakes) stay.

- [ ] **Step 1:** Write the content. **Step 2:** `npm run check` PASS. **Step 3: Manual playthrough** of the whole chain from a new game: kiosk → postwoman → rival chef → Samantha → shoot → Glorp's bonus. Every step has a board hint.
- [ ] **Step 4:** Commit `content: Samantha's truffle chain and the Old Harbor townsfolk`.

---

### Task 13: Grace, the second Old Harbor target (waits for Max's sheet)

**Precondition:** `docs/characters/grace.md` exists. If it doesn't when this task comes up, skip it, note "waiting on Max's Grace sheet" in the ledger and the final report, and continue with Task 14.

**Files:** `src/data/npcs/grace.json` (album `order` 2; Ilse and Dana move to 3 and 4), `src/data/dialogue/grace.json`, `src/data/quests/grace_*.json`, `src/data/shoots/grace_*.json`, `src/data/contracts/old_harbor.json` (add `grace` to `targets`), new items and townsfolk her chain needs, her map point in `scripts/gen-map.ts`, sprite: Codex's Grace sheet from `codex-art` if merged, else `npc_placeholder` with a tint.

- [ ] **Step 1:** Build her favour chain, shoot (cheeky tier unless the sheet says otherwise; prop, poses, dream shot, Glorp's four reviews), album teaser and gifts **exactly from the sheet**; anything the sheet leaves open goes to Max as a question, not invented. **Step 2:** `npm run check` PASS, manual playthrough. **Step 3:** Commit `content: Grace`.

---

### Task 14: Playtest pass and docs (lead)

- [ ] Full new-game run with the Playwright driver and by hand: title → New game → intro → flat → town → the whole chain → shoot → reveal → Glorp's bonus → sleep through rent day broke and paid → reload → Continue.
- [ ] Update CLAUDE.md "Data formats" (items, shops, contracts, places, world, map objects, new conditions and effects, hearts, economy and place tuning, saves) and the scene list; update `docs/playtest-notes.md` with a Phase B section; final whole-branch review; hand to Max.

---

## Rulings in this plan (lead)

- **No clock yet.** Time of day and routines are Phase C; Phase B only has days that change when Maya sleeps. The spec's "postwoman only in the morning" condition is dropped from the chain until then.
- **Per-place asset loading is deferred** to Phase C: four small maps load fine in Boot, and the place schema doesn't block adding it.
- **Save export and import are deferred:** friends play locally, and autosave plus Continue covers that.
- **Selling is deferred** ("buy, and later sell" in the spec).
- **Glorp becomes an NPC** so he can stand in his office; speaker lookups already prefer NPCs.
- **Neutral gifts give +5** (the spec names only loved, liked and hated).
- **Starting money is $25** so the first coffee is affordable before any shoot pays.
