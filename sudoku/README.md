# ArtLikeUs Sudoku 🖤

A black-and-white sudoku built to wear the ArtLikeUs name — the celebrity photography brand.
Nine boxes read as nine frames on a contact sheet, so the whole app is styled like one:
masthead, hairline rules, film perforations down the sides, crop marks on the frame you're working.

**Play it:** https://artlikeus.github.io/pocket-life/sudoku/

On a phone, tap **Share → Add to Home Screen** for a real app icon. It works offline after the first load.

## The brand, translated

| Sudoku thing | Here it's called |
| --- | --- |
| Difficulty | The assignment — **Test Shoot**, **Editorial**, **Red Carpet**, **Cover Story** |
| Timer | Exposure |
| Mistakes | Misfires (a blown frame gets a red grease-pencil ring) |
| Pencil marks / notes | Grease pencil |
| Hint | Assist — develops one frame for you |
| Pause | Hold |
| Dark mode | Darkroom (◐, top left) |
| Win screen | A cover: **SELECTS** for a clean run, otherwise **IN THE CAN** |
| Stats | Portfolio (▤, top right) |

## What's in it

- **Four difficulties that mean something.** Every puzzle is generated fresh, checked for a
  *unique* solution, then rated by a solver that only uses human techniques — singles, locked
  candidates, naked/hidden pairs, triples, X-wing. The tiers are scored bands, not clue counts:
  Cover Story is specifically a puzzle that beats that whole technique set.
- **Today's Assignment.** One puzzle a day, seeded from the date itself, so every device gets the
  identical grid. Difficulty rotates across the week — gentle Monday, Cover Story on Saturday.
  Solving it keeps a daily streak.
- **Grease pencil notes** with a 3×3 mini-grid per cell; setting a digit clears that candidate
  from its peers automatically.
- **Auto-review** (on by default, toggle in Portfolio) flags a blown frame the moment you set it.
  Turn it off to shoot blind — you'll be told at the end if something's off.
- **Undo** all the way back, remaining-count under each pad digit, peer and same-digit highlighting.
- **Saves as you play.** Close the tab mid-puzzle and it comes back; the clock stops when you
  leave and restarts when you touch the board.
- **Best times count only clean runs** — no misfires, no assists.
- **Keyboard:** arrows move · `1–9` set · `Shift+1–9` note · `0`/`⌫` erase · `N` pencil · `Z` undo ·
  `H` assist · `Space` hold.

## Files

- `index.html` — the shell
- `sudoku.js` — generator, uniqueness check, human-technique solver and difficulty scorer (no dependencies)
- `app.js` — board, input, timer, saves, stats
- `style.css` — the editorial look, light and darkroom
- `manifest.webmanifest`, `sw.js`, `icon-*.png` — PWA install + offline
- `gen_icons.py` — regenerates the icons (stdlib only)

No build step, no dependencies, no network calls — the type is a system serif stack, so there's
nothing to load and nothing to track.

## Working on it

Serve the repo root and open the folder:

```sh
python3 -m http.server 8080
# then http://localhost:8080/sudoku/
```

Bump the `?v=` numbers in `index.html` after a change so phones pick up the new version.
