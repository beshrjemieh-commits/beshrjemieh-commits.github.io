# BRIEF: the current Smart Wallet release
Update this before each release; the build gate (tools/hooks/build-gate.sh) blocks app-file edits without it.

- Goal: v226 (Beshr 8 Dec "Ok do so"): "Delicio French Dressing" sits under Other groceries; dressings belong in Rice & pantry with sauces and mayonnaise.
- Output: branch claude/v226-dressing: new/app.js pantry word list + "dressing"; sw.js wallet-v226; index.html app.js?v=112; tests/v226-dressing.test.js.
- Limits: one word added; public repo, no personal data.
- Done when: all tests pass; a test shows "Delicio French Dressing" → pantry, while "French Fries" stays frozen.
- Entry: new/app.js SUBC list.
- Traps: AICAT (saved AI answers) wins over the word list, so the word list only decides for items with no saved answer.
- Proof back: test output, commit hash.
