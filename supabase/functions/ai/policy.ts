// Pure AI-cost rules, kept apart from index.ts so tests/ai-policy.test.js can run them in Node.
// Keep this file free of Deno-only code.
export const MODELS: Record<string, string> = {
  quick: "claude-haiku-5-5",
  default: "claude-sonnet-5-5",
};

// The page may ask for "quick" or "default" only. Anything else (incl. the old "complex" top tier) becomes "default".
export function clampTier(tier: unknown): string {
  return typeof tier === "string" && Object.prototype.hasOwnProperty.call(MODELS, tier) ? tier : "default";
}

// Daily cap, fails closed: only an explicit `true` from ai_tick() lets the call through.
// A missing function, a database error, null or anything else blocks it.
export function capDecision(okToday: unknown, tickErr: unknown): { ok: boolean; status?: number; code?: string; message?: string } {
  if (tickErr) return { ok: false, status: 503, code: "cap_unavailable", message: "AI is paused right now (daily limit could not be checked). Try again later." };
  if (okToday === false) return { ok: false, status: 429, code: "rate_limited", message: "Daily AI limit reached. Try again tomorrow." };
  if (okToday !== true) return { ok: false, status: 503, code: "cap_unavailable", message: "AI is paused right now (daily limit could not be checked). Try again later." };
  return { ok: true };
}
