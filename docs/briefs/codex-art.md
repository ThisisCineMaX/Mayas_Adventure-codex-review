# Art brief for Codex — Maya's Adventuretrip, full prototype

Read first: [CLAUDE.md](../../CLAUDE.md) (data formats, content rules), [docs/Maya Sprite Brief.md](../Maya%20Sprite%20Brief.md) (Maya's look and palette), and [docs/reference/](../reference/) (Maya reference and your existing `maya_walk_camera.gif`).

## Goal

Replace the placeholder art the game generates with real pixel art that matches the Maya sprite you already made, so the full prototype looks like a game and the photo payoff lands. The game must keep running after every single file you add: art is swapped through data, never through code.

## Non-goals (don't do these)

- No code changes outside `src/data/sprites/` and `src/data/assets.json`. Scenes, systems and tests belong to the Claude agents.
- No maps: you draw the tiles, the lead lays out the maps in Tiled from them.
- No music or sound.
- No new characters beyond the list below (plus Grace and Stasia, Max's own characters).

## What you own

`public/assets/sprites/`, `public/assets/portraits/`, `public/assets/reveals/`, `public/assets/tilesets/` (except `*_placeholder.png`), `src/data/sprites/`, and the matching keys in `src/data/assets.json` (`spritesheets` and `images`). Work on your own branch (`codex-art`, based on `prototype`, where Phase A is merged); Max or the lead merges it into `prototype`.

**How to swap a placeholder:** the game loads images by key from `src/data/assets.json` (e.g. `"portrait_maya": "assets/portraits/maya_placeholder.png"`). Add your file under a real name without `_placeholder` (e.g. `assets/portraits/maya.png`) and repoint that key's path. Never edit or overwrite `*_placeholder.png` files: they belong to `npm run gen:placeholders`, which refuses to write anything else.

## Style rules (hard)

- Same pixel size, outline weight and palette family as your Maya sheet (`public/assets/sprites/maya.png`). Top-down ¾ view, Stardew/Eastward style, transparent background.
- Characters: 48×64 frames. Layout per sprite file in `src/data/sprites/<id>.json` (frame numbers are free, animation names are `<action>-<down|up|left|right>`).
- Every character is clearly an adult in look and proportions. Faces stylized, never photo-real or resembling a real person.
- Nudity follows the concept doc's tiers. For this prototype, reveals are the **cheeky tier**: nude but with the key areas covered by props (baguette, apron string, flour cloud, a well-placed sign). No sex acts, no explicit genitals.

## Deliverables, in priority order

| # | File(s) | Spec | Replaces |
| --- | --- | --- | --- |
| 1 | `public/assets/sprites/samantha.png` + `src/data/sprites/samantha.json` | Chef Samantha: TV-chef glam, curvy, big hair, chef's whites unbuttoned low, apron, heels. idle (4) + walk (8) per direction; plus shoot animations named after the shoot's pose states: `pose-down` (sultry hand-on-hip), `fidget-down` (adjusting the baguette), `blink-down`, `sneeze-down` (flour cloud). If her soles aren't 2 px above the frame bottom, set `feetY` (pixel row of the soles) in her sprite file. If you draw the baguette into the frames, tell Max: the code-drawn baguette (`subject.prop` in the shoot file) then gets removed | `npc_placeholder` for her. You only add the sprite; the lead then points `src/data/npcs/samantha.json` and the shoot's `subject.sprite`/`box`/`focus` at it (those files aren't yours) |
| 2 | `public/assets/portraits/portrait_maya.png`, `portrait_samantha.png`, `portrait_glorp.png` | 64×64 dialogue portraits, bust, neutral expression, same palette; Glorp is an alien badly hidden in a rubber human suit (zipper visible, wrong-coloured neck, too many teeth) | the generated portrait placeholders (same keys in `assets.json` `images`) |
| 3 | `public/assets/sprites/glorp.png` + `src/data/sprites/glorp.json` | Mr. Glorp full body for the intro cutscene: suit too big, hat, the rubber face slightly slipping. idle (4) down/left/right | `npc_placeholder` in `src/data/cutscenes/intro.json` actor (the lead updates that line; cutscenes aren't yours) |
| 4 | `public/assets/reveals/reveal_samantha_1.png`, `_2.png`, `_3.png` | 240×180 polaroid photo contents, pixel art, pier at sunset. ★: blurry, mid-blink, baguette crooked, flour everywhere — funny. ★★: decent pose, apron-only, baguette carefully placed. ★★★: glorious, nude behind the baguette and a perfectly timed flour cloud, sunset glow, a seagull photobomb | the generated reveal placeholders |
| 5 | `public/assets/portraits/portrait_*` expressions (optional) | 3 extra per character: `_happy`, `_shocked`, `_smug` | — |
| 6 | `public/assets/tilesets/old_harbor.png` + `docs/briefs/tiles/old_harbor.md` (legend) | **Our own town art, the biggest visual upgrade; start as soon as 1–4 are done.** 16×16 tiles, one PNG per place, art direction from [the world design](../superpowers/specs/2026-11-30-world-and-loop-design.md#art-direction): exaggerated Lisbon + Amalfi harbor town, warm stone, peeling pastel paint, coral/terracotta roofs, laundry lines, teal water, sunset light. Contents: ground (warm cobblestone, sand, grass patches, stairs), water with shore and harbor-wall edges (a full edge/corner set), pier planks; building kit (pastel walls in 4 colours, terracotta roofs, doors, windows with shutters, balconies, awnings, laundry lines); props (street lamps, benches, crates, nets, rowing boats, café tables with umbrellas, planters, a fish stall); landmarks as multi-tile pieces: the lighthouse, Samantha's pink bistro, the harbor chapel, the fish market, The Peachy Post office, Maya's run-down flat building. Optional: 4-frame water shimmer. The legend lists each tile's index, what it is, and whether it should block movement (`collides`). Don't add the `tilesets` key to `assets.json`: the lead adds it with the first map that uses the tiles | `harbor_placeholder` tiles |
| 7 | `public/assets/tilesets/neon_mile.png` + legend | Same kit for Neon Mile at night: Miami Vice / South Beach, magenta and cyan neon signs (club, karaoke, casino, Stasia's tattoo parlour, diner), wet street reflections, palm trees, art-deco facades | — (new place, Phase C) |

## Acceptance checks (run these yourself)

1. `npm run check` passes (it validates sprite layouts, frame counts and every asset path).
2. `npm run dev`, play title → intro → town → talk to Samantha → shoot → reveal: your art shows everywhere it should and nothing falls back to placeholder.
3. Screenshot each deliverable in-game and put it in `docs/reference/art-review/` for Max.

## Open questions (default if nobody answers)

- Samantha's hair colour: default **auburn**.
- Glorp's skin under the suit: default **lime green** (`#8FBF6A`, matches his current placeholder tint).
- Reveal backgrounds: default **pier at sunset** for all three Samantha tiers.
