# synapse
Reaction and decision drills with cones — voice-called, phone-based.

## Working on it
No build step: `index.html` holds the markup and loads the files in `css/` and `js/` in order. The scripts share one scope, so a file can use anything from the files before it, and functions from later files once the page has loaded.

- **Home and the court:** `home` (your drill, Start, the move-up question), `court` (draws the 3D court, cones and the Start button on a canvas), `acting` (a drill showing itself: a card gives a cue, the ball runs it)
- **Drills, builder, cones and setup:** `drill-data`, `drills`, `describe`, `drill-list`, `drill-setup` (a drill's page, with sets and rest), `setup-map` (where cones stand), `builder`, `cones`, `cone-settings`, `sessions`
- **Interval timer:** `timer` (its page, and how it runs: a timer is a drill of kind `timer`, so Home, sessions and the pause screen treat it like any other)
- **Steady drills:** `steady` (slow calls for older adults: the safety page, how a set runs, and where its times come from)
- **Running a drill:** `run`, `run-control`
- **Tap tests and Progress:** `tap-test`, `results`, `charts`, `progress`
- **Shared:** `base` (helpers, pages and sheets), `controls` (sliders, toggles, picture keys), `store` (saved data), `tabs`, `settings`, `guide`, and `main` (first run and start-up)
- **Look:** the `css/` files. Colours, type, buttons and the rules behind them are at the top of `base.css`; small cue pictures are in `cue.css`, a phone on its side is in `landscape.css`, and tablets are in `tablet.css`

### Decisions
- Saved data stays under `reactionApp` in the phone's local storage. New fields are only added: `setup[drill].sets`, `.work` and `.rest`, and `cur.try` (a level other than yours, opened from its page).
- A cue never animates. Everything touched moves on a spring, and reduced motion is respected.
- A cue can carry a second line: give it `sub`, such as `{text:'BLUE', sub:'Shuffle'}`.
- A new kind of cue needs an entry in `MODES`, a line in `ruleLine`, a case in `makeCall` and `answer`, and a picture in `poster`. The drill list and the builder then show it.
- Three extras sit on top of a cue and can be combined: `moves` (how to get there), `flip` (a second cue on the way) and `ex` (an exercise until the cue). `hasMoves`, `hasFlip` and `hasEx` in `drill-data` say where each makes sense. None of them can be a tap test.
- Timers are in `db.timers`: `{id, name, warm, cool, rounds, brk, blocks: [{name, by, work, reps, pace, sets, rest}]}`, times in seconds. `timerSteps` turns one into the list of sets and rests that is run. In history a timer has `timer: true` and `secs`.
- Steady drills have `slow: true` in their cfg, with `step` (seconds to get there, and again to come back), `stay` (seconds to hold) and `sit` (only done sitting). They go left and right only, never back, and a step that has begun is always finished. Keep holds at 5 to 10 s and steps at 3 s or more: they follow NHS and Otago balance exercises and stepping studies.
- `db.steady` is the switch in Settings: Home and Drills then show only steady drills and your own. `db.seat` is sitting or standing (sitting until you choose), `db.careful` the day the safety page was last shown, `db.steadyCur` the drill on Home while the switch is on.
- In a timer a set fills the screen in ink and a rest is on the court, so the two look different from across the room.

After changing a file in `js/` or `css/`, run `npm run stamp`. It updates the `?v=` stamps in `index.html`, so phones get the new files together with the new page.

Tests need Node and Chrome: `npm install` once, then `npm test`. GitHub also runs them on every pull request and on `main` (`.github/workflows/tests.yml`).

## Icons
The icons are from [Phosphor](https://phosphoricons.com), drawn inline in `index.html`. MIT License, Copyright (c) 2023 Phosphor Icons. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
