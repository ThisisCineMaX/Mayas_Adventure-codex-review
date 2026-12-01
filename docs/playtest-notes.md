# Prototype playtest notes

Nov 30, 2026 · roadmap step 1 (prototype)

These notes come from automated play, not from people. A browser bot played the real game, and a simulation ran 20,000 shots per player type through the game's own scoring code. That shows whether the numbers do what we want. It can't tell whether the shoot is *fun*. That needs a human. The first thing to do with this build is to play it yourself and have 2–3 friends play it.

## Final numbers (`src/data/shoots/samantha_hot_buns.json`)

| Knob | Before | After | Why |
| --- | --- | --- | --- |
| `subject.path` (feet) | y 170–200 | y 290–312 | Samantha now stands on the pier instead of floating in the sky; her head and cue stayed off-screen before |
| `viewfinder.widths` | 360 / 260 / 180 | 420 / 330 / 240 | Her face can only sit on a thirds line with her feet still in frame if the frame is ≥ 207 px tall |
| `framing.idealFill` | 0.40 | 0.17 | Matches a full-body shot in the medium frame |
| `pose` | weight 3, 900–1400 ms | weight 2, 600–900 ms | It was on screen 58% of the time, so random timing still got 3★ |
| `fidget` | weight 2, quality 0.5 | weight 4, quality 0.4, 700–1200 ms | Now the "default" state: decent, never great |
| `thresholds.three` | 0.82 | 0.85 | 3★ needs good framing *and* the pose |

## Results

**Simulation (20,000 shots each, final numbers):**

| Player | 1★ | 2★ | 3★ | Avg framing |
| --- | --- | --- | --- | --- |
| Careless (subject roughly in frame, random timing) | 79% | 19% | 2% | 0.52 |
| Frames well, random timing | 14% | 61% | 24% | 0.96 |
| Frames well and catches the pose | 0% | 0% | 100% | 0.96 |

With the old numbers, 3★ was close to impossible even with perfect play (8%), because the subject stood too high for any frame to fit her.

**Browser bot, 5 runs × 3 shots.** It moves the viewfinder with the keys, waits for "♥ SMOLDER ♥" and presses Space after a 250 ms human reaction delay:

| Run | Shots | Best |
| --- | --- | --- |
| 1 | 3★, 1★ (blink), 3★ | 3★ |
| 2 | 3★, 1★ (blink), 3★ | 3★ |
| 3 | 3★, 3★, 2★ (fidget) | 3★ |
| 4 | 3★, 1★ (blink), 3★ | 3★ |
| 5 | 3★, 3★, 3★ | 3★ |

- **Felt unfair:** 4 of 15 shots. The cue was on screen when the bot decided, but the pose ended during its 250 ms reaction.
- **Cue readable in time:** mostly. The text is big and pops in, but a 600–900 ms window minus reaction time is tight, and nothing warns you a pose is about to end.
- No errors in the console in any run. (The bot never took a miss. The final code review found that a perfectly timed miss could outrank a real 1★ shot and lower the stored result; that is now fixed, and a miss always scores 0.)

## What works

- **The loop holds together.** You talk, she says yes on screen, the shoot starts, you get stars and a Glorp review, and you're back in town where you stood. A retake goes through the same dialogue.
- **Scoring is legible.** After each shot, the FRAMING and TIMING bars tell you which half you got wrong.
- **The cue text is the joke and the mechanic at once.** "ACHOO! \*flour cloud\*" costing you a shot reads as funny, not punishing.
- **Tone lives entirely in data.** Every line, cue and review can be rewritten without touching code.

## What doesn't (yet)

- **Too easy for a skilled player:** the best of 3 shots was 3★ in all 5 runs. With 3 shots and a forgiving best-shot rule, there's no tension after the first good shot.
- **Framing is a one-time puzzle.** Samantha only drifts during fidgets (40 px/s). Once lined up, the frame rarely needs touching, so the shoot turns into "wait for the cue, press Space".
- **Timing is reaction, not prediction.** Poses switch with no tell, so the skill is reflex, and a late press feels like bad luck rather than a mistake.
- Placeholder art carries none of the comedy. The baguette is a brown rectangle.

## Is the shoot fun?

Promising, but not yet. The structure works: framing and timing are both visible and both matter, and the reviews land as jokes. Right now, though, it's mostly a waiting game with a reflex check at the end, and a competent player gets 3★ every time. That doesn't prove the idea; it shows the mechanic needs more going on before people play it. The three changes that would help most, as input for the systems stage:

1. **Telegraph every pose.** Give each pose a short wind-up cue ("\*inhales\*" before SMOLDER, "\*nose twitches\*" before ACHOO) that is data in `poses`. Timing becomes reading and predicting her, not reflex, and missed shots feel earned.
2. **Make framing keep moving.** Let her walk and turn during more poses. Add per-pose "dream framing" (e.g. a side pose wants lead room, a close-up pose wants the tightest zoom), so the right frame changes through the shoot.
3. **Add bonus details and pressure.** Add a photobombing seagull or pigeon worth a bonus (already in the concept), a pose that only happens once per shoot, and a reason not to burn shots early: fewer shots, or Mr. Glorp paying more for a first-shot 3★.

---

# Phase A, "The Hook" (Nov 30, 2026)

Automated play only (a headless browser running the real game), so this checks that everything works, not whether it's fun. That part is Max and friends.

## The loop a new player now gets

