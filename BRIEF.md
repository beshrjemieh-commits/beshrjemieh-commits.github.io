# BRIEF: the current Smart Wallet release
Update this before each release; the build gate (tools/hooks/build-gate.sh) blocks app-file edits without it.

- Goal: v222 "Store search" (Beshr 8 Dec): a search bar at the top of Store, above Categories ("Search items" / "دوّر على غرض"), with a round camera button beside it to search by photo. Type or snap; both give the same item tiles.
- Output: branch claude/v222-store-search (not merged, not deployed): new/app.js (Store bar, results, photo read), wlogic.js section 5 (matcher + photo name + error wording), new/style.css, sw.js CACHE wallet-v222; tests/v222-store-search.test.js.
- Limits: public repo, no personal data; Store layout otherwise unchanged; the photo is read in memory (quick tier) and never saved; search only, never the bill flow; saves (if any) go through wdata.js; no merge, deploy or Supabase writes; compact wording, everyday Saudi AR.
- Done when: all tests in tests/ pass, the version-check hook passes, shots (320 + 390, EN + AR, light) and v222-HANDOFF.md exist.
- Entry: new/app.js Store card (SBAR, category window block, WL.srchFind), aiJSON/fileBlock (quick tier), failT toast (v221).
- Traps: results cover mine + other shoppers' prices (all categories), no 12-month window on prices; 44px targets; the bar and button fit at 320 in Arabic; a failed photo read shows cause + fix and leaves the bar usable.
- Proof back: the "when it went" line, test output, shot paths, commit hash.
