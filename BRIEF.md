# BRIEF: the current Smart Wallet release
Update this before each release; the build gate (tools/hooks/build-gate.sh) blocks app-file edits without it.

- Goal: v216 = day 1 works for a new user, and the AI cost cap fails closed (from the 7 Dec team review: UX findings 1-5, engineering finding 2).
  1. One clear first step: after setup, "add your first expense" (by hand, or connect bank messages); until 1 expense exists Home shows that as the only main button.
  2. One welcome screen that says what the app gives (3 lines), EN/AR switch defaulting to the phone language; new users land on Create account.
  3. Setup bill amounts are grey examples that count as 0 until typed (no guessed plan saved).
  4. "Forgot password?" on sign-in (Supabase reset email) and a reset screen.
  5. Pinch-zoom allowed; sign-in page uses the app look (IBM Plex, navy); "Open the old version" link only for the owner account.
  6. AI function: daily cap fails closed on any error; the client cannot pick the most expensive model tier.
- Output: v216 live on GitHub Pages (sw.js CACHE wallet-v216, app.js / style.css ?v bumped) and the ai function redeployed.
- Limits: app code only; light theme stays (Beshr's palette); no personal data in this public repo; no change to anyone's saved money data; keep everything that works today.
- Done when: tests in tests/ pass (plus new tests for the fixes), the version-check hook passes, the phone-width check (320, 375, 393, 430; light and dark; keyboard up; EN and AR) passes, and Mizan passes the release.
