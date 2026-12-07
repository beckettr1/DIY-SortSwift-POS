# Brass & Board Show POS

Upload every file in this folder to a GitHub repo and turn on GitHub Pages.
Custom domain: pos.brassandboard.com (add a CNAME record pointing to <your-username>.github.io).

- index.html: the app
- zxing.min.js: barcode reader for iPhone (Android Chrome has one built in)
- sw.js, manifest.webmanifest, icon.svg: let it open offline and install to the home screen
- worker.js: optional proxy, only if SortSwift blocks direct browser calls (deploy on Cloudflare, not GitHub)

No API key lives in these files. Each phone stores its own key in Settings.
When you change a file, bump VERSION in sw.js so phones pick up the new copy.

## Google Sheet backup
sheets-backup.gs is a Google Apps Script, not part of the website. Setup steps are at the top of the file.
Paste the web app URL and password into POS Settings > Google Sheet backup. Never put the real password in this repo.