1. **Title:** name, tagline ("A tasteful study of the human body. Allegedly."), Maya standing big in the corner.
2. **Age gate:** 18+ question; "No" shows a Glorp joke and stops there; "Yes" is remembered.
3. **Intro:** Maya's flat, an eviction notice, Mr. Glorp knocks and hires her ("Yes is the whole science"). 15 lines, can be mashed through, never replays once seen.
4. **Town:** money and "Tab: album" in the corner; walk to Samantha.
5. **Shoot:** Samantha now telegraphs her poses ("*licks lips*" before ♥ SMOLDER ♥, "*nose twitches*" before ACHOO!).
6. **Reveal:** the polaroid slides up white and develops over 2.6 s; mashing Space shakes it and speeds it up; stars pop, Glorp types his review, the pay counts up. Mashing during that part now fast-forwards it (×4) instead of feeling frozen.
7. **Album (Tab):** Samantha's page fills with the photo; the Countess and Coach Dana are silhouettes with teasers.
8. **Sound everywhere:** shutter, stars, cash register, blips at each speaker's own pitch; M mutes in any scene with a "Sound on/off" toast.

## Numbers from the runs

| Moment | Time |
| --- | --- |
| Reveal: polaroid slides in | 0.36 s |
| Develop untouched / mashing | 2.6 s / ~1.2 s |
| Stars → review → pay, untouched / mashing | ~5.0 s / ~1.35 s |
| Full new-player run (title → album) | no errors, 3★ paid $200 once, quest done |

## What to watch when friends play

- **Does the intro land?** It's the first joke anyone hears. Is it funny, or is it a wall of text before the game starts?
- **Do people read the wind-up cues** and wait for SMOLDER, or just mash the shutter?
- **The reveal:** do they shake the polaroid without being told twice? Do they want to see the next tier (the reason to retake)?
- **Album:** do the locked pages make anyone ask "how do I get the Countess?" Right now the answer is "you can't yet" (Phase B).
- **Heat level:** the writing is cheeky, not filthy. Note any line that should go further. That's the tone pass Max reserved.
- **Sound:** blips too loud or annoying? Shutter satisfying? (Nobody has heard it yet; the test browser has no ears.)

## Known gaps (on purpose, for later phases)

- No save: a reload restarts the game and replays the intro.
- Only Samantha can be shot; the Countess and Coach Dana are album teasers.
- Placeholder art for Samantha, Glorp, portraits, the photos and the town tiles (Codex and the itch.io tileset pack replace them).

# Phase B "The Loop" (Dec 1, 2026)

Plan: [docs/superpowers/plans/2026-11-30-phase-b-the-loop.md](superpowers/plans/2026-11-30-phase-b-the-loop.md). Branch `phase-b`.

## What a new player gets now

1. **Title:** New game, or Continue when a save loads. The game saves itself on doors, sleep, shoots, after every conversation and every menu.
2. **Old Harbor, 3×3 screens:** the square with the fountain, the waterfront, the pier, the lighthouse spit. Doors into Maya's flat (bed, corkboard), Samantha's bistro and The Peachy Post (Glorp's desk). Bright placeholder blocks until Codex's tiles arrive.
3. **The truffle chain:** Samantha wants the rival chef's truffle (Gérard) in her cover shot → Odette trades it for a lost love letter → Pam the postwoman trades the letter for a coffee → Kiki's kiosk sells coffee (or puts it on Maya's tab when she's broke). Truffle to Samantha, +1 heart, she agrees, the shoot.
4. **Glorp's contract:** the Old Harbor set. Bonus $150 and the Neon Mile wristband (a Phase C tease).
5. **Bag (I):** gifts to whoever Maya faces (Space twice to confirm). Loved / liked / hated per character; hearts show after their name.
6. **Scandal board (J or the corkboard):** contract and quest cards; H buys a stronger hint for $10.
7. **Days and rent:** sleep in Maya's bed. $150 rent every 7 days; when broke, Mrs. Pfennig nags and the debt waits.

## Automated playtest (Playwright, whole loop)

No console or page errors. Passed: kiosk, board and hint, the chain, the truffle-gift refusal, a 3★ shoot (+$200), Glorp's bonus (+$150) and wristband, rent on day 8, Continue after reload. Fixed after the run: lost progress since the last door, door spawns 8 px off-centre (stuck walking straight in), Continue on a corrupt save, a sleep message that always said "broke", the landlady "taking" $0, silent second H, accidental gifts.

## What to watch when friends play

- **Do they find the chain without help?** Where do they stall: Samantha's condition, the postwoman, the rival chef? Do they open the board (J) on their own?
- **Money pressure:** $25 at the start buys a coffee and a gift, or a coffee and a hint. Does that choice feel interesting or stingy?
- **Gifts:** do people try gifts at all? Do the loved/hated reactions land as jokes?
- **Rent:** does anyone sleep long enough to meet Mrs. Pfennig's debt lines? Is weekly rent felt at all yet?
- **The map:** is 3×3 screens of placeholder blocks readable, or do people get lost? (Real tiles come with Codex.)
- **Heat level:** the new townsfolk are cheeky; mark lines that should go further for the tone pass.

## Known gaps (on purpose)

- Grace isn't in yet: she waits for Max's character sheet (`docs/characters/grace.md`).
- No clock, routines or travel yet (Phase C); Neon Mile is only teased.
- Placeholder art everywhere except Maya.
- The board shows 4 cards and the shop ~5 rows without scrolling: fine for now, needed when content grows.
