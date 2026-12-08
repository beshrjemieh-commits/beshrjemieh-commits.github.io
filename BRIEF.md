# BRIEF: the current Smart Wallet release
Update this before each release; the build gate (tools/hooks/build-gate.sh) blocks app-file edits without it.

- Goal: v223 bug fix (Beshr 8 Dec, screen recording): tapping the Store camera button closed the Store card and dropped him on Home.
- Output: branch claude/v223-photo-tap: new/app.js card-tap guard ignores .sbx; sw.js CACHE wallet-v223; index.html app.js?v=111; tests/v223-photo-tap.test.js.
- Limits: public repo, no personal data; one-line logic change; no merge or deploy without Beshr's OK.
- Done when: all tests pass; at 390 px, tapping the camera keeps the Store card open (844 px tall before and after) and still opens the photo picker.
- Entry: new/app.js card click handler (the .closest exclusion list, about line 755).
- Traps: fi.click() sends a click that bubbles up to the card; the search bar and the file input must both sit inside .sbx.
- Proof back: test output, repro numbers, commit hash.
