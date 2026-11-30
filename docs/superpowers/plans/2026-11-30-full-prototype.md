# Full Prototype Implementation Plan — Phase A: The Hook

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the bare prototype into something that hooks a player from the first screen: title and age gate, an intro where Mr. Glorp hires Maya, a photo that *develops* into the payoff, sound and juice everywhere, poses you can read before they happen, and an album with empty slots that begs to be filled.

**Architecture:** Same three layers as [CLAUDE.md](../../../CLAUDE.md): JSON content in `src/data/` (Zod-validated in `src/content/`), pure rules in `src/systems/`, thin Phaser glue. New in this phase: player-facing UI text and speaker info move into data (`ui.json`, `speakers.json`), sound effects are synthesized from data (`sfx.json`, WebAudio, no audio files), and cutscenes are data (`cutscenes/*.json`) that reuse the dialogue system.

**Tech Stack:** Phaser 4.2, TypeScript 7, Vite 8, Vitest 5, Zod 4. No new dependencies.

**Spec:** [Concept design](../../Maya's%20Adventuretrip%20—%20Concept%20Design.md), [sprite brief](../../Maya%20Sprite%20Brief.md), [playtest notes](../../playtest-notes.md), [CLAUDE.md](../../../CLAUDE.md). The user's direction for this phase: played locally by the user and friends; the vibe is **fun, shocked, aroused, sexy, addictive**; an homage to the *Frank's Adventure* Flash games (deadpan humor, small weird town, collect-the-set for an odd client) with a deeper loop. The skeleton, the core loop and Maya are fixed; the naughty layer lives in data and is tuned later.

## Roles

| Who | Role | Owns |
| --- | --- | --- |
| **Max (user)** | Director: tone, playtests each phase, picks the tileset pack, runs Codex | Final say on everything |
| **Lead (main Claude session)** | Plans, architecture, task briefs, reviews, merges, CLAUDE.md | `docs/`, `CLAUDE.md`, integration |
| **Implementer agents** (fresh per task) | Build one task test-first, commit | The task's listed files |
| **Reviewer agents** (fresh per task) | Check one task against this plan and the spec | Nothing; report only |
| **Writer agent** (Task 5 and later content) | Jokes and dialogue in JSON, Frank's-Adventure deadpan, naughty | `src/data/dialogue/`, `src/data/cutscenes/`, text fields in `src/data/*.json` |
| **Codex** (run by Max) | Pixel art per [docs/briefs/codex-art.md](../../briefs/codex-art.md) | `public/assets/sprites/`, `public/assets/portraits/`, `public/assets/reveals/`, `src/data/sprites/` |

Code agents never edit Codex's files and Codex never edits code. Placeholder art from `scripts/gen-placeholders.ts` keeps everything playable until Codex's art lands; swapping is a data change.

## Global Constraints

- Everything in [CLAUDE.md](../../../CLAUDE.md) "Content rules" holds: consent on screen before every shoot, all characters clearly adults, no sex acts, original IP (no Mausland names, characters, art or music).
- After this phase, **no player-facing text and no tuning numbers in `.ts` files**: text in `src/data/ui.json`, `speakers.json`, dialogue/cutscene/shoot files; numbers in `tuning.json` or the content file they belong to.
- `src/systems/` and `src/content/` never import `phaser`; no `Math.random()`/`Date.now()` there.
- Audio is synthesized with the Web Audio API from `sfx.json`; no audio files, no audio library. Audio starts only after a user key press (browser autoplay rules); the title screen's first key press unlocks it.
- `npm run check` passes at the end of every task (use npm, never `npx vitest`).
- Resolution 640×360; keyboard only: arrows/WASD, Space/E confirm, Esc back, Tab album, M mute, C camera (existing).

## Review Focus

1. **Mashing Space through the intro and the reveal**: no step may be skipped into a broken state (reveal must still record the result and pay once; intro must still set `intro_done` once). Pinned in Task 5 and Task 6 tests (`pays exactly once`, `intro sets intro_done once`).
2. **Audio when the browser blocks it** (no key pressed yet, or the tab muted): the game never throws; sounds simply don't play. Pinned in Task 3 (`sfx calls are no-ops before unlock`).
3. **Opening the album mid-dialogue or mid-shoot**: Tab is ignored outside free walking in town. Pinned in Task 7 manual check.
4. **A retake that scores worse**: money is paid only for an improvement (the difference between new and old best pay), so farming retakes can't print money. Pinned in Task 1 (`pay only the improvement`).
5. **Content typos in the new files** (speaker without a name, cutscene naming a missing dialogue, reveal naming a missing image): readable error on screen at boot. Pinned in Task 1 reference-check tests.

---

### Task 0: Setup (lead)

- [ ] Branch `full-prototype` from `prototype` (done).
- [ ] Commit this plan, `docs/briefs/codex-art.md`, and CLAUDE.md "Team and file ownership" section.

---

### Task 1: Data for the hook — UI text, speakers, money, pay, reveals, wind-ups

**Files:**
- Modify: `src/content/schema.ts`, `src/content/registry.ts`, `src/content/validate.ts`, `src/systems/state.ts`, `src/systems/effects.ts`, `src/data/shoots/samantha_hot_buns.json`, `src/data/npcs/samantha.json`, `src/data/assets.json`, `scripts/gen-placeholders.ts`, `CLAUDE.md` (data formats)
- Create: `src/data/ui.json`, `src/data/speakers.json`, placeholder PNGs (below)
- Modify call sites that hard-code text: `src/scenes/PhotoShootScene.ts`, `src/ui/ShootResults.ts`, `src/scenes/BootScene.ts` (error header), `src/content/registry.ts` (`SPEAKERS` → data)
- Test: `src/content/schema.test.ts`, `src/content/validate.test.ts`, `src/systems/rules.test.ts`, `src/content/testFixtures.ts`

**Interfaces — produces:**
- `speakers.json`: `{ "<id>": { "name": string, "portrait"?: imageKey, "blip": number /* Hz, 80–1200 */ } }`, must contain `maya` and `glorp`. NPC schema gains optional `portrait` and `blip` with the same meaning. `speakerName(db, id)` reads NPCs then `db.speakers`; new `speakerInfo(db, id): { name: string; portrait: string | null; blip: number }` (default blip 440).
- `ui.json` (strict object, all strings): `title.{name, tagline, pressKey}`, `ageGate.{question, details, yes, no, refused}`, `shoot.{controls, bestShot, backToTown, shakeIt, developing, paid /* contains "{amount}" */}`, `town.{money /* contains "{amount}" */, albumHint}`, `album.{title, locked, empty, close}`, `errors.header`. `db.ui` typed as `Ui`. A helper `fillText(template, vars: Record<string, string | number>): string` in `src/content/text.ts` replaces `{name}` placeholders (tested).
- `GameState.money: number` (starts 0). Effect `{ "type": "addMoney", "amount": integer }` (negative allowed, money never below 0).
- Shoot gains `"pay": [int, int, int, int]` (pay per star count, non-decreasing), `"reviewer": speakerId`, `"reveal": { "1": imageKey, "2": imageKey, "3": imageKey }`.
- Pose gains optional `"windup": { "cue": string, "durationMs": [min, max] }` (used in Task 2).
- `recordShootResult(...)` now returns `{ improved: boolean; paid: number }` and adds to `state.money` **only the improvement**: `pay[newBestStars] - pay[oldBestStars]` (old = 0 stars when none), never negative.
- Reference checks (in `findReferenceErrors`): speaker portraits and NPC portraits exist in `assets.images`; shoot `reviewer` is a known speaker; every `reveal` image exists in `assets.images`.

**Values:** `samantha_hot_buns`: `pay [0, 40, 90, 200]`, `reviewer "glorp"`, `reveal` → `reveal_samantha_1/2/3`. Speakers: `maya { name "Maya", portrait "portrait_maya", blip 560 }`, `glorp { name "Mr. Glorp", portrait "portrait_glorp", blip 110 }`. Samantha: `portrait "portrait_samantha"`, `blip 700`. Writer may polish `ui.json` copy later; implementers use plain, funny-enough placeholders (e.g. `title.tagline: "A tasteful study of the human body. Allegedly."`, `ageGate.refused: "Come back when you're older. Mr. Glorp will wait. He has time. He is mostly time."`).

**Placeholder art** (extend `scripts/gen-placeholders.ts`, add to `assets.json` images): portraits `portrait_maya`, `portrait_glorp`, `portrait_samantha` (64×64, flat colour + big initial), reveals `reveal_samantha_1/2/3` (240×180: pier backdrop, tinted silhouette, baguette, a big ★/★★/★★★ watermark), `bg_flat_placeholder` (640×360 shabby flat: bed, window, unpaid-bills pile).

- [ ] **Step 1: Failing tests:** schema accepts the new fields and rejects `pay` that decreases, `blip` out of range, `ui.json` missing a key; `fillText('{amount}$', {amount: 40}) === '40$'` and leaves unknown placeholders untouched; reference errors for missing portrait, unknown reviewer, missing reveal image; `addMoney` never goes below 0; `pay only the improvement`: record 1★ → +40, then 3★ → +160 (total 200), then 2★ → +0; returns `{ improved, paid }` accordingly; real content loads.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement schema, data, state, effects, text helper, placeholders (`npm run gen:placeholders`), move every hard-coded string listed above to `ui.json` / `speakers.json`. **Step 4:** `npm run check` → PASS; `npm run dev` still plays start to finish.
- [ ] **Step 5:** update CLAUDE.md "Data formats" (speakers, ui, money/pay/reveal/windup, `addMoney`), commit `feat(content): ui text, speakers, money and reveal data`.

---

### Task 2: Pose wind-ups (telegraphing)

**Files:** Modify `src/systems/shoot/poses.ts`, `src/data/shoots/samantha_hot_buns.json`. Test `src/systems/shoot/poses.test.ts`.

**Interfaces:** `PoseSample` gains `phase: 'windup' | 'main'`. When a picked pose has `windup`, the timeline first plays the wind-up (`cue` = windup cue, `quality` 0, `moves` false, `phase 'windup'`, duration rolled from `windup.durationMs`), then the pose itself (`phase 'main'`). `progress` runs 0→1 within each phase.

**Values:** `pose` (SMOLDER) gets `windup { cue: "*licks lips*", durationMs: [350, 500] }`; `sneeze` gets `windup { cue: "*nose twitches*", durationMs: [300, 450] }`.

- [ ] **Step 1: Failing tests:** a pose with a wind-up yields `windup` then `main` with the same `state`; wind-up quality is 0 and cue is the wind-up cue; durations within ranges; poses without wind-up go straight to `main`; same seed → same sequence; a 60 s `update` still works.
- [ ] **Step 2–4:** FAIL → implement → `npm run check` PASS. In `PhotoShootScene`, the cue shows the wind-up text smaller and in a different colour (`#A9A9B3`), the main cue as now.
- [ ] **Step 5:** re-run the scratch simulation idea in a test: `framed + reacting 250 ms after the main cue appears` lands in `main` at least 90% of the time with the new numbers (add as `poses.test.ts` › `a 250 ms reaction after the cue usually catches the pose`). Commit `feat(shoot): telegraph poses with wind-ups`.

---

### Task 3: Sound — synthesized SFX and dialogue blips

**Files:** Create `src/audio/sfx.ts` (glue), `src/data/sfx.json`. Modify schema/registry (`SfxSchema`, `db.sfx`), `src/ui/DialogueBox.ts` (blips), `src/scenes/PhotoShootScene.ts` (shutter, star), `src/scenes/TownScene.ts` (M mutes). Test `src/content/schema.test.ts`, `src/audio/sfx.test.ts`.

**Interfaces:**
- `sfx.json`: `{ "<name>": { "wave": "sine"|"square"|"triangle"|"sawtooth"|"noise", "freq": [startHz, endHz], "durationMs": number, "volume": 0–1 } }`; required names: `shutter`, `flash`, `star`, `cash`, `select`, `confirm`, `deny`, `develop`.
- `class Sfx { constructor(defs: Db['sfx'], ctxFactory: () => AudioContext | null); unlock(): void; play(name: string, opts?: { freqScale?: number }): void; blip(hz: number): void; get muted(): boolean; toggleMute(): void }` — singleton via `getSfx()`/`initSfx(db)` in `src/audio/sfx.ts`. Every method is a silent no-op before `unlock()`, when muted, or when `ctxFactory` returns null or throws. Mute persists in `localStorage` key `maya.muted`.
- Dialogue: one blip per 2 revealed characters, at the speaker's `blip` Hz (via `speakerInfo`), skipped for spaces.

- [ ] **Step 1: Failing tests** (`sfx.test.ts`, with a fake AudioContext object recording calls): `sfx calls are no-ops before unlock`; after unlock `play('shutter')` creates one source; unknown name is a no-op (no throw); `toggleMute` stops playback; a throwing `ctxFactory` never throws out of `play`. Schema test: missing required sfx name → error naming it.
- [ ] **Step 2–4:** FAIL → implement → PASS; manual: blips while typing, distinct pitch for Maya/Samantha/Glorp, shutter on Space, M toggles.
- [ ] **Step 5:** commit `feat(audio): synthesized sfx and dialogue blips`.

---

### Task 4: Title screen and age gate

**Files:** Create `src/scenes/TitleScene.ts`. Modify `src/scenes/BootScene.ts` (start `Title` instead of `Town`), `src/main.ts`.

**Behavior:** Title shows `ui.title.name` big, `tagline`, blinking `pressKey`, the pier background dimmed, Maya idle sprite large in the corner. Any key → `sfx.unlock()` + `confirm` sound → age gate: `question` + `details` with two options (`yes`/`no`, up/down + Space). Yes → saves `localStorage['maya.adult'] = '1'` and goes on; No → shows `refused` and stays. On later launches with the flag set the gate is skipped. Then: if `intro_done` flag is not set → `Cutscene` with `{ id: 'intro' }` (Task 5; until it exists, go to Town), else Town + UI.

- [ ] **Step 1:** implement; `npm run check` PASS.
- [ ] **Step 2: Manual (Playwright driver):** title renders; Space → gate; No → refused text, no progress; Yes → continues; reload → gate skipped.
- [ ] **Step 3:** commit `feat(title): title screen and age gate`.

---

### Task 5: Cutscenes and the intro (writer + implementer)

**Files:** Create `src/scenes/CutsceneScene.ts`, `src/data/cutscenes/intro.json`, `src/data/dialogue/intro.json`, `src/data/npcs/glorp.json`? — **no**: Glorp is a speaker, not a town NPC. Modify schema/registry/validate (`CutsceneSchema`, `db.cutscenes`), `src/ui/DialogueBox.ts` (portraits), `src/scenes/TitleScene.ts`. Test `src/content/validate.test.ts`, `src/systems/dialogue.test.ts`.

**Interfaces:**
- Cutscene file: `{ "id", "background": imageKey, "actors": [{ "id": speakerOrNpcId, "sprite": spriteId, "x", "y", "facing": Direction, "tint"?: "#RRGGBB", "scale"?: number }], "dialogue": dialogueId, "then": "town" }`. Reference checks: background image, actor sprites, dialogue exist.
- `CutsceneScene` (`init({ id })`): draws background and actors (idle anim), opens the dialogue in its own `DialogueBox`, and on close applies `then` (start Town + UI).
- `DialogueBox` shows the speaker's portrait (64×64, left of the text, text area shifts right) when `speakerInfo(...).portrait` is set.

**Content (writer agent writes it; must pass `npm run check`):** `intro` in Maya's flat. Beats, in order: (1) Maya reads an eviction notice, deadpan; (2) a knock — Mr. Glorp in his badly fitting human suit introduces himself, clearly an alien nobody notices; (3) the job: a "scientific study of the human body" — tasteful portraits of the town's most respectable women, each must agree; pays per photo, more for better photos; (4) Maya negotiates like it's a normal Tuesday and agrees; (5) Glorp hands over the album — "fill every page" — mentioning Samantha by the harbor as the first lead. Effects: `setFlag intro_done` on the last line. 10–16 lines, each ≤ 90 chars, Frank's-Adventure deadpan, naughty innuendo, Maya makes the jokes. Glorp actor uses `npc_placeholder` tinted `#8FBF6A`.

- [ ] **Step 1: Failing tests:** cutscene reference errors (missing background, sprite, dialogue); `intro sets intro_done once` (run the real intro dialogue to the end twice via `DialogueRunner`, flag set, no duplicates, no throw).
- [ ] **Step 2–4:** FAIL → implement → PASS. Manual: new game → title → gate → intro → town; second launch after `intro_done` (in-session) goes straight to town; mashing Space through the intro still sets the flag.
- [ ] **Step 5:** commit `feat(story): cutscenes, portraits and the Glorp intro`.

---

### Task 6: The reveal — the photo develops

**Files:** Create `src/ui/PhotoReveal.ts`. Modify `src/scenes/PhotoShootScene.ts` (replace `ShootResults`), `src/scenes/UIScene.ts` (money HUD), delete `src/ui/ShootResults.ts`. Test: `src/systems/rules.test.ts` (pay), manual.

**Behavior (this is the hook; spend the polish here):**
1. After the last shot (or Esc with ≥1 shot): screen dims, a polaroid (white frame, 260×220) slides up with the image for the best shot's stars (`reveal[stars]`; a 0★ best shows the empty pier background with "Unpaid" stamp). The image starts fully white and **develops** over `tuning.shoot.developMs` (new tuning value, 2600 ms) — alpha from 0 to 1 with a sepia→colour tint shift. Prompt `ui.shoot.shakeIt`: each Space press shakes the polaroid (tween ±6°) and cuts 15% of the remaining time (`develop` sfx each press).
2. When developed: stars pop one by one (`star` sfx), then Glorp's portrait slides in with the review typed out with his blips, then `ui.shoot.paid` with the paid amount counting up (`cash` sfx) — paid is what `recordShootResult` returned (improvement only; show `+$0` honestly on a worse retake).
3. Space → back to town. The result is recorded **when the reveal starts**, exactly once.
- Money HUD in UIScene top-right using `ui.town.money`, bumps (scale tween) when it changes.

- [ ] **Step 1: Failing test** (`rules.test.ts`): `pays exactly once` — calling the reveal's record path twice (simulate via a small pure helper `settleShoot(state, db, shootId, best) → { paid, improved }` in `src/systems/shoot/settle.ts`, which the scene calls once and guards) pays once.
- [ ] **Step 2–4:** FAIL → implement → PASS. Manual: develop timing, shaking speeds it up, stars/review/pay sequence, money HUD updates, worse retake shows +$0, mashing Space never double-pays.
- [ ] **Step 5:** commit `feat(shoot): developing polaroid reveal and pay`.

---

### Task 7: The album

**Files:** Create `src/scenes/AlbumScene.ts`, `src/data/npcs/ilse.json`, `src/data/npcs/dana.json` (album-only targets, not on the map). Modify schema (NPC optional `album: { "order": int, "teaser": string }`), `src/scenes/TownScene.ts` (Tab opens album only while walking freely), `src/main.ts`. Test `src/content/schema.test.ts`, `src/systems/album.test.ts`.

**Interfaces:** pure `albumPages(db, state): { npcId: string; name: string; teaser: string; stars: Stars | null; reveal: string | null; review: string | null }[]` in `src/systems/album.ts`, ordered by `album.order`, only NPCs with `album`; `stars`/`reveal`/`review` from the best result over shoots whose `npc` is that NPC, `null` when none.

**Content:** Samantha `album { order 1, teaser "Runs the fish stall. Allegedly cooks." }`; Countess Ilse von Stramm (`ilse`, order 2, teaser "Poses only on the lighthouse. At sunset. In fog. Allegedly."); Coach Dana Brooks (`dana`, order 3, teaser "Will pose for anyone who beats her rooftop time. Nobody has."). Both new NPCs need `dialogue` and `sprite` to pass validation: give each a two-line placeholder dialogue (writer may punch it up).

**Behavior:** Tab in town opens the album (pauses Town, sleeps UI); left/right flips pages; each page shows the polaroid (or a silhouette with `ui.album.locked` + teaser), stars, and the review; Esc/Tab closes. The intro's last line mentions the album; `ui.town.albumHint` ("Tab: album") shows in the HUD.

- [ ] **Step 1: Failing tests:** `albumPages` order, locked pages, best stars across shoots, `null` for unshot targets.
- [ ] **Step 2–4:** FAIL → implement → PASS. Manual: Tab ignored during dialogue and shoot; page flip sound; Samantha's page fills after a shoot.
- [ ] **Step 5:** commit `feat(album): collect-the-set album with locked targets`.

---

### Task 8: Playtest pass (lead)

- [ ] Full loop with the Playwright driver and by hand: title → gate → intro → town → Samantha → shoot → reveal → album. Note anything that breaks the vibe.
- [ ] Update `docs/playtest-notes.md` with a "Phase A" section; final whole-branch review; hand to Max to play with friends.

---

## Later phases (planned when Phase A lands)

- **Phase B — the Frank loop:** items and inventory (`hasItem`, `giveItem`, `takeItem`), 2–3 townsfolk with a trading chain for Samantha's real favour (from the concept: the truffle), a second shootable target, Mr. Glorp's office to cash in, rent pressure light.
- **Phase C — art and polish:** tileset pack swap (Max picks one itch.io pack), Codex's Samantha/Glorp/portraits/reveal art, lighting and colour grade, music loops, screen transitions.
