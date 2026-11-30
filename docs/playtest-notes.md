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
