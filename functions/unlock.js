// /unlock: the buoy's answer goes here.
//   GET  says whether this device already holds a pass: {"pass": true|false}
//   POST {"answer": "..."} checks the answer; a right one is given a pass.
import { ready, rightAnswer, passCookie, hasPass } from './lib/pass.js';

const json = (body, init = {}) => new Response(JSON.stringify(body), {
  ...init,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...(init.headers || {}) },
});

export async function onRequestGet({ request, env }) {
  return json({ pass: await hasPass(request, env) });
}

export async function onRequestPost({ request, env }) {
  if (!ready(env)) return json({ pass: false, error: 'not set up' }, { status: 503 });
  let answer = '';
  try { answer = (await request.json()).answer; } catch { return json({ pass: false }, { status: 400 }); }
  if (typeof answer !== 'string' || answer.length > 64) return json({ pass: false }, { status: 400 });
  if (!(await rightAnswer(env, answer))) return json({ pass: false }, { status: 403 });
  return json({ pass: true }, { headers: { 'Set-Cookie': await passCookie(env) } });
}
