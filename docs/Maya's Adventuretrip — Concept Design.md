# Maya's Adventuretrip — Concept Design

Nov 30, 2026 · @Max

## Vision

Maya's Adventuretrip is an absurd, adults-only comedy adventure: a broke paparazzi talks, tricks and bribes her way through a living town to collect willing nude photos of its high society for a client who is even stranger than she is.

It is a spiritual successor to Mausland's *Frank's Adventure* Flash series (2003–2006). In those games you walked a small top-down town, traded items between NPCs and collected 6–8 pictures for an odd client. We keep that skeleton and that deadpan, nothing-is-sacred humor, and rebuild everything around it with modern gameplay.

**Pitch in one line:** Pokémon Snap meets Stardew Valley, with Mario-style side levels and the tone of a bad tabloid.

**Tone:** ridiculous on purpose. Crude jokes, weird townsfolk, adult themes and real gameplay all mixed together. Nobody is taken seriously, Maya included. The comedy aims at the absurd lengths everyone goes to, never at anyone being humiliated against their will.

**Inspirations:**

- *Frank's Adventure 1–4* (Mausland): structure, humor, collect-the-set goal
- *Pokémon Snap*, *TOEM*: photography as a skill with scoring
- *Stardew Valley*: NPC routines, friendship, calendar, cozy top-down town
- *Super Mario* (Odyssey, 64, Bros.): short challenge levels, non-linear mission picking, movement that feels good
- *Eastward*, *Sea of Stars*: modern pixel art with lighting
- *WarioWare*: errands as quick minigames

## Goals, non-goals, anti-goals

**Goals**

- Funny first: every NPC, item and quest has a joke in it.
- Actually fun to play: the photo shoots, platforming and puzzles hold up even with the jokes taken out.
- A town that feels alive: routines, weather, events and reactions to what Maya has done.
- Ship a free, play-in-browser first release on itch.io, then grow from player feedback.

**Non-goals (for now)**

- Combat, levelling or RPG stats.
- Voice acting, 3D, mobile app stores, console.
- Monetization. That is decided after release #1.
- ~~A big open world. One dense district beats three empty ones.~~ Superseded Nov 30, 2026: the world is now Port Peachy with several districts and day trips, every place dense. See [the world and loop design](superpowers/specs/2026-11-30-world-and-loop-design.md), which also replaces the release #1 scope below.

**Anti-goals (a failure even if it works)**

- Any non-consensual or voyeuristic content: hidden cameras, sneaking shots, coercion. Every photo is given willingly.
- Anyone who reads as underage. All characters are clearly adults.
- The original's guesswork: players stuck with no idea what an NPC wants.
- Humor that punches at someone instead of at the absurd situation.

## Premise and characters

Maya is broke, behind on rent and one bad week from selling her camera. Then a client offers a fortune for a complete "study of the human body": tasteful-ish nude portraits of the town's most respectable citizens. The catch is that every one of them has to say yes.

**Maya (protagonist).** Freelance paparazzi, late 20s. Shameless, quick-talking, unbothered, a little lazy. She treats every absurd situation as just another Tuesday, in the spirit of Frank's apathetic reactions. She is the one making jokes, not the butt of them.

**The client (proposal).** We merge both ideas: *Mr. Glorp*, a deranged tabloid tycoon who is very obviously an alien in a rubber human suit. Nobody in town notices. He wants the photos to "study the human body" for his home planet and grades each one like a scientist. He is the quest giver, pays per photo and comments on every shot.

**The town elite (photo targets).** Each is an adult with a public image to protect, a private problem and an absurd condition for posing. Examples for the first district:

| Character | Public image | What they want before posing |
| --- | --- | --- |
| Mayor Bernadette Hollis | Family values, re-election | Her rigged giant-pumpkin contest win to stay rigged |
| Countess Ilse von Stramm | Old money, art patron | A "classical portrait" on the lighthouse, at sunset, in fog |
| Reverend Judith Oakes | Pillar of the community | Her stolen church bell back from the yacht club |
| Banker Lena Crane | Never smiles, never spends | To win a bet against her identical twin sister |
| Chef Samantha | TV cooking star, author of *Hot Buns* | A rare truffle only a runaway poodle can find |
| Coach Dana Brooks | Fitness guru | Someone to beat her rooftop parkour time |

