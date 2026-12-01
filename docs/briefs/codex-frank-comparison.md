# Brief for Codex — Play both games, compare, recommend

**Goal:** an honest outside look. Play our current build of Maya's Adventuretrip and the original *Frank's Adventure* Flash games, then write a comparison that tells Max and the lead what makes Frank's loop work, where ours falls short, and what to build next. You are the "second pair of eyes", not a builder: **no code or content changes** in this task.

Read first: [CLAUDE.md](../../CLAUDE.md) (what the game is, controls, content rules), [the world and loop design](../superpowers/specs/2026-11-30-world-and-loop-design.md), [docs/playtest-notes.md](../playtest-notes.md) (Phase B section).

## 1. Play our game

- Work in your own worktree on a branch `codex-review` cut from `prototype` (the main folder is where Max plays).
- `npm install` (or junction `node_modules` to the main checkout), `npm run dev`, open http://localhost:5173. In the console, `__session()` returns `{ db, state }`.
- Play a full new game like a first-time player: title, intro, find Samantha, the truffle chain (kiosk → postwoman → rival chef → Samantha), the shoot and reveal, Glorp's office, the bag (I), the scandal board (J), sleeping and rent, reload and Continue.
- Take screenshots of every screen (Playwright is fine). Note every moment you didn't know what to do, what to press or where to go, and how long each stretch took.

## 2. Play Frank's Adventure

- The original games are Flash. Run them with the Ruffle Flash emulator (ruffle.rs, browser extension or desktop) from a freely available archive copy, e.g. a Flash preservation archive. If you can't get a playable copy, use public let's-play videos or walkthroughs and say so.
- **Original IP rule:** this is research only. Never put Mausland files, art, music, names, characters or screenshots in the repo. Keep any Frank screenshots outside the repo; describe what you saw in words.
- Play at least the first game's opening up to the first two pictures. Note the same things as for ours.

## 3. What to compare (one section each, Frank vs ours, concrete)

1. **First five minutes:** how fast you know the goal, the first thing to do, and the first payoff.
2. **The world:** size, how you move between screens, how you know where you are and where things are (maps, signs, landmarks).
3. **Items:** how you get them, how you see what you carry, how you use or give them, feedback when you get one.
4. **Missions:** how you know who wants what; is there a list or log; how much guessing.
5. **Dialogue and humor:** joke density, line length, how characters are introduced, how often it made you laugh.
6. **The photo payoff:** how it's earned, how it feels, what makes you want the next one.
7. **Pacing:** minutes between payoffs; dead time (walking, reading, stuck).
8. **Visuals and readability:** character size on screen, contrast, how clearly interactables stand out, UI style.
9. **Feedback and juice:** sounds, animations, pop-ups when something happens.

## Deliverable

`docs/reviews/2026-12-01-frank-comparison.md` on your branch (plus screenshots of *our* game in `docs/reviews/compare/`), with:
- the nine sections above;
- **What Frank does better** and **what we already do better** (bullets);
- **Top 10 recommendations**, ranked by player impact, each with an estimated size (S/M/L) and whether it is code (lead), content (writer) or art (Codex);
- **Answers to Max's four questions:** do we need a **town map** screen, a **mission list**, a better **bag**, better **item** presentation, and what should each look like? Sketch each in ASCII.

Respect the content rules in CLAUDE.md in everything you write. Commit on `codex-review`; Max or the lead merges the report.
