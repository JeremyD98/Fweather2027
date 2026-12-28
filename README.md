# Fweather 2027

Fwea's weather app. One screen that says what it's like and what to wear, with the whole day and everything else underneath.

## See it now

In Terminal:

```
cd ~/Downloads/fweather-2027
python3 -m http.server 4321
```

Then open http://localhost:4321. Press Control-C in Terminal when you're done.

Double-clicking `index.html` works too, but without the map under the radar, offline mode or alerts. The map service only answers real web addresses.

## Put it on her phone

Use a **new** repo, so the old Weather Hub keeps working until you're happy.

1. On github.com, make a new public repo called `fweather`.
2. Click **uploading an existing file**, open this folder, select everything, and drag it in. If the `server` folder won't go, leave it out: the app doesn't use it. Commit.
3. In the repo, go to **Settings > Pages**. Under Branch pick `main` and save. After a minute or two it's live at `https://YOURNAME.github.io/fweather/`.
4. On her iPhone, open that address in Safari, tap Share, then **Add to Home Screen**.

On the same `github.io` address, it can start with the place she had saved in the old app, but only if both are opened in the same browser. iPhone Home Screen apps usually keep their own storage, so she may need to pick her place once.

## Make it yours

- **Words:** all in `content.js`, copied from Weather Hub v47 letter for letter.
- **The book photo:** copy `advent/a221ccfd336d.jpg` from the old repo and put it next to `index.html`. It's the one thing missing. Until then, tapping "guess where this design is from" does nothing.
- **Starting place:** `home` in `config.js`.
- **Pinned places:** `PINNED` in `content.js`. The last three searches sit under them.

After a change, upload the changed files. She gets them the next time she opens the app with a connection, and there's no build number to bump. The version at the bottom of the app comes from `config.js`, if you want to be sure.

## Test a date

Scroll to the very bottom and tap the version five times quickly. Pick 8 November or 25 December to see the birthday and Christmas. It hides again on reopening.

## Shrek's walkthrough

It plays the first time the app is opened, and from **replay the intro** at the bottom of Everything. The first, sixth and last lines are yours. The other nine are drafts in `content.js` under `TOUR`.

## Hidden bits

- Hold the temperature on a weekday: Mawie.
- Tap an outfit item for its note.
- **Advent calendar, 2026** is at the bottom of Everything, with every door unlocked and your letter behind 25. It doesn't come back in December by itself. New doors for 2027 would be a new page.

## Warnings and alerts

These need the free alert server in `server/`. Steps are in `server/README.md`. Without it, everything else works and the app links to the BOM for warnings.

## What it can't do

A web app can't have a Home Screen widget, a Lock Screen widget, Siri or an Apple Watch app. The radar shows the past two hours, not the future.
