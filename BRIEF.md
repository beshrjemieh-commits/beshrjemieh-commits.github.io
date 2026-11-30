# BRIEF: the current Smart Wallet release
Update this before each release; the build gate (tools/hooks/build-gate.sh) blocks app-file edits without it.

- Goal: the simplified Wallet, current release (v214).
- Output: the next version live on GitHub Pages, with the sw.js CACHE version bumped.
- Limits: app code only; light theme; add new hosts to the CSP; no personal data in this public repo.
- Done when: the tests in tests/ pass, the regression list is ticked, and the phone-width check (320, 375, 393, 430; light and dark; keyboard up) passes.
