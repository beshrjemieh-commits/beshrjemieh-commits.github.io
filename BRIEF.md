# BRIEF: the current Smart Wallet release
Update this before each release; the build gate (tools/hooks/build-gate.sh) blocks app-file edits without it.

- Goal: v228 (Beshr 9 Dec, keep the short animations): fix 3 glitches Mubdi found: (1) Wallet close shows an empty navy block ~100 ms; (2) card open shows a grey empty placeholder ~100 ms; (3) the Forsa sheet slides over a bright, undimmed Home and the two headings overlap.
- Output: branch claude/v228-motion: new/app.js (page content stays visible while a card closes and fades in with its box on open; Forsa sheet dims Home and fades the Home heading), new/style.css (#fdim); sw.js wallet-v228; index.html app.js?v=114 style.css?v=88; tests/v228-motion.test.js; before/after frame sheets.
- Limits: motion only, durations stay about 0.4 s, prefers-reduced-motion kept; public repo, fake data only; no merge, no deploy.
- Done when: all tests in tests/ pass; frame sheets (50 ms, 390 px, EN) show no empty or placeholder frame on Wallet open/close and a dimmed Home under the Forsa sheet; EN and AR fine at 390 and 320.
- Entry: new/app.js render() (pg opacity), openFw / .cwb; new/style.css #fw.
- Traps: render() sets .hd opacity every frame, so the heading fade must go through it; fdim must follow fw's left/right offset on wide screens.
- Proof back: test output, commit hash, frame-sheet paths, one line per glitch cause.