**Townsfolk (non-targets).** Shopkeepers, a gossip, a cop who almost catches on, a rival paparazzo, Maya's landlord. They sell items, give hints, run minigames and react to Maya's growing fame.

## Core gameplay loop

&#91;embedded content: core loop · 6 steps\]

The original's loop (get a quest, trade items, collect the set) stays as the skeleton. What changes is that each step is real gameplay, and the photo shoot itself is a skill moment rather than a reward screen. Players pick which target to chase in any order, like Mario's missions, and the town's clock decides when each step is possible.

## Systems

### Photo shoot (the core mechanic)

Once a target agrees, the shoot is a short skill scene, not a reward screen. Maya sees through the viewfinder and has limited shots (3 to start).

- **Framing:** the subject inside the frame, rule of thirds, nothing cut off.
- **Timing:** subjects pose, blink, sneeze and fidget; snap at the right moment.
- **Setup:** location, time of day, weather and props the player brought. Each target has a "dream shot" that scores highest.
- **Bonus details:** a pigeon in the background, a perfectly timed wave, a cameo from another NPC.

The score is 1–3 stars. More stars mean more money from Mr. Glorp and a funnier comment. Players can retake later to improve.

**Reward tiers.** The harder the favor, the bolder the shoot. Simple favors unlock a cheeky shoot; long, complex quest chains unlock a fully detailed one. This makes the hardest quests the most rewarding and gives players a reason to finish every chain.

### Photo album (the collection)

The Pokédex of the game. One page per target, with empty silhouettes for those still missing. Each photo shows its stars, a caption and Mr. Glorp's review. Side pages hold optional "town oddities" shots (a cat on a roof, a UFO sighting). In SFW mode, photos render censored.

### Camera upgrades (progression)

Bought with photo money. Each upgrade unlocks new shots *and* new places, Metroidvania style.

| Upgrade | Shoots | Opens |
| --- | --- | --- |
| Zoom lens | Far-away details | Shots across the harbor |
| Flash | Night and indoor shots | The club and the cellar |
| Tripod | Self-timer, longer poses | Group shots |
| Waterproof case | Rain and underwater | The beach cove |
| Drone | Aerial angles | Rooftops and the yacht deck |

### Friendship

Stardew-style hearts with each named NPC, from 0 to 5. Hearts rise through finished favors, gifts they like and chatting during their routine. Hearts gate harder, funnier requests and better shoot locations. A target poses only after their quest chain *and* a minimum heart level, so it never feels transactional.

### Scandal board (journal and hints)

A corkboard in Maya's flat with red string between photos and notes. Each lead is a card: who, what they hinted at, where they were last seen. Cards update as Maya learns more. An optional hint button costs a little money and gives a nudge, never the full answer. This fixes the original's biggest flaw.

### NPC routines

Every named NPC has a daily schedule per weekday: where they are, what they do, and who they meet. Some quests only work at a certain place and time ("the Countess paints on the pier on Thursday mornings"). Routines also shift with weather and events.

### Dynamic town

- **Clock and calendar:** about 12 real minutes per in-game day, a 7-day week and day/night lighting. Maya sleeps to skip ahead.
- **Weather:** sun, rain, fog and heatwave. Each changes routines, which shots are possible and the light of photos.
- **Events:** one-off happenings like the pumpkin festival, a blackout, a parade or a yacht party. They open limited-time quests.
- **Notoriety:** each published photo makes Maya more famous. Gossip changes, some NPCs get warier and some want in.

### Platformer sidequests

Some quests drop Maya into a short side-scrolling level, 1–3 minutes long and Mario-inspired: chasing the runaway poodle over rooftops, escaping the yacht party, climbing the clock tower, a parkour race against Coach Brooks. Each has a star goal (finish, collect 3 film rolls, beat the time). Movement is tight: variable jump, coyote time, wall jump unlocked later.

### Minigames

