<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
    <img src="docs/images/logo-light.svg" width="380" alt="ADV160 Tracker">
  </picture>
</p>

<p align="center">
  A free Android app for Honda ADV160 owners.<br>
  It remembers what was done to your bike and reminds you before a service is late.
</p>

<p align="center">
  <a href="https://github.com/Ahyan3/adv160-tracker/releases/latest"><b>Download the latest APK</b></a>
</p>

<p align="center">
  <img src="docs/images/home.webp" width="24%" alt="Home: the 3D bike and what is due next">
  <img src="docs/images/schedule.webp" width="24%" alt="Schedule: each service and where its interval comes from">
  <img src="docs/images/costs.webp" width="24%" alt="Costs: spending by month and fuel range">
  <img src="docs/images/log.webp" width="24%" alt="Log: every entry by month, with search">
</p>

<p align="center"><sub>Screenshots of version 4.2 with sample data.</sub></p>

It works without internet and without an account. English and Filipino. Unofficial, and not affiliated with Honda.

## Install

You need Android 7.0 or newer.

1. On your phone, open the [latest release](https://github.com/Ahyan3/adv160-tracker/releases/latest) and download the `.apk` file under Assets.
2. Open the file. If Android asks, allow installs from your browser.
3. Open ADV160 Tracker, enter your odometer, and turn on alerts.

Later versions show up inside the app. Tap **Update** and Android asks you to confirm. Your log stays on the phone.

## What it does

**Maintenance**
- Shows what is due next, by km or by date, whichever comes first.
- Sends at most one reminder a day, at a time you choose.
- Follows the free service coupons and checkups in the Honda Philippines booklet.
- Makes a service history PDF for a mechanic or a buyer.

**Logging**
- Reads the odometer, trip, average km/L and fuel bars from a photo of your dashboard. You check the numbers before saving.
- Saves services, repairs, fuel, expenses and problems you notice, with photos and files.
- Measures your real km/L, cost per km and monthly spending, and estimates the next six months from prices you paid.

**On the road**
- Flat tire steps, and a checklist before a long ride.
- Riding advice, including Philippine road rules with their sources.
- A gear list with what to look for and what to avoid.

**Your bike**
- A 3D ADV160 you can turn and zoom. Tap a part to see its condition.
- Several bikes, each with its own log.
- A home screen widget, and light and dark mode.

## Good to know

- Intervals marked **Honda Official** come from Honda's 2025 US manual. They are not confirmed for the Philippines, so check them against your own manual. Others are marked as estimates, and you can change any of them.
- The colors and advice come from what you log. They are not an inspection, and the app does not replace a mechanic.
- Most testing was done in a computer browser, not on many phones. The widget has not been confirmed on a real phone yet.

## Your data

- **Without an account**, your log stays on your phone. Uninstalling the app deletes it, so save a backup first (Profile, Reminders and backup).
- **With an account**, a copy is also kept online in Supabase, and other accounts cannot open it. Whoever runs the app's Supabase project can technically reach it.
- **Keep your password safe.** Resetting a forgotten one by email does not work for everyone yet.

Found a problem? [Open an issue](https://github.com/Ahyan3/adv160-tracker/issues). Issues are public, so leave out your plate, frame and engine numbers.

## For developers

The app is one HTML page in a [Capacitor](https://capacitorjs.com) shell.

### Setup

1. `npm install`, plus Python 3 for the build script.
2. Optional: put your own photo in `cover.jpg` and build with `OWN_COVER=1`. That build keeps the photo on the phone. Every other build uses `cover.sample.jpg`, so never publish one made with `OWN_COVER`.
3. `npm run build` writes the app to `www/`.
4. For accounts, apply `cloud/schema.sql`, then `cloud/files.sql` and `cloud/limits.sql` (limits per account), to a Supabase project and put its URL and publishable key in `cloud.json`. In Auth > URL Configuration, set Site URL to `shinro://auth/confirm` and add `shinro://auth/confirm` and `shinro://auth/reset` to Redirect URLs. Turn off Confirm email to let people sign up without your own mail server; a forgotten password can then not be recovered.

### Tests

`npm test` after a build. The unit checks (`*t.mjs`, `*test.mjs`) run in Node, with PGlite for the database rules. The screen checks (`r2.js` to `r32.js`, `test.js`) need Playwright with Chromium, which is not in `package.json`.

### Release

`./release.sh <versionCode> <versionName>` builds and signs the APK. It needs JDK 21, the Android SDK, `SHINRO_KEYSTORE` and `SHINRO_KEY_PASS`. Raise the version code each time and use the same key, which is kept outside this repo; a different key means uninstalling first.

To offer it inside the app, copy the APK to `release/ADV160-Tracker.apk`, list what is new in `release/notes.md` (lines that start with `-`), and merge to `main`. `.github/workflows/release.yml` runs `release/check.sh` and publishes the release. The check refuses another signing key, a debug build, or a build made with `OWN_COVER`.

### Rules

- Never change a saved interval silently, and never present an estimate as Honda's number.
- Upgrades keep all existing data. Item and gear ids never change.
- Every table has RLS. Only the publishable key is used; never the service role key.
- Never reward distance or speed, and never say the bike is safe to ride.

<details>
<summary><b>Where things are</b></summary>

- `src-app.html`: screens and styles. `native.js`: entry point that joins the modules and the phone features.
- `fil/*.txt` the Filipino words (`English|Filipino`), `fil.js` matches them, `fil-ui.js` swaps them on the screen.
- `store.js` storage and upgrades, `mirror.js` second copy of the log as a file, `backup.js` backup file, `sync.js` and `account.js` online copy, `remind.js` and `alerts.js` alerts, `care.js`, `fuel.js`, `trip.js`, `forecast.js`, `booklet.js`, `bikes.js`, `pdf.js`.
- `ride.js`: the turning 3D bike (WebGL, no library). Its shape is code: `model/bike.py`, built with the helpers in `model/lib.py`. `model/export.py` bakes the soft shadows and writes `bike3d.bin` and `bike3d.js`; it needs Python with `bpy` (Blender), `numpy` and `scipy`. `bike.webp` is the side picture, which the rider can choose instead and which phones without WebGL get; `wheel.webp` and `hole.png` let its wheels spin.
- `check.js`, `ocr.js`, `ocr/`: panel reading.
- `accessories.js`, `riding.js`, `parts.js`, `advice.js`: the text and drawings.
- `update.js` and `UpdaterPlugin.java`: updates from GitHub releases. `taken.js`: the day a photo was taken.
- `seed.json`: the starting schedule. `cloud/`: database tables, policies and storage rules.
- `android/`: the Capacitor project, with the widget and file viewer in `android/app/src/main/java/`.

</details>

## Credits

Not made by Honda. The 3D bike was drawn for this app and shows a Honda design. The flat bike picture (`bike.webp`) is based on a Honda product image and belongs to Honda.
