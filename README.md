# ADV160 Tracker

Maintenance log and reminders for a Honda ADV160 (PHP, Asia/Manila). An Android app: one HTML page in a Capacitor shell. It works offline and keeps everything on the phone. An account (Supabase) is optional.

## Setup

1. `npm install`, plus Python 3 for the build script.
2. Optional: put your own photo in `cover.jpg` and build with `OWN_COVER=1`. That build keeps the photo on the phone. Every other build uses `cover.sample.jpg`, so never publish one made with `OWN_COVER`.
3. `npm run build` writes the app to `www/`.
4. For accounts, apply `cloud/schema.sql`, then `cloud/files.sql` and `cloud/limits.sql` (limits per account), to a Supabase project and put its URL and publishable key in `cloud.json`. In Auth > URL Configuration, set Site URL to `shinro://auth/confirm` and add `shinro://auth/confirm` and `shinro://auth/reset` to Redirect URLs. Turn off Confirm email to let people sign up without your own mail server; a forgotten password can then not be recovered.

## Features

- Home: what is due next, a 3D bike you can turn all the way around and zoom, with tappable parts,, and advice based on the log.
- Photo of the panel: finds the panel and fills in ODO, Trip A or Trip B, the average, the fuel bars and lit warning lights, all on the phone (tesseract.js). You compare with the photo and save.
- Wrong odometer: a reading that does not fit offers to remove the wrong one, with Undo.
- Flat tire: steps for the roadside, a log with follow-up on Home, and sealant advice with its limits.
- Updates: finds the newest GitHub release, checks its SHA-256 and hands it to Android, which checks the signature and asks before installing.
- Log: services, fuel, expenses, problems, rides, with photos and files.
- Costs and fuel use, with a six-month estimate from prices you paid.
- Schedule: intervals by km and months, each labeled as from the manual, an estimate, or yours. Renewals too.
- Service booklet, service history PDF, several bikes, home screen widget.
- Gear to buy (6 tabs) and Riding advice (11 tabs, with Philippine road rules and their sources).
- Reminders at a time you choose (9 AM at first), at most one a day. Search in the log. Backup, restore and reset.

## Where things are

- `src-app.html`: screens and styles. `native.js`: entry point that joins the modules and the phone features.
- `fil/*.txt` the Filipino words (`English|Filipino`), `fil.js` matches them, `fil-ui.js` swaps them on the screen.
- `store.js` storage and upgrades, `mirror.js` second copy of the log as a file, `backup.js` backup file, `sync.js` and `account.js` online copy, `remind.js` and `alerts.js` alerts, `care.js`, `fuel.js`, `trip.js`, `forecast.js`, `booklet.js`, `bikes.js`, `pdf.js`.
- `ride.js`: the turning 3D bike (WebGL, no library). Its shape is code: `model/bike.py`, built with the helpers in `model/lib.py`. `model/export.py` bakes the soft shadows and writes `bike3d.bin` and `bike3d.js`; it needs Python with `bpy` (Blender), `numpy` and `scipy`. `bike.webp` is the side picture, which the rider can choose instead and which phones without WebGL get; `wheel.webp` and `hole.png` let its wheels spin.
- `check.js`, `ocr.js`, `ocr/`: panel reading.
- `accessories.js`, `riding.js`, `parts.js`, `advice.js`: the text and drawings.
- `update.js` and `UpdaterPlugin.java`: updates from GitHub releases. `taken.js`: the day a photo was taken.
- `seed.json`: the starting schedule. `cloud/`: database tables, policies and storage rules.
- `android/`: the Capacitor project, with the widget and file viewer in `android/app/src/main/java/`.

## Release

`./release.sh <versionCode> <versionName>` builds and signs the APK. It needs JDK 21, the Android SDK, `SHINRO_KEYSTORE` and `SHINRO_KEY_PASS`. Raise the version code each time and use the same key, which is kept outside this repo; a different key means uninstalling first.

To offer it inside the app, copy the APK to `release/ADV160-Tracker.apk`, list what is new in `release/notes.md` (lines that start with `-`), and merge to `main`. `.github/workflows/release.yml` runs `release/check.sh` and publishes the release. The check refuses another signing key, a debug build, or a build made with `OWN_COVER`.

## Tests

`npm test` after a build. The unit checks (`*t.mjs`, `*test.mjs`) run in Node, with PGlite for the database rules. The screen checks (`r2.js` to `r32.js`, `test.js`) need Playwright with Chromium, which is not in `package.json`.

## Rules

- Never change a saved interval silently, and never present an estimate as Honda's number.
- Upgrades keep all existing data. Item and gear ids never change.
- Every table has RLS. Only the publishable key is used; never the service role key.
- Never reward distance or speed, and never say the bike is safe to ride.

Not made by Honda. The 3D bike was drawn for this app and shows a Honda design. The flat bike picture (`bike.webp`) is based on a Honda product image and belongs to Honda.
