# Maya's Adventuretrip — World and Loop Design (DRAFT)

Nov 30, 2026 · Lead, from Max's direction · **Status: approved by Max (Nov 30, 2026); open questions answered at the end**

## Why this doc

Phase A proved the hook: talk, agree, shoot, reveal, album. Max wants the next step to go big: a vibrant, real-feeling city plus places you travel to, prettier and deeper than *Frank's Adventure*. This doc sets the world, the gameplay loop that fills it, and the order we build it in. It replaces the concept doc's "one district only" non-goal with **big world, every place dense**: many places, but none of them empty filler.

Everything marked *(lead call)* is my proposal and open to change. Questions only Max can answer are at the end.

## Goals, non-goals, anti-goals

**Goals**
- A city that feels alive and gorgeous: every street has colour, people doing things, and a joke.
- Several places to travel to, each with its own look, cast and mood.
- The Frank's Adventure loop (swap items, collect the set for the odd client), made deeper: routines, hearts, money, skill shoots, hints.
- Built so content scales: a new place or character is data plus art, never new code.

**Non-goals**
- An open world you can walk across without loading. Places are separate maps joined by exits and travel.
- Combat, levelling, RPG stats. (Concept doc, unchanged.)

**Anti-goals**
- Empty places. A place ships only when it has its targets, townsfolk and jokes.
- Guesswork. A player never stands around with no idea what anyone wants (scandal board, hints).
- Everything in the content rules: consent on screen, clearly adult, no sex acts, original IP.

## The world *(lead call: names are working titles)*

**Port Peachy** is a sunny, slightly corrupt coastal city where everyone has a secret and a public image to protect. Mr. Glorp owns the city's tabloid, **The Peachy Post**, and its office sits right in the middle of Old Harbor. Around the city, a bus line, a ferry and a cable car reach the day-trip places.

### City districts

| District | Mood and colours | Signature spots | Targets (concept doc and slots) |
| --- | --- | --- | --- |
| **Old Harbor** (start) | Warm sunset, teal water, coral roofs, gulls | Pier, lighthouse, fish market, Samantha's pink bistro, harbor chapel, Maya's flat, The Peachy Post office | Chef Samantha, Grace (Max's character), Countess Ilse (lighthouse), Reverend Judith (chapel) |
| **Neon Mile** (night) | Magenta and cyan neon on purple dark, wet streets | Nightclub, karaoke bar, casino, Stasia's tattoo parlour, all-night diner, rooftops | Stasia, tattoo artist (Max's character), +2–3 slots (DJ, croupier, burlesque star?) |
| **Gilded Heights** | White marble, gold, perfect lawns, fountains | Town hall, bank, museum, country club, mansions | Mayor Bernadette Hollis, Banker Lena Crane (and her twin), +1–2 slots |
| **Sunset Strip** | Hot pink, orange, turquoise, Miami beach | Boardwalk, beach, surf shop, open-air gym, the cove | Coach Dana Brooks, +2–3 slots (lifeguard captain, surf instructor?) |

### Day-trip places

