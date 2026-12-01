# Maya's Adventuretrip

Adults-only comedy adventure for the browser: a broke paparazzi talks, tricks and bribes her way through Port Peachy, a top-down pixel-art city, to collect willing portraits for an alien client. The world (districts, day trips, the full item/hearts/travel loop, build order) is in [docs/superpowers/specs/2026-11-30-world-and-loop-design.md](docs/superpowers/specs/2026-11-30-world-and-loop-design.md); the original concept lives in [docs/Maya's Adventuretrip — Concept Design.md](docs/Maya's%20Adventuretrip%20—%20Concept%20Design.md); Maya's sprite spec is in [docs/Maya Sprite Brief.md](docs/Maya%20Sprite%20Brief.md). Read the world design and the concept doc before adding content; where they differ, the world design wins.

**Current stage:** full prototype. Phase A "The Hook" (title and age gate, Glorp intro, developing-photo reveal, sound, pose wind-ups, album) is done and merged into `prototype`, the working branch; Phase B "The Loop" (items, gifts and hearts, the kiosk shop, days and rent, Glorp's contract, the scandal board, saving, a 3×3-screen Old Harbor with interiors, Samantha's truffle chain) is done and merged into `prototype`: [docs/superpowers/plans/2026-11-30-phase-b-the-loop.md](docs/superpowers/plans/2026-11-30-phase-b-the-loop.md). Next steps (Codex comparison with Frank's Adventure, a "readable game" pass with town map, mission list, bag and item pop-ups, the visual update, then Phase C): [docs/superpowers/plans/2026-12-01-next-steps.md](docs/superpowers/plans/2026-12-01-next-steps.md). Phase A plan: [docs/superpowers/plans/2026-11-30-full-prototype.md](docs/superpowers/plans/2026-11-30-full-prototype.md). The first prototype is done: [docs/superpowers/plans/2026-11-30-prototype.md](docs/superpowers/plans/2026-11-30-prototype.md), [docs/playtest-notes.md](docs/playtest-notes.md).

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server at http://localhost:5173 with hot reload |
| `npm run check` | Typecheck and all tests. **Run this before calling any task done.** |
| `npm test` | Vitest once (`npm run test:watch` to watch). Always go through npm: `scripts/vitest.mjs` fixes a Windows bug where a lowercase drive letter (`c:`) breaks every test file. |
| `npm run build` | Typecheck, then a static build in `dist/` (zip it for itch.io) |
| `npm run gen:placeholders` | Regenerate placeholder PNGs and every placeholder map (`scripts/gen-map.ts` with `scripts/map-kit.ts`; overwrites `public/assets/maps/*.json`) |

**Dev helpers (dev server only):** in the photo shoot, F2 shows live framing/timing/total scores for tuning. In the browser console, `__game` is the Phaser game and `__session()` returns the content and GameState.

## Stack

Phaser 4 · TypeScript 7 (strict, `noUncheckedIndexedAccess`) · Vite 8 · Vitest · Zod 4 for content validation · Tiled for maps. Internal resolution 640×360, `pixelArt: true`, scaled to fit. Tiles are 16×16; characters are 48×64 frames.

## Architecture

Three layers. Dependencies only point downward.

```
scenes/ entities/ ui/   Phaser glue: rendering, input, animation, tweens. Thin.
        │
systems/                Pure TypeScript game rules. Never imports Phaser.
        │
content/  ←  data/      Zod schemas, loading, cross-checks  ←  JSON content files
```

1. **Content is data.** NPCs, dialogue, quests, photo shoots, sprite layouts and the asset list are JSON in `src/data/`. Adding an NPC, a line or a quest step means editing JSON, never TypeScript. If a new kind of content needs a new field, add it to the schema first, then use it: shared primitives and the condition/effect unions live in `src/content/rulesSchema.ts`, Phase B content kinds (items, shops, contracts, places, world) in `src/content/worldSchema.ts` (which never imports `schema.ts`), everything else in `src/content/schema.ts`, which re-exports both.
2. **Rules are pure.** Everything that decides an outcome (conditions, effects, dialogue flow, quest progress, shoot scoring, pose timelines) lives in `src/systems/`, takes plain data in and returns plain data out, and is unit tested. Randomness goes through a seeded RNG passed in as an argument, so tests are deterministic.
3. **Scenes are glue.** A scene reads input, asks a system what happens, and draws the result. If you are writing an `if` about game rules inside a scene, it belongs in a system.
4. **One state object.** `GameState` (`src/systems/state.ts`) holds everything that would go in a save file: flags, quest progress, best shoot results, money, items, hearts, day, rent debt, place and position, claimed contracts, bought nudges. It is plain JSON-serializable data. Scenes get it from `src/game/session.ts`; systems get it as an argument. Saves are `{ version, state }` in localStorage `maya.save` (`src/systems/save.ts` validates and cleans a loaded save against the content; `src/game/saveSlot.ts` does the storage). Town autosaves (with Maya's current spot) on arriving in a place, after sleeping, after a shoot is settled, when a dialogue closes and when an overlay closes. The title offers Continue only when the save loads. Renaming or removing a content id that saves can hold (items, quests and their steps, places, contracts) requires bumping `SAVE_VERSION`.

**Scenes:** `Boot` (load assets in `src/data/assets.json`, validate content and the map, show errors on screen) → `Title` (title screen; the 18+ gate is remembered in localStorage `maya.adult` via `src/game/ageFlag.ts`) → `Cutscene` (`intro`, until the `intro_done` flag is set) (Title offers Continue / New game when a save exists) → `Town` with `UI` on top (dialogue box with hearts after an NPC's name, money HUD, day line, album hint). `Town` loads any place: `scene.start('Town', { place, spawn? })`; walking into an `exit` fades and restarts it in the target place. From Town: `PhotoShoot` (Town and UI sleep; it ends in the developing-polaroid reveal), and the overlays `Album` (Tab), `Bag` (I; gifts go to the NPC Maya faces), `Shop` (opened by an `openShop` dialogue effect) and `Board` (J, or the corkboard in Maya's flat); for overlays Town pauses and UI sleeps. Later: Platformer, Minigame. Scenes talk through `game.events` with the event names typed in `src/game/events.ts` (`DialogueOpen`, `DialogueClosed` with `pendingShoot`/`pendingShop`, `ShootFinished`, `AlbumClosed`, `BagClosed`, `ShopClosed`, `BoardClosed`, `SoundToggled`, `Toast`). `Toast` is an always-on overlay launched by Boot (sound on/off and any `Toast` event). Boot also requires the content ids scenes hard-code (cutscene `intro`, image `bg_pier_placeholder`).

## Folder structure

```
index.html              Page shell; mounts the canvas in #game
vite.config.ts          Vite and Vitest config (base './' for itch.io)
public/assets/          Files Phaser loads at runtime, served as-is
  sprites/              Character sheets (PNG); layouts described in src/data/sprites/
  tilesets/             Tileset PNGs, our own art by Codex, one per place (never mix pixel sizes)
  maps/                 Tiled maps, JSON export, tilesets embedded
  backgrounds/          Photo shoot sets and cutscene rooms
  portraits/            64×64 dialogue portraits (Codex)
  reveals/              240×180 polaroid photo contents per star tier (Codex)
scripts/                Node scripts run with tsx (placeholder art, map generation)
src/
  main.ts               Phaser game config and scene list
  config.ts             Engine constants only (resolution, tile size)
  data/                 CONTENT. JSON only. See "Data formats".
    assets.json         Every image and map Boot loads, by key
    tuning.json         Global feel numbers (walk speed, text speed, flash length)
    ui.json             Every fixed UI string (title, age gate, shoot, town, album, bag, gift, shop, board, errors)
    world.json          Where a new game starts (place, spawn) and the starting money
    speakers.json       Built-in speakers that are not NPCs (maya): name, portrait, blip
    sfx.json            Synthesized sound effects (wave, pitch sweep, length, volume)
    npcs/<id>.json
    dialogue/<id>.json
    quests/<id>.json
    shoots/<id>.json
    cutscenes/<id>.json
    sprites/<id>.json
    items/<id>.json
    shops/<id>.json
    contracts/<id>.json
    places/<id>.json
  content/              schema.ts + rulesSchema.ts + worldSchema.ts (Zod), registry.ts (load + look up by id), validate.ts / validateRules.ts / validateWorld.ts (cross-references), mapObjects.ts (Tiled object parser), mapCheck.ts (per map), mapWorld.ts (exits across maps)
  systems/              Pure rules + their *.test.ts files next to them (shoot/: scoring, poses + wind-ups, settle; album; dialogue, quests, effects, conditions; inventory, hearts, days, rent, shop, contracts, board, places, save, storeFeedback; chain.test.ts plays Samantha's whole chain on the real content)
  game/                 session.ts (the live GameState), events.ts (typed event names), ageFlag.ts (18+ flag), saveSlot.ts (localStorage save)
  scenes/               One file per Phaser scene; town/ holds Town's helpers (opening overlays, place map setup, text, action spots)
  entities/             Player, Npc: sprite + physics body + animation
  audio/                Sfx: Web Audio synthesis from sfx.json (browser glue, no game rules)
  ui/                   DialogueBox (portraits, blips), Viewfinder, StarRating, Polaroid, PhotoReveal, PressLatch (key presses: always use it, never Phaser JustDown)
docs/                   Design docs, reference art, plans
```

Tests sit next to the code they test as `*.test.ts`. Content files are found with `import.meta.glob`, so a new file in `src/data/npcs/` is picked up without touching code.

## Data formats

All ids are `snake_case`, unique within their folder, and equal to the file name. The content test (`src/content/content.test.ts`) checks every file against the schema and checks every cross-reference (a dialogue node pointing at a missing node, a quest naming a missing NPC, an asset key nobody loads). A content edit is not done until `npm run check` passes.

### Conditions and effects

Dialogue and quests share one vocabulary. A list of conditions passes when **all** of them pass.

| Condition | Passes when |
| --- | --- |
| `{ "type": "flag", "flag": "x" }` | flag `x` is set |
| `{ "type": "notFlag", "flag": "x" }` | flag `x` is not set |
| `{ "type": "questActive", "quest": "q" }` | quest `q` started and not done |
| `{ "type": "questAt", "quest": "q", "step": "s" }` | quest `q` is on step `s` |
| `{ "type": "questDone", "quest": "q" }` | quest `q` is finished |
| `{ "type": "shootStars", "shoot": "s", "min": 2 }` | best result for shoot `s` has at least `min` stars |
| `{ "type": "hasItem", "item": "coffee", "count": 1 }` | Maya carries at least `count` (default 1) |
| `{ "type": "hearts", "npc": "samantha", "min": 1 }` | Maya has at least `min` hearts (0–5) with that NPC |
| `{ "type": "rentOwed" }` | Maya owes rent |
| `{ "type": "money", "min": 10 }` | Maya has at least `min` dollars |
| `{ "type": "contractComplete", "contract": "c" }` | every target of contract `c` has a 1★+ photo and it is not claimed yet |
| `{ "type": "contractClaimed", "contract": "c" }` | contract `c` was claimed |

| Effect | Does |
| --- | --- |
| `{ "type": "setFlag", "flag": "x" }` / `{ "type": "clearFlag", "flag": "x" }` | sets / clears a flag |
| `{ "type": "startQuest", "quest": "q" }` | starts quest `q` at its first step (no-op if started) |
| `{ "type": "startShoot", "shoot": "s" }` | ends the dialogue and opens the photo shoot |
| `{ "type": "addMoney", "amount": 40 }` | adds money (negative allowed; money never drops below 0) |
| `{ "type": "giveItem", "item": "truffle", "count": 1 }` / `{ "type": "takeItem", ... }` | adds / removes items (`count` default 1; never below 0) |
| `{ "type": "addHearts", "npc": "samantha", "amount": 1 }` | adds whole hearts (may be negative; clamped 0–5) |
| `{ "type": "openShop", "shop": "kiosk" }` | ends the dialogue and opens the shop (a shoot wins if a line asks for both) |
| `{ "type": "payRent" }` | pays as much rent debt as Maya's money covers |
| `{ "type": "claimContract", "contract": "c" }` | if complete and unclaimed: pays the bonus, applies its `reward`, marks it claimed |

Giving a quest item is a dialogue choice with `if: hasItem` and `effects: takeItem`, so players never guess which item to use. Planned for Phase C: `timeOfDay`, `weekday`, `weather`, `place`.

### NPC: `src/data/npcs/<id>.json`

```json
{
  "id": "samantha",
  "name": "Chef Samantha",
  "role": "target",
  "sprite": "npc_placeholder",
  "tint": "#E8A0BF",
  "dialogue": "samantha"
}
```

`portrait` (optional) is an image key from `assets.images` shown in dialogue; `blip` (optional, 80–1200 Hz) is the pitch of the text blips. Both fall back to defaults (no portrait, 440 Hz). `album` (optional, `{ "order": int, "teaser": string }`) puts the NPC in the album: pages are sorted by `order`; a locked page shows the teaser, a filled page the best photo over every shoot whose `npc` is this NPC (`src/systems/album.ts`). Targets can be album-only (no map placement yet), like `ilse` and `dana`. `role` is `target` or `townsfolk`. `sprite` is a sprite id from `src/data/sprites/`; `tint` (optional) colors the shared placeholder. `gifts` (optional, `{ "loved": [...], "liked": [...], "hated": [...] }`, item ids) decides how a gift from the bag lands; any other item is neutral. Where the NPC stands is set in the map (see Maps), not here; routines replace that in Phase C.

### Dialogue: `src/data/dialogue/<id>.json`

```json
{
  "id": "samantha",
  "entries": [
    { "if": [{ "type": "questDone", "quest": "samantha_hot_buns" }], "node": "after" },
    { "node": "hello" }
  ],
  "nodes": {
    "hello": { "speaker": "samantha", "text": "Camera girl! My cookbook \"Hot Buns\" needs a cover and my photographer fainted.", "next": "pitch" },
    "pitch": {
      "speaker": "maya",
      "text": "I've shot a countess in a bathtub of beans. I don't faint.",
      "choices": [
        { "text": "Apron only? I'm in.", "next": "yes", "if": [{ "type": "notFlag", "flag": "samantha_agreed" }] },
        { "text": "Keep the oven mitts on.", "next": null }
      ]
    },
    "yes": {
      "speaker": "samantha",
      "text": "Darling, the apron is negotiable. The baguette stays. It's load-bearing.",
      "effects": [{ "type": "setFlag", "flag": "samantha_agreed" }, { "type": "startQuest", "quest": "samantha_hot_buns" }],
      "next": "go"
    },
    "go": { "speaker": "samantha", "text": "Yes, I want this. Make me look edible!", "effects": [{ "type": "startShoot", "shoot": "samantha_hot_buns" }] }
  }
}
```

- When the player talks to an NPC, the first entry whose `if` passes picks the start node. The last entry must have no `if` (validation enforces it).
- A node has `speaker` (an NPC id such as `glorp`, or an id in `speakers.json` such as `maya`), `text`, optional `effects` (applied when the node is shown) and at most one of `next` or `choices`. Neither means the dialogue ends after this line. `next: null` on a choice also ends it.
- Choices whose `if` fails are hidden. If every choice is hidden, the node acts as an ending.
- Keep one line under ~90 characters so it fits the box in one go.

### Quest: `src/data/quests/<id>.json`

```json
{
  "id": "samantha_hot_buns",
  "title": "Hot Buns",
  "giver": "samantha",
  "steps": [
    {
      "id": "shoot",
      "hint": "Samantha wants a cookbook cover. Catch her mid-smolder, baguette and all.",
      "completeWhen": [{ "type": "shootStars", "shoot": "samantha_hot_buns", "min": 1 }],
      "onComplete": [{ "type": "setFlag", "flag": "samantha_hot_buns_shot" }],
      "nudge": "Optional stronger hint, bought on the scandal board."
    }
  ]
}
```

A quest starts through a `startQuest` effect. After every state change the quest tracker checks the current step of each active quest. When all its `completeWhen` conditions pass, it applies `onComplete` and moves to the next step; after the last step the quest is done. `hint` is the text the scandal board shows for the current step, so write it as a nudge, never the full answer. `nudge` (optional) is a bit more, bought on the board for `economy.hintPrice`; still never the full answer. A finished favour should give the target +1 heart (`addHearts`).

### Photo shoot: `src/data/shoots/<id>.json`

```json
{
  "id": "samantha_hot_buns",
  "npc": "samantha",
  "background": "bg_pier_placeholder",
  "shots": 3,
  "subject": {
    "sprite": "npc_placeholder",
    "scale": 3,
    "box": { "w": 72, "h": 168 },
    "focus": { "x": 36, "y": 30 },
    "path": [{ "x": 200, "y": 300 }, { "x": 440, "y": 312 }, { "x": 320, "y": 290 }],
    "speed": 40,
    "prop": { "color": "#D9A25B", "stroke": "#8B5E3C", "w": 90, "h": 14, "yFrac": 0.56, "angle": -8, "fidget": { "state": "fidget", "px": 2 } }
  },
  "poses": [
    { "state": "pose", "cue": "♥ SMOLDER ♥", "quality": 1.0, "durationMs": [600, 900], "weight": 2, "moves": false },
    { "state": "fidget", "cue": "*adjusts baguette*", "quality": 0.4, "durationMs": [700, 1200], "weight": 4, "moves": true },
    { "state": "blink", "cue": "–_–", "quality": 0.0, "durationMs": [150, 250], "weight": 2, "moves": false },
    { "state": "sneeze", "cue": "ACHOO! *flour cloud*", "quality": 0.0, "durationMs": [400, 600], "weight": 1, "moves": false }
  ],
  "viewfinder": { "aspect": 1.5, "widths": [420, 330, 240], "speed": 220 },
  "scoring": {
    "weights": { "framing": 0.5, "timing": 0.5 },
    "framing": { "thirds": 0.5, "fill": 0.5, "idealFill": 0.17 },
    "thresholds": { "two": 0.6, "three": 0.85 }
  },
  "reviews": {
    "0": "You photographed a pier. My planet has piers. Unpaid.",
    "1": "A human female and a bread. Which one is the food? Unclear. Paid anyway.",
    "2": "Exquisite. The baguette placement suggests an advanced civilization.",
    "3": "MAGNIFICENT. I have unzipped one layer of my human suit in her honor."
  },
  "pay": [0, 40, 90, 200],
  "reviewer": "glorp",
  "reveal": { "1": "reveal_samantha_1", "2": "reveal_samantha_2", "3": "reveal_samantha_3" }
}
```

- Coordinates are screen pixels in the 640×360 shoot scene. `box` is the subject's hit box (size after `scale`), `focus` the face point inside it, relative to the box's top-left.
- `cue` is the text shown above the subject during that pose, so the player can read the timing. Make it big, instant and funny.
- The subject walks the `path` loop at `speed` px/s only while the current pose has `moves: true`. Poses are picked by weighted random with a random duration from `durationMs`. `quality` (0–1) is how good a shot during that pose is.
- `viewfinder.widths` are the zoom steps in px; height is width ÷ `aspect`.
- Scoring (in `src/systems/shoot/scoring.ts`): framing = (share of the box inside the frame)² × weighted average of *thirds* (closeness of `focus` to the nearest thirds point) and *fill* (closeness of visible-box-area ÷ frame-area to `idealFill`). Timing = pose `quality`, full mid-pose and 75% at its edges. Total = weighted average of framing and timing (divided by the sum of the weights). Stars: subject fully outside the frame = a miss: 0 stars **and total 0**, still uses the shot; otherwise 1, 2 at `thresholds.two`, 3 at `thresholds.three`. "Better shot" means more stars first, then the higher total: the shoot keeps the best shot, and a stored result is only replaced by a better one, so a retake never lowers it.
- `reviews` are the reviewer's comments per star count. `reviewer` is an NPC id or a speaker id (shown via `speakerName`).
- `pay` is the money for 0, 1, 2 and 3 stars (non-decreasing). A new best pays only the improvement over the previous best: 1★ then 3★ pays 40 then 160. A result that is not a new best pays nothing. `recordShootResult` returns `{ improved, paid }`.
- `reveal` maps 1, 2 and 3 stars to the image key of the developed photo (240×180) that the reveal and album show.
- A pose may have `"windup": { "cue": "...", "durationMs": [min, max] }`: a short telegraph shown before the pose starts.

### Cutscene: `src/data/cutscenes/<id>.json`

```json
{
  "id": "intro",
  "background": "bg_flat_placeholder",
  "actors": [{ "id": "glorp", "sprite": "npc_placeholder", "x": 440, "y": 250, "facing": "left", "tint": "#8FBF6A", "scale": 3 }],
  "dialogue": "intro",
  "then": "town"
}
```

`CutsceneScene` draws the background and idle actors (`x`,`y` = feet; `tint`, `scale` optional), plays the `dialogue` (entry conditions apply) in its own `DialogueBox`, then applies `then` (`town`: start Town + UI). Actor ids are NPCs or speakers; the background is an image key. The title screen starts the `intro` cutscene until the `intro_done` flag is set (the intro's last line sets it). Dialogue boxes show the speaker's 64x64 portrait when one exists.

### Speakers: `src/data/speakers.json`

```json
{ "maya": { "name": "Maya", "portrait": "portrait_maya", "blip": 560 } }
```

Speakers that are not NPC files. Must contain `maya`; `glorp` must exist as a speaker or an NPC (he is an NPC now, standing in The Peachy Post). `portrait` is optional and must be in `assets.images`; `blip` is Hz (80–1200). `speakerInfo(db, id)` returns `{ name, portrait, blip }` for an NPC, a speaker or (name = the id) an unknown id.

### Sounds: `src/data/sfx.json`

```json
{ "shutter": { "wave": "noise", "freq": [1, 1], "durationMs": 90, "volume": 0.35 } }
```

All sound is synthesized (`src/audio/sfx.ts`), no audio files. `wave` is `sine|square|triangle|sawtooth|noise`; `freq` is `[startHz, endHz]` (a linear sweep; ignored for noise); `volume` 0–1. Required names: `shutter`, `flash`, `star`, `cash`, `select`, `confirm`, `deny`, `develop`, `blip`. `blip` supplies wave, length and volume of dialogue text blips; the pitch comes from the speaker's `blip` Hz. Use `getSfx().play(name)`. Sound starts after the first key press (browser rule). M mutes/unmutes in every scene (handled in `initSfx`, saved in localStorage `maya.muted`) and the always-on `Toast` scene shows `ui.sound.on`/`off`.

### UI text: `src/data/ui.json`

Strict object of strings: `title`, `ageGate`, `shoot`, `town`, `album`, `bag`, `gift`, `shop`, `board`, `sound`, `errors` (see the file for every key). Missing keys and missing `{placeholders}` fail validation. Templates use `{amount}`-style placeholders; fill them with `fillText(template, vars)` from `src/content/text.ts`. Scenes never hard-code player-facing strings.

### Money, days and rent

`GameState.money` starts at `world.start.money`, changes through shoot pay, shops, nudges, rent, contract bonuses and `addMoney`, and is never negative. A shoot pays only the improvement over the previous best (`pay[newStars] - pay[oldStars]`), settled once when the reveal starts (`src/systems/shoot/settle.ts`), so retakes can't farm money.

Days change only when Maya sleeps in her bed (`sleep` in `src/systems/days.ts`; day 1 is a Monday). Every `economy.rentEveryDays` days `economy.rentAmount` is added to `rentOwed`; each sleep pays what money covers. No game over: the rest stays as debt and the landlady nags (`rentOwed` condition, `payRent` effect).

### Hearts and gifts

Hearts are 0–5 per NPC, `hearts.pointsPerHeart` points each (`src/systems/hearts.ts`). Gifts from the bag: loved / liked / neutral / hated points from tuning, once per day per NPC; key items can't be gifted. Talking adds `hearts.chat` once per day. Content gates bolder requests with the `hearts` condition.

### Item: `src/data/items/<id>.json`

```json
{ "id": "truffle", "name": "Black Truffle", "description": "Gérard. Knobbly, musky, worth more than Maya's flat.", "icon": "icon_placeholder", "tint": "#3B2F2F", "key": true }
```

`icon` is an image key (16×16; the placeholder is tinted with `tint`). `price` (optional) is the default shop price. `key: true` marks quest items: they can't be gifted.

### Shop: `src/data/shops/<id>.json`

```json
{ "id": "kiosk", "name": "Kiki's Kiosk", "stock": [{ "item": "coffee" }, { "item": "roses", "price": 15, "if": [{ "type": "flag", "flag": "x" }] }] }
```

Opened by an `openShop` effect. A stock entry's `price` overrides the item's; every entry needs one of the two. Entries whose `if` fails are hidden and can't be bought.

### Contract: `src/data/contracts/<id>.json`

```json
{ "id": "old_harbor", "place": "old_harbor", "title": "Old Harbor", "targets": ["samantha"], "bonus": 150,
  "reward": [{ "type": "giveItem", "item": "neon_wristband" }, { "type": "setFlag", "flag": "neon_mile_unlocked" }] }
```

Glorp's photo set for one place. A target counts once any shoot whose `npc` is that target has 1★+. Every target needs such a shoot. Claimed through a `claimContract` effect (Glorp's office): pays `bonus` once and applies `reward` (state effects only: no `startShoot`, `openShop` or `claimContract`). The board shows unclaimed contracts first.

### Place: `src/data/places/<id>.json` and `src/data/world.json`

```json
{ "id": "bistro", "name": "Samantha's Bistro", "map": "bistro", "kind": "interior" }
```

`map` is a key in `assets.tilemaps`; `kind` is `outdoor` or `interior` (interiors smaller than the screen are centred). `world.json` is `{ "start": { "place": "old_harbor", "spawn": "player", "money": 25 } }`: where a new game begins.

### Sprite layout: `src/data/sprites/<id>.json`

```json
{
  "id": "maya",
  "texture": "maya",
  "frameWidth": 48,
  "frameHeight": 64,
  "body": { "w": 20, "h": 10, "offsetX": 14, "offsetY": 52 },
  "animations": {
    "idle-down": { "frames": [0, 1, 2, 3], "fps": 2 },
    "walk-down": { "frames": [4, 5, 6, 7, 8, 9, 10, 11], "fps": 12 }
  }
}
```

Animations are named `<action>-<down|up|left|right>` (action may contain digits and `_`). `body` is the collision box at the feet, relative to the frame. `feetY` (optional) is the pixel row of the soles from the frame top (default `frameHeight - 2`); the photo shoot stands the subject on its path point with it. In a photo shoot, a sprite's `<pose state>-down` animation (e.g. `pose-down`, `sneeze-down`) plays during that pose; `idle-down` plays during wind-ups or when it's missing. Swapping in the artist's sheet means a new PNG plus new frame numbers here, no code change.

In town, WASD or the arrow keys move Maya; Space/E talks or uses, I opens the bag, J the scandal board, Tab the album, M mutes. C raises or lowers her camera, including mid-stride. Her camera poses use `hold` while standing and `carry` while walking, with the same frame order and timing as `idle` and `walk`.

### Assets: `src/data/assets.json`

```json
{
  "images": { "bg_pier_placeholder": "assets/backgrounds/pier_placeholder.png" },
  "spritesheets": { "maya": "assets/sprites/maya.png" },
  "tilesets": { "harbor_placeholder": "assets/tilesets/harbor_placeholder.png" },
  "tilemaps": { "old_harbor": "assets/maps/old_harbor.json" }
}
```

Spritesheet frame sizes come from the sprite layout file that names the texture.

### Tuning: `src/data/tuning.json`

```json
{
  "player": { "walkSpeed": 90 },
  "interact": { "range": 28, "cooldownMs": 150 },
  "dialogue": { "charsPerSecond": 45 },
  "shoot": { "flashMs": 120, "reviewHoldMs": 900, "developMs": 2600, "shakeCut": 0.15, "hurryScale": 4, "leaveGraceMs": 400 },
  "reveal": {
    "slideMs": 560, "popHoldMs": 450, "restMs": 420, "starsBeforeMs": 260, "starStaggerMs": 280,
    "portraitSlideMs": 320, "payBeforeMs": 260, "payCountMs": 900, "hintBeforeMs": 350, "hintBlinkMs": 520
  },
  "hud": { "moneyCountMs": 600, "moneyBumpMs": 260, "toastMs": 1100 },
  "hearts": { "pointsPerHeart": 100, "max": 5, "loved": 40, "liked": 15, "neutral": 5, "hated": -20, "chat": 5 },
  "economy": { "rentAmount": 150, "rentEveryDays": 7, "hintPrice": 10 },
  "place": { "fadeMs": 250 }
}
```

Speeds are px/s, times are ms, `range` is px between feet. `interact.cooldownMs`: after a dialogue closes or Town wakes, interact is ignored this long. `developMs` is how long the reveal polaroid takes to develop untouched; each Space shake cuts `shakeCut` (a share) of the remaining time. During the reveal's presentation, Space/Esc runs it `hurryScale` times faster; once it's done, presses are ignored for `leaveGraceMs` so mashing can't skip reading the pay. `reveal.*` paces the reveal (polaroid slide, pop hold, move to rest, stars, reviewer slide-in, pay count, back-to-town hint); `hud.*` paces the money count-up, its bump and toasts. `hearts.*` and `economy.*` are the friendship and money numbers above; `place.fadeMs` is the fade through a door. Numbers that belong to one piece of content (a shoot's thresholds, a pose's duration) go in that content file instead.

### Maps (Tiled)

- Orthogonal, 16×16 tiles, saved as JSON in `public/assets/maps/`. **Embed tilesets** in the map (Phaser cannot read external `.tsx`). The tileset's name in Tiled must equal its key in `assets.json`.
- Tile layers: `ground` (below everyone), `above` (drawn over characters: roofs, lamp tops). Tiles with the custom bool property `collides` block movement.
- Object layer `entities` (custom properties are Tiled `{ name, type, value }`, all strings):
  - `spawn` (point): a named arrival point, names unique per map. The start place needs `world.start.spawn` (`player`).
  - `npc` (point, property `npcId`).
  - `exit` (rectangle, width and height > 0, properties `to` = place id and `spawn` = spawn name in that place's map): walking Maya's feet into it changes place. No spawn may lie inside an exit (half-open rectangle test in `src/content/mapObjects.ts`), so arriving never bounces back.
  - `action` (point, property `action` = `sleep` | `board`): interactable like an NPC.
  - Later: `photo_spot`, `travel`.
- Boot checks every map (`findMapErrors`) and the exits across maps (`findWorldErrors`). The placeholder maps come from `scripts/gen-map.ts`; a flood-fill test in `src/content/assets.test.ts` checks every spawn reaches every exit, NPC and action.

## Code style

- Strict TypeScript, no `any`. Prefer types inferred from the Zod schemas (`z.infer`) over hand-written duplicates.
- Named exports. One class or one cohesive group of functions per file. Files under ~200 lines; split when they grow.
- Pure functions in `systems/` take what they need as arguments: no globals, no `Date.now()`, no `Math.random()`. Time and RNG are passed in.
- Write the test first for anything in `systems/` or `content/`. Scenes are checked by running the game.
- Feel numbers (speeds, thresholds, durations, pacing) belong in data files, not as constants in scenes. Pixel layout, colours and font sizes stay in code.
- Player-facing text lives in data files, English only for release #1.

## Tone and cast

- **Cast:** almost exclusively women. Photo targets and named NPCs are women unless there's a specific joke that needs otherwise. Mr. Glorp, the client, stays.
- **Tone:** naughty, extreme and over the top. Innuendo, absurd setups and shameless characters everywhere; every line should try for a laugh. Push the ridiculousness as far as it goes inside the rules below.

**Fixed core vs. adjustable layer.** The base skeleton (get a request → do the favor → photo shoot → album, for an odd client), the core gameplay loop and Maya herself (look, personality, role) are fixed. Change them only when the user asks. The "freaky" layer (how naughty each line, cue, review and shoot is) will be tuned later, so it must live entirely in `src/data/` and placeholder art: rewriting the tone must never require a code change.

## Content rules (non-negotiable)

- **Consent always.** Every photo subject agrees on screen, in exchange for a favor. No hidden cameras, sneaking shots, blackmail or coercion, not even as a joke.
- **Adults only.** Every character is clearly an adult in look, role and writing. No school settings, no "young-looking" framing.
- No sex acts. Nudity tiers follow the concept doc; the prototype shoot is the cheeky tier (nude behind a strategically placed prop), with placeholder art only.
- Original IP: no Mausland names, characters, art or music.
- The humor punches at the absurd situation, never at someone being humiliated against their will. Maya makes the jokes; she is not the butt of them.

## Team and file ownership

Several agents work on this repo at once. Stay inside your files so nobody overwrites anyone.

| Agent | Does | Owns |
| --- | --- | --- |
| Max (human) | Direction, tone, playtests, own characters (`docs/characters/`), art references | Everything, final say |
| Lead (main Claude Code session) | Plans, reviews, merges, this file | `docs/`, `CLAUDE.md` |
| Implementer / reviewer agents | One plan task each, test-first | The files the task lists |
| Writer agent | Dialogue and jokes as JSON | `src/data/dialogue/`, `src/data/cutscenes/`, text fields in `src/data/*.json` |
| Codex | Pixel art per [docs/briefs/codex-art.md](docs/briefs/codex-art.md), on branch `codex-art`; playtest comparisons per [docs/briefs/codex-frank-comparison.md](docs/briefs/codex-frank-comparison.md), on branch `codex-review` (report in `docs/reviews/`) | `public/assets/sprites/`, `public/assets/portraits/`, `public/assets/reveals/`, `public/assets/tilesets/`, `src/data/sprites/`, art keys in `src/data/assets.json` |

The tone: an homage to the *Frank's Adventure* Flash games (deadpan, weird small town, collect the set for an odd client) with a deeper loop. The vibe Max wants: fun, shocked, aroused, sexy, addictive.

## Working rules

- Work in small playable steps. After each step: `npm run check`, run the game, then commit.
- Placeholder art comes from `scripts/` and is replaced, not edited, when real art arrives. Never mix art packs or pixel sizes.
- Keep this file current: update it in the same commit when you change the architecture, a folder, or a data format.
