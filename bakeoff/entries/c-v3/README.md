# tengmesk.com homepage, v3

Static HTML, CSS and a little JavaScript. One Node script assembles it. No framework, no bundler.

## Run it
```bash
npm install          # js-yaml, the only dependency
npm run build        # writes out/
npm run serve        # builds, then serves out/ at http://localhost:8080
npm test             # the date logic behind the city tracker
```
`out/` is the whole site. Every asset path is relative, so it can sit at a domain root or in any subfolder.

## Where things are
| Path | What |
|---|---|
| `src/index.html` | All the copy and markup |
| `src/styles.css` | All the styling; colours and spacing are variables at the top |
| `src/main.js` | Tracker behaviour, phone menu, the table |
| `src/whereabouts.js` | Works out today's city from the dates (used by the build and the browser) |
| `src/tracker-view.js` | The tracker panel's HTML |
| `src/img/`, `src/fonts/`, `src/logos/` | Prepared assets, all self-hosted |
| `scripts/build.mjs` | The build. Stops on a missing file, an absolute path or a name starting with `_`, and leaves unused files out |

## Weekly city update
Edit `assets/whereabouts.yaml` in the repo root as now, then rebuild and deploy. If this folder is moved out of the repo, the build reads `data/whereabouts.yaml` instead.
The visitor's browser picks the city from the dates, so the page stays right between updates. With no trip covering today it says London. Try another day: `TODAY=2027-01-05 npm run build` changes the no-JavaScript fallback only.

## Changing a photo
`python3 scripts/prepare-images.py` (needs numpy, scipy, pillow) cuts out and lights the two portraits and resizes the rest from `assets/photos/`. Not needed for a normal build.
`python3 scripts/cambridge-mono.py ../../inputs/logos src/logos` rebuilds the one-colour Cambridge logo.

## Screenshots and share image
`node scripts/shoot.mjs` and `node scripts/shoot.mjs og`. Needs Playwright: install it, or set `PLAYWRIGHT=/path/to/playwright/index.js`.
The share image URL is absolute (`https://tengmesk.com/assets/img/og.jpg`) because social networks require that.
