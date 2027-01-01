# synapse
Reaction and decision drills with cones — voice-called, phone-based.

## Working on it
No build step: `index.html` holds the markup and loads the files in `css/` and `js/` in order. The scripts share one scope, so a file can use anything from the files before it, and functions from later files once the page has loaded.

- **Drills, levels, builder, cones and setup:** `drill-data`, `drills`, `describe`, `train`, `sheet`, `sheet-options`, `setup-map`, `setup-page`, `builder`, `cones`, `cone-settings`, `sessions`
- **Running a drill:** `run`, `run-control`, `settings` (voice, flash, get ready)
- **Tap tests and Progress:** `tap-test`, `results`, `charts`, `progress`
- **Look and flow:** the `css/` files (colours and type in `base.css`), `guide`, `tabs`, and `main` (first run and start-up)
- **Shared:** `base` (helpers), `store` (saved data)

After changing a file in `js/` or `css/`, run `npm run stamp`. It updates the `?v=` stamps in `index.html`, so phones get the new files together with the new page.

Tests need Node and Chrome: `npm install` once, then `npm test`.
