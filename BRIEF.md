# BRIEF: the current Smart Wallet release
Update this before each release; the build gate (tools/hooks/build-gate.sh) blocks app-file edits without it.

- Goal: v221 "show the errors" (Beshr 8 Dec): when something doesn't go through, say so in plain words (EN + everyday Saudi AR): bank-message status line, owner list of rejected bank messages, and a cause + fix toast for failed saves, AI reads, sync and the offline queue.
- Output: branch claude/v221-errors (not merged, not deployed): sw.js CACHE wallet-v221; wlogic.js rules; new/app.js + wdata.js wording; supabase/v221-sms-status.sql (my_sms_status, admin_sms_rejects; NOT applied); tests/v221-errors.test.js.
- Limits: public repo, no keys or personal data; RPCs return only the caller's own rows (owner RPC: time + reason only, never any key, not even 4 characters); no merge, no deploy, no Supabase writes, no real sign-in; v219 wording style.
- Done when: all tests in tests/ pass, the version-check hook passes, shots EN + AR at 320/390 exist, the SQL is reviewed (security definer + search_path + grants), and a hand-off is written.
- Entry: new/app.js (smsGuide, friendSheet, toast/failT), wlogic.js (smsStatus, makeGate, errText, rejectView), wdata.js (queue note), supabase/v221-sms-status.sql.
- Traps: "Send a test" uses the right key, so status must come from real (non-TEST CHECK) rows, never key_day/key_n; no alarm for users who never got a bank message; one toast per failure type per minute.
- Proof back: test output, SQL path, 3 shots (status OK, status warning, owner rejects list), commit hash.
