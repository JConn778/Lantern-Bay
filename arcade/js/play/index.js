// The game each project's cabinet plays while it waits for a coin. One hand-drawn, self-playing
// game per project, about what that project does, each a twenty second loop. Never screenshots.
import { chess, trivia, tank, committee } from './table.js';
import { kickoff, bets, draft, scout } from './field.js';
import { flip, house, dart, faves } from './street.js';
import { stoic, comic, focus } from './ideas.js';
import { runnerFor } from './runner.js';
export const LOOP = 20;
export const PLAY = { 'chess-coach': chess, 'trivi-ya': trivia, 'mark-tank': tank, 'playoff-by-committee': committee, 'benito-bowl': kickoff, 'friendbets': bets, 'survivor-fantasy-league': draft, 'scout': scout, 'mutha-flippin': flip, 'home-harmony-hub': house, 'wanderlust-weaver': dart, 'faves-n-saves': faves, 'stoic-bot': stoic, 'comic-escape': comic, 'fauxcus': focus };
export const gameFor = project => PLAY[project.slug] || runnerFor(project);
