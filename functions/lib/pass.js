// The buoy's pass. Nobody comes into the bay without answering the buoy, and the
// project apps under /projects/ are not served to anyone who hasn't.
//
// The answer is not in this repository: it is the Pages secret LANTERN_ANSWER, which
// the deploy copies in from the GitHub secret of the same name. The pass is a cookie
// good for a year on that device, signed with a key drawn from the answer: only
// someone who knows the answer could make one, and they can simply give it.
// Changing the answer voids every pass.
// This module exports no request handler, so Pages does not route it.

const COOKIE = 'lb_pass';
const YEAR = 365 * 24 * 3600;
const enc = new TextEncoder();

// Emoji keyboards differ: the same answer can arrive with or without variation
// selectors, in any skin tone, as a man, a woman or a person, or as the one-character
// form of a two-person emoji. All of those count as the same answer.
const PAIRS = {
  '\u{1F48F}': '\u{1F9D1}‍❤‍\u{1F48B}‍\u{1F9D1}',
  '\u{1F491}': '\u{1F9D1}‍❤‍\u{1F9D1}',
  '\u{1F46B}': '\u{1F9D1}‍\u{1F91D}‍\u{1F9D1}',
  '\u{1F46C}': '\u{1F9D1}‍\u{1F91D}‍\u{1F9D1}',
  '\u{1F46D}': '\u{1F9D1}‍\u{1F91D}‍\u{1F9D1}',
};
export function normalise(s) {
  return String(s ?? '')
    .normalize('NFC')
    .replace(/[\s\uFE0E\uFE0F]/gu, '')
    .replace(/[\u{1F3FB}-\u{1F3FF}]/gu, '')
    .replace(/[\u{1F468}\u{1F469}]/gu, '\u{1F9D1}')
    .replace(/[\u{1F48F}\u{1F491}\u{1F46B}-\u{1F46D}]/gu, c => PAIRS[c]);
}

async function key(env) {
  const raw = await crypto.subtle.digest('SHA-256', enc.encode('lantern-pass:' + normalise(env.LANTERN_ANSWER)));
  return crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const unhex = s => new Uint8Array((s.match(/../g) || []).map(h => parseInt(h, 16)));

export function ready(env) {
  return !!env.LANTERN_ANSWER;
}

// compares through HMAC so the time taken says nothing about how close a guess was
export async function rightAnswer(env, answer) {
  const k = await key(env);
  const [a, b] = await Promise.all([normalise(answer), normalise(env.LANTERN_ANSWER)].map(s => crypto.subtle.sign('HMAC', k, enc.encode('answer:' + s))));
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

export async function passCookie(env) {
  const exp = Math.floor(Date.now() / 1000) + YEAR;
  const sig = hex(await crypto.subtle.sign('HMAC', await key(env), enc.encode('pass:' + exp)));
  return `${COOKIE}=${exp}.${sig}; Max-Age=${YEAR}; Path=/; Secure; HttpOnly; SameSite=Lax`;
}

export async function hasPass(request, env) {
  if (!ready(env)) return false;
  const m = new RegExp(`(?:^|;\\s*)${COOKIE}=(\\d+)\\.([0-9a-f]{64})`).exec(request.headers.get('Cookie') || '');
  if (!m || Number(m[1]) < Date.now() / 1000) return false;
  return crypto.subtle.verify('HMAC', await key(env), unhex(m[2]), enc.encode('pass:' + m[1]));
}
