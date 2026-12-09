// The "Build it" flow: league link -> ESPN -> the kit's scripts (in the browser) -> seeding -> poster.
import { parseLeague, currentSeason, fetchLeague, EspnError } from './espn.js';
import * as py from './py.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SAMPLE = new URL('../kit/fantasy-playoff-by-committee/examples/sample-league/league.json', import.meta.url);

const st = {
  full: null,      // league.json as fetched, every finished week
  resume: null,    // resume.json for the chosen week
  auto: [],        // the committee's order
  order: [],       // the order shown (the user may have moved teams)
  legacy: true,
  you: null,
  shorts: {},
  show: null,
  posterHtml: '',
};
let busy = false, version = 0;

function status(text, spinning = false) {
  $('status').textContent = text;
  $('status').classList.toggle('busy', spinning);
}

function showError(html) {
  $('err').innerHTML = html;
  $('err').hidden = !html;
}

function setBusy(on) {
  busy = on;
  $('league-go').disabled = on;
  $('try-sample').disabled = on;
}

/* ---------- step 1: get the league ---------- */
async function start(getLeague) {
  if (busy) return;
  setBusy(true);
  showError('');
  py.load().catch(() => {});   // start the Python runtime while ESPN answers
  try {
    const league = await getLeague();
    const n = league.teams.length;
    if (n < 6 || n > 12) {
      throw new EspnError('size', `This league has ${n} teams. The poster and show are laid out for 6 to 12.`);
    }
    st.full = league;
    st.you = null; st.shorts = {}; st.newLeague = true;
    st.legacy = Boolean(league.history);
    status('Loading the committee (the first time takes a few seconds)…', true);
    await py.load();
    setupControls();
    await recompute();
    status('');
    for (const id of ['step-call', 'step-poster', 'step-video']) $(id).hidden = false;
    $('step-call').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  } catch (e) {
    status('');
    showError(errorHtml(e));
  } finally {
    setBusy(false);
  }
}

function errorHtml(e) {
  if (e instanceof EspnError) {
    if (e.kind === 'private') {
      return `<b>${esc(e.message)}</b><p>A website can only read public leagues. Your commissioner can make it public in ESPN's league settings ("viewable to public"), even just for a minute. Or download the kit below: on your own computer it reads private leagues too, with your ESPN login cookies, which never leave your machine.</p>`;
    }
    if (e.kind === 'missing') return `<b>${esc(e.message)}</b><p>Check the link, or add the season to it, like <code>&amp;seasonId=2025</code>.</p>`;
    return `<b>${esc(e.message)}</b>`;
  }
  return `<b>Something went wrong.</b><p>${esc(e.message || e)}</p>`;
}

$('league-form').addEventListener('submit', ev => {
  ev.preventDefault();
  const input = $('league-url');
  const p = parseLeague(input.value);
  if (!p) {
    input.setAttribute('aria-invalid', 'true');
    showError("<b>That doesn't look like an ESPN league link.</b><p>It should contain <code>leagueId=</code> and a number, like <code>https://fantasy.espn.com/football/league?leagueId=123456</code>.</p>");
    input.focus();
    return;
  }
  input.removeAttribute('aria-invalid');
  start(() => fetchLeague(p.id, { season: p.season || currentSeason(), onProgress: t => status(t, true) }));
});

$('try-sample').addEventListener('click', () => start(async () => {
  status('Loading the sample league…', true);
  const r = await fetch(SAMPLE);
  if (!r.ok) throw new Error('Could not load the sample league.');
  const d = await r.json();
  d.weeks_available = d.through_week;
  return d;
}));

/* ---------- step 2: the committee's call ---------- */
function setupControls() {
  const L = st.full;
  const weeks = L.weeks_available || L.through_week;
  $('through').innerHTML = Array.from({ length: weeks }, (_, i) => weeks - i)
    .filter(w => w >= 4).map(w => `<option value="${w}">${w}${w === weeks ? ' (latest)' : ''}</option>`).join('');
  $('legacy-wrap').hidden = !L.history;
  $('legacy').checked = st.legacy;
  $('you').innerHTML = '<option value="">None</option>' +
    [...L.teams].sort((a, b) => a.name.localeCompare(b.name)).map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('');
  const hs = L.history ? L.history.seasons : [];
  $('league-meta').textContent = [
    L.league, L.season, `${L.teams.length} teams`,
    hs.length ? `league history ${hs[0]}–${hs[hs.length - 1]}` : 'no league history',
    L.playoff_teams && L.playoff_teams !== 4 ? `seeded for a 4-team bracket (your league plays ${L.playoff_teams})` : '',
  ].filter(Boolean).join(' · ');
}

function leagueThrough(w) {
  const L = st.full;
  const games = L.games.filter(g => g.week <= w);
  return { ...L, games, through_week: w };
}

async function recompute() {
  const w = Number($('through').value) || st.full.through_week;
  st.resume = await py.resume(leagueThrough(w));
  st.auto = await py.seed(st.resume, st.legacy);
  st.order = [...st.auto];
  await redraw();
}

async function redraw() {
  const v = ++version;
  const show = await py.draft(st.resume, st.order, { legacy: st.legacy, you: st.you, shorts: st.shorts });
  if (v !== version) return;
  st.show = show;
  renderSeeds();
  renderShorts();
  st.posterHtml = await py.poster(show);
  if (v !== version) return;
  renderPoster();
}