| Place | Getting there | Mood | Hook |
| --- | --- | --- | --- |
| **Mosswick** | Bus | Lush green farm village, giant orange pumpkins | The rigged giant-pumpkin contest (the Mayor's favour), the annual festival. First to cut or push to a later update if needed. |
| **Steamy Peaks** | Cable car | Snow, cedar red, hot-spring steam | Mountain spa village, a sauna feud, a yeti rumour |
| **Isla Fiasco** | Ferry | Lime jungle, volcanic red, turquoise sea | Island resort, a volcano tour, needs the waterproof case |
| **Glorp's mothership** | Secret, endgame | Chrome, slime green, flashing lights | Where the photos actually go. The finale. |

Each district is about a 3×3-screen map plus interiors. Each day-trip place is about 2×2 screens. Targets per place: 3–5. Over the whole game that is roughly 25–30 targets; release #1 ships a slice of it (see "Build order").

### How places open up (the progression spine)

1. Old Harbor is open from the start.
2. **Glorp's contracts:** a photo set per place. Finishing a set pays a bonus and Glorp hands over the way to the next place (a bus pass, a club wristband, a ferry ticket).
3. **Camera upgrades** open spots inside places, Metroidvania style (from the concept doc): Flash for Neon Mile interiors at night, Zoom for shots across the harbor, the waterproof case for Isla Fiasco and the cove.
4. **Hearts** open harder favours and the boldest shoots (nudity tiers follow quest difficulty, as in the concept doc).

## The gameplay loop

One target's arc is the unit everything is built from:

```
hear about her (gossip, Glorp's contract, scandal board)
  → meet her: she has a public image and an absurd condition for posing
  → the favour: a chain of 2–5 steps through townsfolk, items, places and times of day
  → she agrees on screen
  → the shoot (skill: framing, timing; her dream shot scores best)
  → the reveal, Glorp's review, money
  → album page filled; hearts and gossip change; new leads appear
```

**Example chain (Samantha, Old Harbor):** Samantha only poses with the rival bistro's secret truffle in the shot. The rival trades the truffle for a love letter that went astray. The postwoman hands it over for a coffee, but only in the morning before her round. Maya buys the coffee at the kiosk. That makes 4 townsfolk, 3 items, 1 time condition and 1 money sink, and every step is a joke.

### Systems the loop needs

| System | Rules *(lead call where not in the concept doc)* |
| --- | --- |
| **Items** | `src/data/items/<id>.json`: name, icon, funny description, optional buy and sell price, `key: true` for quest items that can't be sold. |
| **Inventory** | A bag screen (I key), counts per item. No weight limit. |
| **Giving** | A dialogue choice "Give the truffle" appears only while Maya has it (`hasItem`); choosing it applies `takeItem`. The player never guesses which item to use. |
| **Gifts and hearts** | Hearts 0–5 per named NPC (100 points each). +1 heart for a finished favour; gifts are loved / liked / hated per NPC (+40 / +15 / −20 points, once per day); chatting gives +5 once per day. Targets list a minimum heart level next to their favour. |
| **Shops** | `openShop` effect from dialogue. Shop file: stock, prices. Buy, and later sell. |
| **Money** | In: shoot pay (exists), contract bonuses, selling, side jobs. Out: items, gifts, travel, hints, rent, camera upgrades. |
| **Rent** | Due weekly. No game over: the landlord nags and a funny penalty follows. |
| **Glorp's office** | Contracts per place (which targets are wanted), set bonuses, the next ticket out. Glorp's reviews already exist. |
| **Scandal board** | A corkboard in Maya's flat, also on a key: one card per lead (who, what she hinted at, where she was last seen) from quest `hint` text. The hint button costs money and gives a nudge, never the answer. |
| **Clock and calendar** | About 12 real minutes per day, a 7-day week, day and night colour grade. Maya sleeps to skip time. Travel costs time. |
| **Routines** | Per NPC and weekday: which place, which spot, from–to. Quests can need a place and a time. |
| **Places and travel** | Each place is a Tiled map. Exits (map edges, doors) join places and interiors; bus, ferry and cable-car stops open a travel menu (destination, price, time). |
| **World map** | A colourful illustrated map of Port Peachy and the day trips, with places not yet unlocked shown as teases. |
| **Saving** | Autosave to browser storage on every place change and after shoots. Export and import a save file. |

Already built in Phase A: dialogue with conditions and effects, quests, the shoot with scoring and the reveal, money, the album, sound, the title and age gate.

### Content per target (what a writer or Max fills in)

Character sheet (`docs/characters/<name>.md`), turned into JSON:
- name, job, place, look (reference image), personality, how she talks
- public image vs. private problem, and the absurd condition for posing
- the favour chain (who and what is involved)
- the shoot: setting, prop that covers her (cheeky tier) or none (top tier), 2 good poses and 2 bad ones, her dream shot
- Glorp's four reviews (0–3 stars), album teaser
- routine: where she is when; gifts loved, liked, hated

## Art direction

**Max's direction:** an exaggerated Mediterranean + Miami hybrid. Warm stone, peeling paint, laundry lines, neon bleeding into the water at night. Old Harbor is a little Lisbon and Amalfi Coast; Neon Mile and Sunset Strip are pure Miami Vice / South Beach energy.

- Our own town art, no bought tileset: Codex draws tiles and landmark buildings in Maya's palette and pixel size, so every place is one consistent style.
- Each place gets a **colour script** (the mood column above) so it's recognisable from one screenshot.
- Life on the streets: ambient townsfolk walking, gulls, laundry lines, steam, neon flicker, waves.
- Lighting and colour grade for time of day; lamps, windows and neon glow at night.
- Until Codex's tiles land, maps are built with bright placeholder blocks so gameplay never waits for art.

Cost: a full tileset per place is the biggest piece of work in the project. Codex should start on Old Harbor right away and stay one place ahead of the code.

## Architecture changes (for the planner)

- `src/data/places/<id>.json`: map key, display name, colour grade, music, exits, travel stops, unlock condition.
- Tiled object layer `entities` gains `exit` (rect → place + spawn), `door` (→ interior), `travel` (stop id), `spot` (named point that routines refer to).
- Assets load per place (a shared core in Boot, each place's pack on entry), so the browser download stays small as the world grows.
- `GameState` gains `place`, `position`, `inventory`, `hearts`, `clock`, `contracts`; it stays plain JSON for saves.
- New pure systems, each tested: inventory, hearts, shop, clock, routines, travel, contracts, save migration.
- New conditions: `hasItem`, `hearts`, `timeOfDay`, `weekday`, `place`. New effects: `giveItem`, `takeItem`, `addHearts`, `openShop`, `unlockPlace`.

## Build order *(lead call)*

| Phase | What | Playable result |
| --- | --- | --- |
| **B — The Loop** | Items, inventory, giving, shops, hearts, scandal board, Glorp's office with the Old Harbor contract, rent, saving. Old Harbor grows to 3×3 screens with exits and 2–3 interiors (bistro, Maya's flat, Glorp's office). Samantha's full truffle chain, Grace as the second Old Harbor target, 3–4 townsfolk. | A full Frank-style chain ending in a shoot, with saving |
| **C — The City Breathes** | Clock, calendar, day/night grade, routines, travel stops and the world map. Neon Mile opens as the second place (night, needs the Flash upgrade). Camera upgrades. | Two places, a day cycle, people who move around |
| **D — Make It Gorgeous** | Codex's Old Harbor and Neon Mile tiles swapped in, lighting, particles, ambient life, music loops, screen transitions. *(Codex starts the tiles at Phase B, so D is mostly integration.)* | Screenshots that sell the game |
| **E — Release #1** | All Old Harbor and Neon Mile targets (about 8), 1 platformer level, 2–3 minigames, polish from playtests, itch.io page. | 90–120 minutes of play |
| Later | Gilded Heights, Sunset Strip, then the day trips, one place per update, and the mothership finale. | The world fills up |

Release #1 is bigger than the concept doc's one-district slice, but it still ships before the whole world exists. The architecture is ready for every place from Phase B on.

## Decisions (Max, Nov 30, 2026)

1. **City vibe:** exaggerated Mediterranean + Miami hybrid (see Art direction).
2. **Name:** Port Peachy (working title). Glorp's tabloid is The Peachy Post.
3. **Max's characters:** Grace is the second Old Harbor target; Stasia is the Neon Mile tattoo artist.
4. **Places:** the lists above. Mosswick is the first to cut or delay; Isla Fiasco and Steamy Peaks have the strongest visual and comedy potential.
5. **Release #1:** Old Harbor + Neon Mile.

Still open (no default needed yet): Grace's favour chain and shoot, Stasia's, and the other Neon Mile targets. These come from Max's character sheets.
