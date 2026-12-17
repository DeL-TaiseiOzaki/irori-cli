import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);

// node_modules/incur/dist/internal/helpers.js
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isPlainObject(value) {
  if (typeof value !== "object" || value === null)
    return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
function toKebab(value) {
  return value.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
}
function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = tmp;
    }
  }
  return dp[n];
}
function suggest(input, candidates) {
  const threshold = input.length <= 4 ? 2 : Math.floor(input.length / 2);
  const lower = input.toLowerCase();
  const all = Array.isArray(candidates) ? candidates : [...candidates];
  let best;
  let bestScore = Infinity;
  for (const c of all) {
    const lc = c.toLowerCase();
    const dist = levenshtein(lower, lc);
    let score;
    if (lc.startsWith(lower) && lc !== lower)
      score = dist;
    else if (lc.includes(lower))
      score = 100 + dist;
    else if (dist <= threshold)
      score = 200 + dist;
    else
      continue;
    if (score < bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}

export {
  isRecord,
  isPlainObject,
  toKebab,
  levenshtein,
  suggest
};
