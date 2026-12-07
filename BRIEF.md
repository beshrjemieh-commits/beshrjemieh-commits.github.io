# BRIEF: the current Smart Wallet release
Update this before each release; the build gate (tools/hooks/build-gate.sh) blocks app-file edits without it.

- Goal: v219 = compact wording (preview, WORDING ONLY). Same app, far fewer and clearer words in EN and AR in the main app (new/app.js, new/onboard.js): one word per idea (expense, bill, store, money in / salary / payday, bank message, hunt, Unplanned vs Living left), answer first, digits with unit and sign, verbs on buttons, errors = cause + fix, empty states = what goes here + next step; Arabic: imperative buttons, masdar hints, Western digits, % with no space.
- Output: branch claude/v219-wording pushed (not merged, not deployed); sw.js CACHE wallet-v219, ?v bumped (onboard 17, app 107); text-only diffs; wording-v219.md (term list, words per screen before to after, 30 best strings) and after/ shots in projects/smart-wallet/compact/ (fake data only).
- Limits: no layout, design, chart or feature change; no personal data, keys or emails in this public repo; no live Supabase writes, no real sign-in (fake client in tests and shots); keep every real fact and number; never invent a comparison the app cannot compute.
- Done when: all tests in tests/ pass (tests that check exact old wording or the version are updated and listed), branch pushed, wording-v219.md and after/ shots exist. Nothing goes live until Beshr picks it side by side with v218 (say "revert v219" to drop it).

---
Previous release brief (v218), kept for the record:

- Goal: v218 = features that win users (release 3 of 3 from the 7 Dec team review; market review, 3 winning features), in the main app (new/app.js, new/onboard.js):
  1. "Cheaper elsewhere" on every bill: after a bill is read, one line "3 items were cheaper at <store> this week: save SAR 12" from the shared price book. A saving is claimed only when the product name and the size match and the other price is 14 days old or newer; otherwise nothing is shown.
  2. Guided 1-minute bank-SMS setup: the existing Shortcut guide (new/onboard.js) becomes numbered steps you tick, with a live "waiting for your first message -> connected" check and a "send a test" button. Stays free. Reuses the guide, the key and the check that are there.
  3. Month-end statement check: pick the bank statement PDF or photo; the existing ai function reads the lines (quick tier, JSON); the app lists lines with no matching expense (same amount +-0.01, date +-2 days) and each can be added with one tap. Nothing is saved unless tapped; the file is read in memory only and never kept.
- Output: branch claude/v218 pushed (not merged, not deployed); sw.js CACHE wallet-v218, ?v bumped; new wlogic.js (the three rules as plain functions) in the SW shell; tests/wlogic.test.js; hand-off in projects/smart-wallet/v218-HANDOFF.md; shots in projects/smart-wallet/v218-shots/ (fake data only).
- Limits: app code only; light theme stays; no personal data, keys or emails in this public repo; every money write goes through wdata.js (put/del), never around it; no live Supabase writes, no real sign-in (fake client in tests and shots); keep everything that works today; EN + AR text for every new string.
- Done when: tests in tests/ pass (old + new: price match rules, statement matching, setup steps state), the version-check hook passes, the phone-width check (320, 375, 430; light and dark; EN and AR) passes for the three features, shots and hand-off exist.
