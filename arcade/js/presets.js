// What each project's cabinet looks like. The reasoning and sources are in arcade/STYLE.md.
//
// Order of say:
//   1. the project's own `arcade` key (lantern.json in its repo, or its entry in projects.json)
//   2. the house design below, for projects that have had a cabinet designed for them
//   3. the default: a plain black conversion-kit cabinet with a lettered marquee, a bezel
//      card and no side art, which is what most real machines of the decade were
//
// Keys a project may set under "arcade" (all optional):
//   form      "upright" | "deluxe" | "lowboy" | "darts" | "podium"
//   body      laminate colour of the cabinet (CSS colour); tmold: "black" | "red" | "yellow"
//   side      "decal" (art on the upper side, bare cabinet below) | "full" | "none"
//   voice     a lettering recipe from js/logo.js; plate: what the title sits on
//             ("scroll", "sign", or a CSS colour for a solid printed band)
//   maker     0, 1 or 2 (the fictional manufacturers); year: the year in the legal line
//   marquee   the words on the marquee (defaults to the short name)
//   controls  "stick" | "trackball" | "buzzers" | "keys" | "spinner"
//   vertical  true for a tall screen (the default for phone apps)
//   sideArt, marqueeArt   image paths, relative to site/, used in place of the house art
// What the screen plays is not a setting: each project's game is drawn in js/play/.
//   music     path of an mp3, relative to site/, played in place of the house tune
import { seeded } from './art.js';
import { VOICE_NAMES } from './logo.js';

const HOUSE = {
  'scout':                   { year: 1995, maker: 2, form: 'upright', body: '#123a26', tmold: 'black',  side: 'decal', voice: 'routed',  plate: 'sign',    band: .28, controls: 'keys' },
  'survivor-fantasy-league': { year: 1993, maker: 0, form: 'upright', body: '#0b0b0d', tmold: 'red',    side: 'full',  voice: 'stone',   plate: '#0b0b0d', band: .30, controls: 'stick' },
  'mutha-flippin':           { year: 1991, maker: 1, form: 'upright', body: '#1c3fae', tmold: 'yellow', side: 'full',  voice: 'block',   plate: '#f2c21a', band: .06, controls: 'stick' },
  'stoic-bot':               { year: 1991, maker: 1, form: 'podium',  body: '#0b0b0d', tmold: 'black',  side: 'decal', voice: 'incised', plate: '#d9c39a', band: .22, controls: 'keys' },
  'playoff-by-committee':    { year: 1994, maker: 0, form: 'deluxe',  body: '#0b0b0d', tmold: 'black',  side: 'full',  voice: 'varsity', plate: null,      band: .30, controls: 'trackball' },
  'chess-coach':             { year: 1989, maker: 2, form: 'lowboy',  body: '#0b0b0d', tmold: 'black',  side: 'decal', voice: 'scroll',  plate: 'scroll',  band: .50, controls: 'spinner' },
  'friendbets':              { year: 1990, maker: 0, form: 'upright', body: '#0b0b0d', tmold: 'red',    side: 'full',  voice: 'chisel',  plate: null,      band: .42, controls: 'stick' },
  'fauxcus':                 { year: 1990, maker: 1, form: 'upright', body: '#c01a22', tmold: 'black',  side: 'decal', voice: 'fatserif', plate: '#f2c21a', band: .22, controls: 'buzzers' },
  'faves-n-saves':           { year: 1990, maker: 2, form: 'upright', body: '#b9a6dc', tmold: 'black',  side: 'full',  voice: 'ice',     plate: '#ffffff', band: .30, controls: 'stick' },
  'comic-escape':            { year: 1990, maker: 0, form: 'upright', body: '#e9e6dc', tmold: 'yellow', side: 'decal', voice: 'toon',    plate: '#f2c21a', band: .08, controls: 'stick' },
  'mark-tank':               { year: 1995, maker: 1, form: 'upright', body: '#0b0b0d', tmold: 'black',  side: 'none',  voice: 'techno',  field: '#a9cdea', ink: '#e8286e', controls: 'buzzers' },
  'trivi-ya':                { year: 1990, maker: 2, form: 'podium',  body: 'wood',    tmold: 'black',  side: 'decal', voice: 'tiles',   plate: '#141414', band: .18, controls: 'buzzers' },
  'wanderlust-weaver':       { year: 1993, maker: 0, form: 'darts',   body: '#0b0b0d', tmold: 'black',  side: 'decal', voice: 'speed',   plate: '#12246e', band: .40, controls: 'buzzers' },
  'home-harmony-hub':        { year: 1992, maker: 1, form: 'upright', body: '#0b0b0d', tmold: 'black',  side: 'decal', voice: 'roman',   plate: '#1c3a9a', band: .12, controls: 'stick' },
  'benito-bowl':             { year: 1996, maker: 0, form: 'deluxe',  body: '#0b0b0d', tmold: 'red',    side: 'full',  voice: 'steel',   plate: '#c8141e', band: .50, controls: 'trackball' },
};
// colour fields a kit marquee was printed on
const FIELDS = ['#12246e', '#7a0d16', '#0e3a2a', '#141414', '#3a1a6a', '#b0420c'];

export function presetFor(project) {
  const words = `${project.title} ${(project.tags || []).join(' ')}`.toLowerCase(), r = seeded(project.slug);
  const pick = a => a[Math.floor(r() * a.length)];
  const kit = { year: 1989 + Math.floor(r() * 8), maker: Math.floor(r() * 3), form: 'upright', body: '#0b0b0d', tmold: 'black', side: 'none',
    voice: pick(['fire', 'chrome', 'block', 'speed', 'techno', 'slab', 'ice', 'steel']), field: pick(FIELDS), controls: pick(['stick', 'stick', 'buzzers', 'trackball']) };
  const house = HOUSE[project.slug] || {}, own = project.arcade && typeof project.arcade === 'object' ? project.arcade : {};
  const p = { ...kit, ...house, ...own };
  if (!VOICE_NAMES.includes(p.voice)) p.voice = kit.voice;
  p.house = !!HOUSE[project.slug];
  p.marquee = String(own.marquee || project.short || project.title);
  p.vertical = own.vertical ?? (p.form !== 'darts' && /phone|mobile/.test(words));
  p.seed = project.slug;
  return p;
}
