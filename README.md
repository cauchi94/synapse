# synapse
Reaction and decision drills with cones — voice-called, phone-based.

## Working on it
No build step: `index.html` holds the markup and loads the files in `css/` and `js/` in order. The scripts share one scope, so a file can use anything from the files before it, and functions from later files once the page has loaded.

- **Home and the court:** `home` (your drill, Start, the move-up question), `court` (draws the 3D court, cones and the Start button on a canvas), `acting` (a drill showing itself: a card gives a cue, you run it: a ball, or a person in the drills about how you move)
- **Drills, builder, cones and setup:** `drill-data`, `drills`, `describe`, `drill-list`, `drill-setup` (a drill's page, with sets and rest), `setup-map` (where cones stand), `builder`, `cones`, `cone-settings`, `sessions`
- **How a move is done:** `figure` (the 3D person, drawn in a small WebGL program, and the table of moves `MOVE3D`), `moves` (one move close up, opened from a drill's page)
- **Interval timer:** `timer` (its page, and how it runs: a timer is a drill of kind `timer`, so Home, sessions and the pause screen treat it like any other)
- **Running a drill:** `run`, `run-control`, `voice` (plays the recorded calls in `voice/calls.bin`)
- **Steady drills:** `steady` (slow calls for older adults: the safety page, how a set runs, and where its times come from)
- **Tap tests and Progress:** `tap-test`, `results`, `charts`, `progress`
- **Shared:** `base` (helpers, pages and sheets), `controls` (sliders, toggles, picture keys), `store` (saved data), `tabs`, `settings`, `guide`, and `main` (first run and start-up)
- **Look:** the `css/` files. Colours, type, buttons and the rules behind them are at the top of `base.css`; small cue pictures are in `cue.css`, the letters of the cue screens are drawn in `js/nerve.js` (every letter a few fibres with a gap between them), the two fonts are in `fonts/` (Stack Sans, SIL Open Font License, keep `OFL.txt`; a new font file also goes in `CORE` in `sw.js`), a phone on its side is in `landscape.css`, and tablets are in `tablet.css`

### Decisions
- Saved data stays under `reactionApp` in the phone's local storage. New fields are only added: `setup[drill].sets`, `.work` and `.rest`, and `cur.try` (a level other than yours, opened from its page).
- A cue never animates. Everything touched moves on a spring, and reduced motion is respected.
- A cue can carry a second line: give it `sub`, such as `{text:'BLUE', sub:'Shuffle'}`.
- A new kind of cue needs an entry in `MODES`, a line in `ruleLine`, a case in `makeCall` and `answer`, and a picture in `poster`. The drill list and the builder then show it.
- Three extras sit on top of a cue and can be combined: `moves` (how to get there), `flip` (a second cue on the way) and `ex` (an exercise until the cue). A fourth, `burst` (First step: a cue, a burst, back by yourself, and the next cue at any moment), sets its own pace, so it goes with none of the others. `hasMoves`, `hasFlip`, `hasEx` and `hasBurst` in `drill-data` say where each makes sense. None of them can be a tap test.
- The next cue is set with `laterCall`, not `later`: it waits until the voice has finished (`talking`), for 3.5 seconds at most. The second cue of `flip` cuts the first one off on purpose.
- Hands and feet (`limbs`) has no cones and no distance, like arrows: `noCones`. Two back (`nback`) needs at least three cones, calls the cue from two ago one time in five, and starts over with two cues to watch after a pause.
- A new move to show needs an entry in `MOVE3D` (its name, one line of coaching and its poses), a line in `SHOW` and a place in `movesOf`, both in `moves`. A pose is in body heights: hips, lean, two feet, two hands; knees and elbows follow. A foot on the floor must not slide, which a test checks. Without WebGL the ball is shown instead and "See the moves" has only the words. `meetMoves` shows every move someone has not seen yet (`db.seen`) before a drill or a session starts.
- Steady drills have `slow: true` in their cfg, with `step` (seconds to get there, and again to come back), `stay` (seconds to hold) and `sit` (only done sitting). They go left and right only, never back, and a step that has begun is always finished. Keep holds at 5 to 10 s and steps at 3 s or more: they follow NHS and Otago balance exercises and stepping studies.
- `db.steady` is the switch in Settings: Home shows the three steady drills instead of the path, and Drills only those and your own. `db.seat` is sitting or standing (sitting until you choose), `db.careful` the day the safety page was last shown, `db.steadyCur` the drill on Home while the switch is on.
- Timers are in `db.timers`: `{id, name, warm, cool, rounds, brk, blocks: [{name, by, work, reps, pace, sets, rest}]}`, times in seconds. `timerSteps` turns one into the list of sets and rests that is run. In history a timer has `timer: true` and `secs`.
- In a timer a set fills the screen in ink and a rest is on the court, so the two look different from across the room.

- Calls are said by a recorded voice, matched by their text, so they start at once and work offline. Words with no recording (names people type) are said by the phone's own voice. New or changed words need a recording: add them to `tools/make-voice.py` and run it with `--add`. The tests name any that are missing. `talking()` says whether a call is still being said, whichever voice says it.

After changing a file in `js/`, `css/` or `voice/`, run `npm run stamp`. It updates the `?v=` stamps in `index.html`, so phones get the new files together with the new page.

Tests need Node and Chrome: `npm install` once, then `npm test`. GitHub also runs them on every pull request and on `main` (`.github/workflows/tests.yml`).

## Voice
The calls were made with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) by hexgrad, voice Heart (`af_heart`), Apache License 2.0. Its training data includes [Koniwa](https://github.com/koniwa/koniwa) (CC BY 3.0) and [SIWIS](https://datashare.ed.ac.uk/handle/10283/2353) (CC BY 4.0). Only the recordings are in this repository, not the model.

## Icons
The opening is in `js/brain.js`: `first` (the brain turns into the S by itself, and the S waits for you), `day` (once a day the brain gathers into the S of the app icon) and `short` (any other time, the S at once); all end by running the S into the path on Home. The clock moves half a second at most between two drawn frames, so a slow page never skips the S. With reduced motion the S takes the brain's place without moving.

One icon has one meaning, on every screen. `MEANS` in `js/base.js` says which number has which icon, and sliders pick theirs up from it by name. Numbers in a row are drawn with `parts()`.

| Icon | Means | Icon | Means |
|---|---|---|---|
| stack | sets | bolt | work |
| moon | rest, also between rounds and between drills | loop | rounds |
| up and down arrows | reps | hand | taps, and a tap test |
| clock | a length of time | stopwatch | an interval timer |
| flame | warm-up | snowflake | cool-down |
| arrows in, arrows out | shortest gap, longest gap | hourglass | get ready |
| barbell | an exercise before the cue | runner | answer by running to a cone |
| minus | take out of this list | bin | delete for good |
| cross | close | pencil | change |

The icons are from [Phosphor](https://phosphoricons.com), drawn inline in `index.html`. MIT License, Copyright (c) 2023 Phosphor Icons. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
