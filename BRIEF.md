# BRIEF: the current Smart Wallet release
Update this before each release; the build gate (tools/hooks/build-gate.sh) blocks app-file edits without it.

- Goal: v230 (Beshr, 11 Dec, voice): items bought by weight show their price per kilo, not the total paid, so stores and dates compare fairly. Packs (500 g, 5 kg) stay as they are.
- Output: new/app.js weighed-item rule (perKg) used for his prices, other shoppers' prices and the Store catalog; "per kg" / "للكيلو" size label; sw.js wallet-v230; index.html app.js?v=116; tests/v230-per-kg.test.js.
- Limits: display only, no change to saved rows (old weighed rows get the rate too, nothing rewritten); public repo, fake data only; one screen's worth of change (small fix, Amin checks on phone).
- Done when: all tests in tests/ pass; a 4.568 kg item at 136.99 shows 29.99 per kg; weighed buys of the same item at different weights land in one row per item; EN 390 and AR 320 shots look right.
- Entry: new/app.js model() prices map, community "others", catsOf(), szOf().
- Traps: bill re-read de-dupe must still match the raw saved price and key; photos keyed by the old item|size key.
- Proof back: commit hash, test output, EN/AR phone shots.