WarioWare-style bursts of 10–30 seconds that replace plain clicking: haggling (a timing meter), fishing, crossing the road between cars (a nod to the original), lock picking a jammed door, flirting your way past a bouncer (a dialogue rhythm game).

### Economy

Money comes from photos (by star rating), side jobs and selling stuff. It goes on camera upgrades, items for quest chains, gifts, rent and hints. Rent is due every in-game week as light pressure, with no game over: a missed payment means the landlord nags and a funny penalty.

## First release scope

Release #1 is a vertical slice: one district, every core system working, about 60–90 minutes of play, free in the browser on itch.io.

**The district: Old Harbor.** Roughly a 3×3-screen area: the town square, the harbor and pier, the lighthouse, the yacht club, a few shops, Maya's flat and rooftops connecting it all.

**In scope**

- 6 photo targets (the table above), each with a quest chain of 3–5 steps
- 8–10 townsfolk with routines, shops or hints
- 2 platformer sidequests (the poodle chase, the parkour race)
- 3 minigames (haggling, crossing the road, fishing)
- Photo shoot system and album
- 3 camera upgrades (zoom, flash, tripod)
- Friendship hearts, scandal board and hint button
- Clock, 7-day calendar, day/night, 2 weather types (sun, rain), 1 event (pumpkin festival)
- Save and load (browser storage), SFW toggle, age gate, keyboard and gamepad

**Out of scope for #1:** more districts, the drone and waterproof upgrades, fog and heatwave, notoriety effects beyond gossip lines, music beyond 3–4 loops, achievements.

**Done means:** a new player can finish all 6 photos without a walkthrough, and playtesters laugh at least once per quest chain.

## Look, feel and audio

**Art direction.** Modern pixel art in the style of *Eastward* or *Sea of Stars*: 16×16 tiles, 32×48-ish characters, a rich palette, with dynamic lights (street lamps, the lighthouse beam, window glow), soft shadows, particles and day/night color grading. A top-down ¾ view in town and side view in platformer levels, sharing one palette. Faces show in dialogue portraits with 3–4 expressions each.

**Art sources.** Character art (Maya, the targets, portraits and photo-shoot art) comes from human artists and AI artists. Maya's sprite and portraits are based on the existing Maya model. Tiles and background townsfolk start from one consistent pixel-art asset pack from itch.io. Never mix packs or styles with different pixel sizes or palettes. A short style guide (palette, pixel size, proportions, line weight) keeps artists and AI output consistent.

**Game feel ("juice").** Squash and stretch on Maya, dust puffs, screen shake on big moments, a satisfying shutter sound with a white flash and the photo developing into the album, bouncy UI, snappy dialogue text with per-character blips.

**Audio.** 3–4 music loops for release #1 (town by day, town by night, platformer, shoot) and lots of short comedic sound effects. Free or cheap sources: itch.io sound packs, freesound.org, or a commissioned composer later.

## Technical approach

Phaser + TypeScript in the browser, built in VS Code with Claude Code and Codex. Every part of the game is a plain text file the agents can read and change.

| Part | Choice |
| --- | --- |
| Engine | Phaser (latest stable), TypeScript, Vite for dev server and build |
| Maps | Tiled editor, exported as JSON; collision, spawn points and photo spots as object layers |
| Content | Data files (JSON or TS) for NPCs, routines, dialogue, quests, items, shoots |
| Physics | Arcade physics: top-down movement in town, gravity in platformer scenes |
| Lighting | Phaser's 2D light pipeline plus a color-grade overlay for time of day |
| Saves | Browser localStorage, with export/import of a save file |
| Release | Static HTML5 build zipped and uploaded to itch.io as a browser game |

**Data-driven content is the key rule.** Adding an NPC, a quest step or a line of dialogue should mean editing a data file, not engine code. A quest is a list of steps with conditions (has item, time of day, weather, hearts) and effects (give item, add hearts, unlock shoot). This keeps the codebase small and lets the agents produce content fast.

**Scenes:** Boot → Title/age gate → Town (top-down) ↔ Interior ↔ Platformer level ↔ Photo shoot ↔ Minigame, with a UI overlay scene for the clock, dialogue, album and scandal board.

