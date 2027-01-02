# The website

The same app, built for a browser. `npm run build:web` writes it to `site/`, which is not in git. `npm run test:web` checks that build; it needs Playwright with Chromium.

- `page.py` and `finish.py` run inside `build.py` when `WEB=1`. They swap the phone-only parts of the page, change "this phone" to "this device" (also in the Filipino list), and write the list of files kept for offline use.
- `web.css`: the side menu and two columns from 1000 px, hover, and centered dialogs.
- `web.js`: what only a website needs. Code that depends on it is behind `WEB`, which is `false` in the phone app.
- `sw.js`: the offline copy. A new version waits until the rider taps Reload.
- `tab.html`: shown in a second tab, because two tabs would save over each other.

What differs from the Android app: no daily alerts and no widget. Due dates can be added to a calendar instead. Backups and PDFs are downloaded.

`vercel.json` in the main folder holds the build settings and the security headers. If the Supabase address in `cloud.json` changes, change it there too. In Supabase, Auth > URL Configuration, add `https://<site>/?auth=**` to Redirect URLs, or the links in emails will not open the website.
