// /workbench/record: the Workbench's stereo asks here whether a disc is the one.
//   POST {"disc": "<id from workbench/discs.json>"}
// The right record is this view's buoy: it turns the bench on and gives the device the
// same pass the buoy gives, so the project apps under /projects/ open for it.
// Which record is right is not in this repository: it is the Pages secret
// WORKBENCH_RECORD (a disc id), copied in by the deploy from the GitHub secret of the
// same name. The pass itself still hangs on LANTERN_ANSWER (see ../lib/pass.js).
import { ready, passCookie } from '../lib/pass.js';

const json = (body, init = {}) => new Response(JSON.stringify(body), {
  ...init,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...(init.headers || {}) },
});
const enc = new TextEncoder();

// compared by digest, so the time taken says nothing about the guess
async function same(a, b) {
  const [x, y] = (await Promise.all([a, b].map(s => crypto.subtle.digest('SHA-256', enc.encode('record:' + s))))).map(d => new Uint8Array(d));
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

export async function onRequestPost({ request, env }) {
  if (!ready(env) || !env.WORKBENCH_RECORD) return json({ on: false, error: 'not set up' }, { status: 503 });
  let disc = '';
  try { disc = (await request.json()).disc; } catch { return json({ on: false }, { status: 400 }); }
  if (typeof disc !== 'string' || !/^[a-z0-9-]{1,80}$/.test(disc)) return json({ on: false }, { status: 400 });
  if (!(await same(disc, String(env.WORKBENCH_RECORD).trim()))) return json({ on: false });
  return json({ on: true }, { headers: { 'Set-Cookie': await passCookie(env) } });
}