**Working with the agents:** keep a short `CLAUDE.md`/`AGENTS.md` in the repo with the architecture, data formats and style rules, so both agents stay consistent. Work in small, playable steps, and commit to git after each one.

## Content rules and platform constraints

The game stays clear of the themes itch.io and its payment processors refuse, so it can stay listed and later be sold.

- **Consent always.** Every photo is given willingly, in exchange for a favor. No hidden cameras, sneaking, blackmail or coercion, not even as a joke. itch.io's adult policy (updated 2025) lists non-consensual content and voyeur/hidden-cam content among the themes it cannot sell. ([PC Gamer](https://www.pcgamer.com/games/itch-io-releases-list-of-the-adult-content-you-cant-put-on-its-store-anymore-after-anti-nsfw-crackdown-including-stuff-thats-not-illegal-but-just-icky/))
- **Adults only.** Every character is clearly an adult in look, role and writing. No school settings and no "young-looking" framing.
- **Nudity tiers, no sex acts.** Simple favors earn cheeky, comedic nudity; the most complex quest chains earn fully detailed nude portraits. Still portraits only, no sex acts. That keeps the game a comedy and avoids the riskier "designed for sexual gratification" category that Stripe stopped processing on itch.io. ([Engadget](https://www.engadget.com/gaming/pc/itchio-starts-reindexing-free-nsfw-content-152431716.html))
- **Age gate** on launch, and the itch.io page marked as adult content in its settings.
- **SFW toggle.** Censor bars or comic objects (a pigeon, a baguette, a well-placed sign) replace nudity. This enables clips for TikTok, YouTube and Reddit, and a possible all-ages version later.
- **Original IP.** No Mausland names, characters, art or music. Inspired by, not copied from.

**Real-person references.** If Maya or any other character is based on a real person, that person must be 18+ and give signed, written consent to being depicted nude in the game. Keep the release on file. **AI art** is marked in itch.io's AI-disclosure setting on the game page.

Release #1 is free, and free adult content is listed on itch.io again. Selling it later means re-checking the policy of whichever payment processor is linked to the account at that time.

## Decisions, open questions and roadmap

**Approaches considered (engine)**

| Option | Strength | Trade-off | Verdict |
| --- | --- | --- | --- |
| Phaser + TypeScript | All code and data in files, so the agents are strongest; instant browser testing; play-in-browser on itch.io | No visual editor; lighting takes manual work | **Chosen** |
| Godot 4 | Great 2D editor, free, web export | Much of the game lives in editor scene files that agents edit less reliably | Good if you want to learn an engine |
| Unity | Powerful, huge ecosystem | Heavy for 2D top-down; harder for agents; large, slow web builds | Skipped |

**Decided:** Maya, a female paparazzi, as protagonist. Photos given willingly in exchange for favors. Free browser release on itch.io first. Phaser + TypeScript in VS Code with Claude Code and Codex. Release #1 is one district with 6 targets.

**My calls, open to change:** Mr. Glorp as the merged alien/tycoon client; the six example targets; Old Harbor as the first district; tiered nudity tied to quest difficulty; 12-minute days; rent with no game over; asset packs for tiles and townsfolk.

**Open questions**

- [x] How explicit is the uncensored art?

  Tiered: cheeky nudity for simple favors, fully detailed nudity for the most complex quest chains.
- [x] Who makes the character art?

  Human artists and AI artists, based on the existing Maya model.
- [x] Language for release #1?

  English only.
- [ ] Turn the Maya base image (a created character design, not a real person) and her outfit into a walking sprite sheet.

**Roadmap**

1. **Prototype (1–2 weeks):** Maya walking around one screen, talking to one NPC, one photo shoot that scores. Is the shoot fun?
2. **Systems (3–6 weeks):** clock, routines, quests from data, album, scandal board, saves, one platformer level.
3. **Content (4–6 weeks):** all of Old Harbor, 6 targets, minigames, art and sound pass.
4. **Polish and release:** playtests with 5–10 people, fix confusion points, itch.io page, trailer and SFW clips.
5. **After release:** read the feedback, then decide on new districts, Steam and monetization.
