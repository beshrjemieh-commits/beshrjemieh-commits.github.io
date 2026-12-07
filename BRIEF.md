# BRIEF: the current Smart Wallet release
Update this before each release; the build gate (tools/hooks/build-gate.sh) blocks app-file edits without it.

- Goal: v217 = reliable data (release 2 of 3 from the 7 Dec team review: engineering findings 1, 3, 4, 5), in BOTH apps: the main app (index.html + new/app.js, through the new wdata.js) and the old app (old.html, shim.js).
  1. No silent overwrite across devices: collections refresh on app resume/focus/online (only rows changed since last sync); writes are conditional on updated_at (field patches are re-applied on the fresh row); a clear "changed on another device, reloaded" note on conflict.
  2. Load only a recent window (last 12 months, or back to the balance starting point if older) of expenses and income; older rows load on demand (month navigation, streak); balance and every total stay correct.
  3. Offline: failed writes queue in IndexedDB and replay on "online"; last-loaded data is cached for reading; fx.js, setup.js, tour.js (and the new safe.js) join the sw.js SHELL.
  4. Safety net: one escape-by-default html helper (safe.js) on the SMS, entries and money-in lists and on every link from imported text; errors logged in the empty catches on the data path; tests for shim.js and wdata.js with a fake client (load, update, conflict, offline queue).
  5. Main app (new/app.js): all saves/loads go through wdata.js (same rules: conditional save with field-by-field merge on conflict, 12-month window with older rows on demand while the earlier-month button is used, redraw when another device saved, offline queue + cached read); html helper on its cost rows and bill toast; links from deals http(s) only.
- Output: branch claude/v217 pushed (not merged, not deployed); sw.js CACHE wallet-v217, ?v bumped incl. shim.js; hand-off in projects/smart-wallet/v217-HANDOFF.md; any SQL as a file in supabase/ (not applied).
- Limits: app code only; light theme stays; no personal data, keys or emails in this public repo; no change to how saved data is stored unless backward compatible with v216 data; no live Supabase writes (tests use a fake client); keep everything that works today.
- Done when: tests in tests/ pass (plus new tests for each item), the version-check hook passes, the phone-width check (320, 375, 393, 430; light and dark; keyboard up; EN and AR) passes, and Mizan passes the release.
