// Reads a public ESPN fantasy football league from the visitor's browser and returns
// league.json, the same shape the kit's fetch_espn.py writes. Read-only, no keys, nothing stored.
// ESPN's API answers browsers on other sites (it sends CORS headers), but only for public
// leagues: a private league needs the owner's ESPN cookies, which this page never asks for.

const BASE = 'https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl';

export class EspnError extends Error {
  constructor(kind, message) { super(message); this.kind = kind; }
}

/** League id and season from a pasted league link (or a bare id). null if there's no id. */
export function parseLeague(text) {
  const s = String(text || '').trim();
  if (/^\d{3,12}$/.test(s)) return { id: s, season: null };
  const id = (s.match(/[?&#]leagueId=(\d{3,12})/i) || [])[1];
  if (!id) return null;
  const season = (s.match(/[?&#]seasonId=(\d{4})/i) || [])[1];
  return { id, season: season ? Number(season) : null };
}

/** The most recent season: this year from August on, last year before that. */
export function currentSeason(now = new Date()) {
  return now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
}

// Team, manager and league names end up in HTML (the poster). Drop anything that could be markup.
const clean = s => String(s || '').replace(/&/g, ' and ').replace(/[<>"`]/g, '').replace(/\s+/g, ' ').trim();

const views = vs => vs.map(v => `view=${v}`).join('&');

async function get(url) {
  let res;
  try {
    res = await fetch(url, { credentials: 'omit', headers: { Accept: 'application/json' } });
  } catch {
    throw new EspnError('network', "Couldn't reach ESPN. Check your connection and try again.");
  }
  if (res.status === 401 || res.status === 403) {
    throw new EspnError('private', 'This league is private, so ESPN only shows it to its members.');
  }
  if (res.status === 404) throw new EspnError('missing', "ESPN doesn't have a league with that id for that season.");
  if (!res.ok) throw new EspnError('http', `ESPN answered with an error (${res.status}). Try again in a minute.`);
  try { return await res.json(); }
  catch { throw new EspnError('http', 'ESPN sent something other than league data. Try again in a minute.'); }
}

function managerName(t, members) {
  for (const oid of t.owners || []) {
    const m = members.get(oid) || {};
    const first = (m.firstName || '').trim();
    if (first) {
      return clean(first === first.toUpperCase() || first === first.toLowerCase()
        ? first.charAt(0).toUpperCase() + first.slice(1).toLowerCase() : first);
    }
    if (m.displayName) return clean(m.displayName);
  }
  return '';
}

/** One finished past season. Recent ones live at the usual address, older ones at leagueHistory. */
async function getPast(id, season) {
  try {
    return await get(`${BASE}/seasons/${season}/segments/0/leagues/${id}?${views(['mTeam', 'mSettings'])}`);
  } catch (e) {
    if (e.kind === 'private' || e.kind === 'network') throw e;
  }
  try {
    const d = await get(`${BASE}/leagueHistory/${id}?seasonId=${season}&${views(['mTeam', 'mSettings'])}`);
    return Array.isArray(d) ? d[0] || null : d;
  } catch { return null; }
}

/**
 * Fetch the league. Options: season, throughWeek (default: last finished week), history (past
 * seasons to pull, default 10), onProgress(text).
 */
export async function fetchLeague(id, { season = currentSeason(), throughWeek = null, history = 10, onProgress = () => {} } = {}) {
  onProgress(`Reading the ${season} season from ESPN…`);
  const d = await get(`${BASE}/seasons/${season}/segments/0/leagues/${id}?${views(['mSettings', 'mTeam', 'mMatchup'])}`);
  const settings = d.settings || {};
  const sched = settings.scheduleSettings || {};
  const regWeeks = sched.matchupPeriodCount || 99;
  const members = new Map((d.members || []).map(m => [m.id, m]));

  const teams = (d.teams || []).map(t => ({
    id: t.id,
    name: clean(t.name || `${t.location || ''} ${t.nickname || ''}`).split(/\s+/).filter(Boolean).join(' ') || `Team ${t.id}`,
    abbrev: clean(t.abbrev),
    manager: managerName(t, members),
    espn_seed: t.playoffSeed || null,
    owners: t.owners || [],
  }));

  const finished = (d.schedule || []).filter(m => m.matchupPeriodId && m.matchupPeriodId <= regWeeks
    && m.winner && m.winner !== 'UNDECIDED' && m.home && m.away);
  const lastWeek = finished.reduce((a, m) => Math.max(a, m.matchupPeriodId), 0);
  const upTo = throughWeek || lastWeek;
  const games = finished.filter(m => m.matchupPeriodId <= upTo).map(m => ({
    week: m.matchupPeriodId,
    home: m.home.teamId, home_score: Math.round((m.home.totalPoints || 0) * 100) / 100,
    away: m.away.teamId, away_score: Math.round((m.away.totalPoints || 0) * 100) / 100,
  })).sort((a, b) => a.week - b.week || a.home - b.home);
  if (!games.length) throw new EspnError('empty', `No finished regular-season games in ${season} yet.`);

  const league = {
    league: clean(settings.name) || `League ${id}`,
    season,
    source: 'ESPN',
    through_week: games.reduce((a, g) => Math.max(a, g.week), 0),
    playoff_teams: sched.playoffTeamCount || null,
    teams: teams.map(({ owners, ...t }) => t).sort((a, b) => a.id - b.id),
    games,
  };
  if (throughWeek) league.note = "espn_seed is ESPN's current seeding, which may be later than through_week.";

  // league history, matched to this season's teams by owner
  const prev = ((d.status || {}).previousSeasons || []).filter(y => y < season).sort((a, b) => b - a).slice(0, history);
  if (prev.length) {
    const ownerTo = new Map();
    for (const t of teams) for (const o of t.owners) if (!ownerTo.has(o)) ownerTo.set(o, t.id);
    const out = {}, got = [];
    for (const y of prev) {
      onProgress(`Reading league history: ${y}…`);
      let p;
      try { p = await getPast(id, y); } catch { break; }
      if (!p || !p.teams) continue;
      const spots = ((p.settings || {}).scheduleSettings || {}).playoffTeamCount || 0;
      let found = false;
      for (const t of p.teams) {
        const tid = (t.owners || []).map(o => ownerTo.get(o)).find(v => v !== undefined);
        if (tid === undefined) continue;
        const r = ((t.record || {}).overall) || {};
        const w = r.wins || 0, l = r.losses || 0, ti = r.ties || 0;
        if (!(w || l || ti)) continue;
        const seed = t.playoffSeed || 0;
        (out[tid] ||= []).push({ season: y, wins: w, losses: l, ties: ti,
          playoffs: Boolean(spots && seed && seed <= spots), finish: t.rankCalculatedFinal || t.rankFinal || null });
        found = true;
      }
      if (found) got.push(y);
    }
    if (got.length) {
      for (const rows of Object.values(out)) rows.sort((a, b) => a.season - b.season);
      league.history = { seasons: got.sort((a, b) => a - b), teams: out };
    }
  }
  league.weeks_available = lastWeek;   // for the page's week picker; the kit ignores it
  return league;
}
