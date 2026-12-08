# BRIEF: the current Smart Wallet release
Update this before each release; the build gate (tools/hooks/build-gate.sh) blocks app-file edits without it.

- Goal: v225 (Beshr 8 Dec "the app is still not updated"): on slow 4G a new page could get the old saved style/script, because the saved copy ignored ?v=.
- Output: branch claude/v225-fresh: sw.js exact match for ?v= files, any-version copy only when offline; CACHE wallet-v225; tests/v225-fresh.test.js.
- Limits: sw.js only; offline must still open; no deploy without Beshr's OK.
- Done when: all tests pass; slow-network test shows the NEW style on first open (old sw: OLD); offline test still shows the saved app.
- Entry: sw.js fetch handler.
- Traps: don't break offline open; navigations ("./") keep the 1.5 s race.
- Proof back: test output, commit hash.
