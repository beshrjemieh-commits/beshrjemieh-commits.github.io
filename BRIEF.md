# BRIEF: the current Smart Wallet release
Update this before each release; the build gate (tools/hooks/build-gate.sh) blocks app-file edits without it.

- Goal: v227 (Beshr 9 Dec, screenshot): the "5 new deals today" chip on the last Home card sat in front of the Add bill button.
- Output: branch claude/v227-chip: new/app.js chip goes on the top edge when its card is the last one (other cards unchanged); sw.js wallet-v227; index.html app.js?v=113; tests/v227-chip.test.js.
- Limits: position only; public repo, no personal data.
- Done when: all tests pass; at 375x667, 390x844 and 430x932 the chip sits on the Forsa card and touches no button.
- Entry: new/app.js #chip top.
- Traps: the order of the cards can be changed (s-order), so "last" means the last in order, not always Forsa.
- Proof back: test output, before/after screenshot, commit hash.
