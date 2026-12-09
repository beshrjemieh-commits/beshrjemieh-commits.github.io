# BRIEF: the current Smart Wallet release
Update this before each release; the build gate (tools/hooks/build-gate.sh) blocks app-file edits without it.

- Goal: v229 R1 (Beshr "Continue", 9 Dec; plan projects/smart-wallet/idea1-plan.md): one shared 0.4 s curve for the card timeline and the CSS panels, and the Forsa sheet (#fw) grows out of its card (and shrinks back into it) with the dim layer.
- Output: branch claude/v229-motion-r1: new/app.js (bezier ezc, TL 0.4/0.4, fwOpen/fwShut/fwEnd), new/style.css (#fw clip-path, #fdim curve), sw.js wallet-v229, index.html app.js?v=115 style.css?v=89, tests/v229-motion-r1.test.js, before/after frame sheets EN 390 + AR 320.
- Limits: R1 only (no Store, product sheet, other sheets, #cw); public repo, fake data only; reduced motion respected; no merge, no deploy.
- Done when: all tests in tests/ pass (incl. the v228 _fwOn trap on every close path); frames show Forsa growing from its card and closing back into it at EN 390 and AR 320; nothing else changed.
- Entry: new/app.js TL / render() / openFw / .cwb; new/style.css #fw, #fdim.
- Traps: RTL rect math (use physical rects); a rebuild must reset state (state on #fw, _fwOn reset in start()); iOS PWA cannot be tested here, needs a real iPhone before Beshr.
- Proof back: commit hash, test output, frame-sheet paths, real hours and lines vs the plan (3 h / ~60).
