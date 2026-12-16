# BRIEF: the current Smart Wallet release
Update this before each release; the build gate (tools/hooks/build-gate.sh) blocks app-file edits without it.

- Goal: v231 (Beshr, 12 Dec, voice): a search bar inside the Groceries page, the same search that is on the Store's main page, so he can find an item without leaving Groceries.
- Output: new/app.js #cw bar (#cwq, #cwx) under the category chips, shown on Groceries only; crun() uses WL.srchFind + the same tiles over Groceries (my items + other shoppers); empty bar = normal page; new/style.css .cwsb; sw.js wallet-v231; index.html app.js?v=117, style.css?v=90; tests/v231-groc-search.test.js.
- Limits: search only, nothing saved; other categories unchanged; public repo, fake data only; small fix (about 15 changed lines).
- Done when: all tests in tests/ pass; typing in the Groceries bar shows matching tiles and hides the tabs; clearing, switching category or closing brings the normal page back; a result tile opens its product page.
- Entry: new/app.js category window (#cw) fill(), shut(), tclick.
- Traps: fill() is called again by the My items toggle and redraws; it must keep the results while a word is typed.
- Proof back: commit hash, test output. Phone shots not possible in this cloud session (browser download blocked).