function renderSeeds() {
  const teams = st.show.teams, p = st.show.league.playoff_spots;
  $('seeds').innerHTML = teams.map((t, i) => {
    const d = (t.espn_seed || t.seed) - t.seed;
    const mv = d > 0 ? `<span class="mv up" title="Up ${d} from ESPN">▲${d}</span>` : d < 0 ? `<span class="mv dn" title="Down ${-d} from ESPN">▼${-d}</span>` : '';
    const bb = t.tier === 'Blue blood' ? '<span class="bb">Blue blood</span>' : '';
    const lg = t.legacy_label && t.tier ? ` · ${esc(t.tier)}, ${esc(t.legacy_label.toLowerCase())}` : '';
    return `<li class="${i === p ? 'cut' : ''}" data-id="${t.id}">
      <span class="sd">${t.seed}${mv}</span>
      <span class="tm"><span class="mono" style="background:${esc(t.color)};color:${esc(t.ink)}">${esc(t.mono)}</span>
        <span><b>${esc(t.name)}</b><small>${esc(t.manager)}</small>
          <span class="facts">${bb}${esc(t.record)} · ${esc(t.vs_winning)} vs .500+ · SOS ${esc(t.sos)} · ESPN ${t.espn_seed ?? '–'}${lg}</span>
          <span class="why">${esc(t.why)}</span></span></span>
      <span class="mvbtns">
        <button type="button" data-move="-1" aria-label="Move ${esc(t.name)} up" ${i === 0 ? 'disabled' : ''}>▲</button>
        <button type="button" data-move="1" aria-label="Move ${esc(t.name)} down" ${i === teams.length - 1 ? 'disabled' : ''}>▼</button>
      </span></li>`;
  }).join('');
  $('reset-order').hidden = st.order.join() === st.auto.join();
}

$('seeds').addEventListener('click', ev => {
  const b = ev.target.closest('button[data-move]');
  if (!b || b.disabled) return;
  const id = Number(b.closest('li').dataset.id);
  const i = st.order.indexOf(id), j = i + Number(b.dataset.move);
  if (j < 0 || j >= st.order.length) return;
  [st.order[i], st.order[j]] = [st.order[j], st.order[i]];
  redraw().then(() => {   // keep focus on the same team's button after the list re-renders
    const again = $('seeds').querySelector(`li[data-id="${id}"] button[data-move="${b.dataset.move}"]`);
    (again && !again.disabled ? again : $('seeds').querySelector(`li[data-id="${id}"] button:not([disabled])`))?.focus();
  });
});

$('reset-order').addEventListener('click', () => { st.order = [...st.auto]; redraw(); });
$('through').addEventListener('change', () => recompute());
$('legacy').addEventListener('change', e => { st.legacy = e.target.checked; recompute(); });
$('you').addEventListener('change', e => { st.you = e.target.value ? Number(e.target.value) : null; redraw(); });

function renderShorts() {
  if (!st.newLeague) return;   // only when a league loads, so typing isn't interrupted
  st.newLeague = false;
  $('shorts').innerHTML = [...st.show.teams].sort((a, b) => a.name.localeCompare(b.name)).map(t =>
    `<label>${esc(t.name)}<input data-id="${t.id}" value="${esc(t.short)}" maxlength="16"></label>`).join('');
}
$('shorts').addEventListener('change', e => {
  const inp = e.target.closest('input[data-id]');
  if (!inp) return;
  const v = inp.value.replace(/[<>&"`]/g, '').trim();
  if (v) st.shorts[inp.dataset.id] = v; else delete st.shorts[inp.dataset.id];
  redraw();
});

/* ---------- step 3: the poster ---------- */
function renderPoster() {
  const f = $('poster');
  f.onload = () => {
    const h = f.contentDocument?.documentElement.scrollHeight || 6000;
    f.style.height = h + 'px';
    fit();
  };
  f.srcdoc = st.posterHtml;
}
function fit() {
  const f = $('poster'), box = $('pframe');
  const k = box.clientWidth / 1080;
  f.style.transform = `scale(${k})`;
  f.style.marginBottom = `${(parseFloat(f.style.height) || 0) * (k - 1)}px`;
}
new ResizeObserver(fit).observe($('pframe'));

const slug = () => (st.show?.league.short || 'league').toLowerCase().replace(/[^a-z0-9]+/g, '-');
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
$('dl-poster').addEventListener('click', () => download(`${slug()}-poster.html`, st.posterHtml, 'text/html'));
$('dl-show').addEventListener('click', () => download('show.json', JSON.stringify(st.show, null, 1), 'application/json'));
$('open-poster').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([st.posterHtml], { type: 'text/html' }));
  window.open(url, '_blank', 'noopener');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
});
$('copy-claude').addEventListener('click', async () => {
  const prompt = `Here's show.json for my fantasy football league, from the Fantasy Football Playoff By Committee kit (https://lanternbay.pages.dev/projects/playoff-by-committee/). The seeding and every number are final. Rewrite the words so they read like a TV playoff-rankings show: measured, confident, a little dry. That's each team's "why" (1–3 sentences) and "lower_third" (ALL CAPS, under 70 characters), every line in narration.lines (about 25–35 words, numbers spelled out), espn_changes, the quote, and the second footnote. Use only facts already in the file. If legacy decided a call, say so plainly. Give me back the complete show.json and nothing else.

\`\`\`json
${JSON.stringify(st.show, null, 1)}
\`\`\``;
  try {
    await navigator.clipboard.writeText(prompt);
    $('copy-note').textContent = 'Copied. Paste it into Claude, then save its answer as show.json.';
  } catch {
    download('prompt-for-claude.txt', prompt, 'text/plain');
    $('copy-note').textContent = "Your browser blocked copying, so the prompt downloaded as a text file instead.";
  }
});
