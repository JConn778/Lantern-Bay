// What each project's cabinet looks and sounds like.
//
// Order of say:
//   1. the project's own `arcade` key (lantern.json in its repo, or its entry in projects.json)
//   2. the house preset below for its island kind, so a project that already has an island
//      gets a cabinet in the same spirit with no extra work
//   3. a default worked out from its title and tags: every project gets a good cabinet
//
// Keys a project may set under "arcade" (all optional):
//   form      "upright" | "deluxe" | "lowboy" | "darts" | "podium"
//   colors    three CSS colours: body, accent, highlight
//   pattern   "stripes" "bolts" "grid" "checker" "confetti" "flames" "waves" "halftone" "stars"
//   motif     "knight" "dart" "football" "torch" "magnifier" "house" "burst" "briefcase" "columns"
//             "pricetag" "star" "ticket" "bubbles" "trophy" "bolt"   (anything else: the title's initial)
//   controls  "stick" | "trackball" | "buzzers" | "keys" | "spinner"
//   marquee   the words on the marquee (defaults to the short name)
//   vertical  true for a tall screen (the default for phone apps)
//   music     path of an mp3, relative to the project's site/, played in place of the house tune
//   screens   image paths, relative to the project's site/, shown in the attract loop
//             ahead of the automatic captures
//   sideArt, marqueeArt   image paths, relative to site/, used in place of the house prints
import { seeded, PATTERN_NAMES, NEON } from './art.js';

const HOUSE = {
  stadium:     { form: 'deluxe',  colors: ['#7a0d16', '#ffc21a', '#ffffff'], pattern: 'stripes',  motif: 'trophy',    controls: 'trackball' },
  halftime:    { form: 'deluxe',  colors: ['#0b5a2a', '#ffffff', '#f7f01c'], pattern: 'stripes',  motif: 'football',  controls: 'trackball' },
  chessgarden: { form: 'lowboy',  colors: ['#10131a', '#e9e1c6', '#4dff6a'], pattern: 'checker',  motif: 'knight',    controls: 'spinner' },
  mansion:     { form: 'upright', colors: ['#0d3b2a', '#f0c24a', '#ffffff'], pattern: 'stars',    motif: 'briefcase', controls: 'buzzers' },
  boardwalk:   { form: 'upright', colors: ['#ff4fa3', '#19e3ff', '#fff36b'], pattern: 'waves',    motif: 'ticket',    controls: 'stick' },
  focus:       { form: 'upright', colors: ['#3a1a7a', '#ff7a1a', '#ffffff'], pattern: 'halftone', motif: 'bubbles',   controls: 'keys' },
  sorting:     { form: 'upright', colors: ['#1b3fd6', '#f7f01c', '#ff2fa8'], pattern: 'confetti', motif: 'star',      controls: 'stick' },
  stoa:        { form: 'podium',  colors: ['#e8e4da', '#1d3fae', '#c9973f'], pattern: 'grid',     motif: 'columns',   controls: 'keys' },
  comic:       { form: 'upright', colors: ['#f7d11c', '#e3202b', '#111111'], pattern: 'halftone', motif: 'burst',     controls: 'stick' },
  flipyard:    { form: 'upright', colors: ['#ff7a1a', '#0fb5a6', '#fff7d6'], pattern: 'bolts',    motif: 'pricetag',  controls: 'stick' },
  tribal:      { form: 'upright', colors: ['#12381c', '#ff7a1a', '#f7f01c'], pattern: 'flames',   motif: 'torch',     controls: 'stick' },
  lookout:     { form: 'upright', colors: ['#0f2a2e', '#ffb22e', '#4dff6a'], pattern: 'grid',     motif: 'magnifier', controls: 'keys' },
  trivianight: { form: 'podium',  colors: ['#c4127a', '#f7f01c', '#19e3ff'], pattern: 'stars',    motif: '?',         controls: 'buzzers' },
  dartmap:     { form: 'darts',   colors: ['#10204f', '#ff2a3c', '#f4f6ff'], pattern: 'grid',     motif: 'dart',      controls: 'buzzers' },
  househalf:   { form: 'upright', colors: ['#0e6a6a', '#ff8b5a', '#fff2cf'], pattern: 'waves',    motif: 'house',     controls: 'stick' },
};

// words in a project's tags and title that hint at a motif, for projects with no preset
const HINTS = [
  [/chess/, 'knight'], [/football|bowl|kickoff/, 'football'], [/trivia|quiz/, '?'], [/travel|flight|trip/, 'dart'],
  [/search|rank|seo|track/, 'magnifier'], [/home|house|room/, 'house'], [/comic|draw/, 'burst'], [/league|playoff|champ/, 'trophy'],
  [/price|resale|shop|inventory/, 'pricetag'], [/bet|wager|ticket/, 'ticket'], [/chat|persona|talk|focus/, 'bubbles'],
  [/philosophy|history|citation/, 'columns'], [/pitch|invest|negotiat|business/, 'briefcase'], [/fav|saved|star/, 'star'], [/survivor|camp|fire/, 'torch'],
];
const PALETTES = [
  ['#2a0f6b', NEON.pink, NEON.cyan], ['#06304a', NEON.yellow, NEON.pink], ['#5a0a2e', NEON.orange, NEON.yellow],
  ['#0a3a2a', NEON.green, NEON.white], ['#141a5e', NEON.cyan, NEON.orange], ['#3b0b52', NEON.yellow, NEON.green],
];

export function presetFor(project) {
  const words = `${project.title} ${(project.tags || []).join(' ')}`.toLowerCase();
  const r = seeded(project.slug);
  const pick = a => a[Math.floor(r() * a.length)];
  const base = {
    form: pick(['upright', 'upright', 'upright', 'podium', 'deluxe']),
    colors: pick(PALETTES), pattern: pick(PATTERN_NAMES),
    motif: (HINTS.find(([re]) => re.test(words)) || [])[1] || 'letter',
    controls: pick(['stick', 'stick', 'trackball', 'buzzers', 'keys']),
  };
  const house = HOUSE[project.island && project.island.kind] || {};
  const own = project.arcade && typeof project.arcade === 'object' ? project.arcade : {};
  const p = { ...base, ...house, ...own };
  if (!Array.isArray(p.colors) || p.colors.length < 3) p.colors = base.colors;
  p.marquee = String(own.marquee || project.short || project.title);
  p.letter = (p.marquee.match(/[A-Za-z0-9]/) || ['?'])[0].toUpperCase();
  p.vertical = own.vertical ?? (p.form !== 'darts' && /phone|mobile/.test(words));
  p.seed = project.slug;
  return p;
}
