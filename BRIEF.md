# BRIEF: the current Smart Wallet release
Update this before each release; the build gate (tools/hooks/build-gate.sh) blocks app-file edits without it.

- Goal: v224 (Beshr 8 Dec, screenshot): "the new Panda 350 g seems out of scale". Make Store photos the same visual size.
- Output: branch claude/v224-photo-scale: new/style.css (tile photo can't stretch the tile; panda.sa photos get the same white margin as Tamimi's); sw.js wallet-v224; style.css?v=87; tests/v224-photo-scale.test.js.
- Limits: CSS only; public repo, no personal data; no deploy without Beshr's OK.
- Done when: all tests pass; the 6-tile before/after render shows equal tiles.
- Entry: new/style.css .pti / .pph / .hph.
- Traps: the + button must stay above the photo; Tamimi photos must not change.
- Proof back: test output, before/after picture, commit hash.
