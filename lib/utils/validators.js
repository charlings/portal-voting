// Registration is deliberately permissive — the earlier strict DNS/email
// check was dropped so this stays on the free plan and keeps working
// like v1. The only thing left is a soft, dismissible warning for a
// handful of common typo domains. It never blocks submission.

export const WARN_ON_LIKELY_EMAIL_TYPOS = true;

const TYPO_MAP = {
  "yahoo.co": "yahoo.com",
  "yaho.com": "yahoo.com",
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmil.com": "gmail.com",
  "outlok.com": "outlook.com",
  "hotmai.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
};

export function likelyEmailTypo(email) {
  if (!WARN_ON_LIKELY_EMAIL_TYPOS) return null;
  const at = email.lastIndexOf("@");
  if (at === -1) return null;
  const domain = email.slice(at + 1).trim().toLowerCase();
  const suggestion = TYPO_MAP[domain];
  return suggestion ? suggestion : null;
}

export function isValidEmailShape(email) {
  // Same permissive shape check as v1 — just "looks like an email".
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
