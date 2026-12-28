# Working on Fweather 2027

Plain HTML, CSS and JavaScript. No build step, no packages. Files sit flat in one folder so they can be dragged into GitHub.

| File | Holds |
|---|---|
| `config.js` | version, alert server address, starting place |
| `content.js` | every line with personality. Jeremy's words, verbatim, casing and spelling included. Never edit them without asking |
| `advent-2026.html` | the 2026 advent calendar as a keepsake. Notes are sealed as they were in v47. `8a598cb2f310.jpg` is day 7, `a221ccfd336d.jpg` the book |
| `core.js` | forecast logic, no screen code. Loads in Node too, for testing |
| `app.js` | drawing, taps, storage, radar, alerts |
| `app.css` | skies, panels, layout |
| `sw.js` | offline copy and showing alerts. Fresh files win when online |
| `server/worker.js` | Cloudflare Worker. Never served to the phone |

## Watch out for
- "Now" is the clock at the place on screen (`WX.localISO`), not the phone's. Birthday and Christmas use the phone's date.
- `findChange` in `core.js` and `decide` in `server/worker.js` must agree about southerlies. Change both.
- Storage keys start `fw27.`. The old app's start `fwea.`; only `fwea.place` is read, and nothing of the old app's is changed or deleted.
- `sw.js` only deletes caches starting `fweather-2027-`, because the old app may share the address. Add any new file to `FILES`.
- Anything from a feed or a place name goes through `esc()`, and warning links must be bom.gov.au or rfs.nsw.gov.au.
- OpenStreetMap needs a Referer, so it refuses `file://` pages with a 403 picture. `drawMap()` checks one tile first. Don't add a no-referrer policy.
- Map tiles: keep the OpenStreetMap credit on the map, load only what is on screen, never save them for offline.
- RainViewer stops at zoom 7 and has no future frames. Zoom 9 stretches zoom 7.
- Check Glance at 375x667 with a warning showing. It is the tightest case.
- Glance and Day must stay exactly one screen tall (`--app-h`), or snapping lands wrong. `settle()` is the fallback for a page left part way.
- Verdicts, bands, outfits, rain lines and "it's like a lawt" follow v47's rules. The one new verdict is Jeremy's `GLOOM_MOOD_LINE`, for grey or foggy daylight with no rain. The verdict turns once per open or refresh, never mid-glance.
- "tomorrow's weather" titles the Day screen on tomorrow, or "birthday weather" on 7 November.
- Shrek's walkthrough is the `TOUR` list in `content.js`: add, cut or reorder steps there. Mawie and the date tester are secrets, so the tour never mentions them.
- Shrek's welcome mentions the button in the corner, so the speech bubble has to stay top right.
- On iOS, Home Screen apps with the see-through status bar can report the screen one status bar short and clip fixed layers. So Glance and Day use `--app-h` (`fitScreen()`), sheets float clear of the bottom edge, and the page dims itself rather than using a backdrop. Don't pin anything fixed to the bottom.
- **Status bar:** never set `black-translucent`. Since iOS 26 it puts a blur over the top of the app. Keep `default` and `#strip`: fixed, solid, full width, over 10px tall. iOS paints the status bar in its colour. Changing the tag only takes effect when the app is added to the Home Screen again.
