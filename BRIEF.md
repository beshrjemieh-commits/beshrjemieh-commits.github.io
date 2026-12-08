# BRIEF: the current Smart Wallet release
Update this before each release; the build gate (tools/hooks/build-gate.sh) blocks app-file edits without it.

- Goal: v220 = one Arabic label: the Expenses tip tag "لك" becomes "مختار لك" (Beshr 8 Dec; Mizan's v219 note).
- Output: v220 live on GitHub Pages (sw.js CACHE wallet-v220, new/app.js ?v bumped).
- Limits: that one string plus the version bump; no other change; no personal data in this public repo.
- Done when: all tests in tests/ pass, the version-check hook passes, the tag fits at 320px in Arabic, and the live app loads with no JS errors.
- Entry: new/app.js line 497 (tx("For you","لك")).
- Traps: the tests pin the cache name (3 files); don't touch the English "For you".
- Proof back: git diff (1 string + versions), test output, a 320px AR screenshot of the tag.
