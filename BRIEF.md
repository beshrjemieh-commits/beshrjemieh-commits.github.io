# BRIEF: the current Smart Wallet release
Update this before each release; the build gate (tools/hooks/build-gate.sh) blocks app-file edits without it.

- Goal: v215 = one shared product name for everyone (name_items on bill read + once-a-day rename of older rows) and statement notices never become money in (mirrors log_sms v3.12).
- Output: the next version live on GitHub Pages, with the sw.js CACHE version bumped (wallet-v215, app.js?v=102, style.css?v=82).
- Limits: app code only; light theme; add new hosts to the CSP; no personal data in this public repo.
- Done when: the tests in tests/ pass, the regression list is ticked (incl. row 21), and the phone-width check (320, 375, 393, 430; light and dark; keyboard up) passes.
