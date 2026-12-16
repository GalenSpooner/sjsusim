/** Chess players on the Quad. All of them are made up. Each has a table on the lawn and they get stronger in this order. */
import type { Look } from '../npc/chars';
import type { Level } from './rules';
export interface Player {
  id: string; n: string; tag: string; look: Look; level: string; lv: Level; /** Strength on the Quad's own ladder. */ rating: number; /** Shortest and longest pause before a move, in seconds. */ pace: [number, number];
  hello: string[]; again: string[]; start: string; check: string; takes: string; lost: string; idle: string[]; win: string; lose: string; draw: string;
}
export const PLAYERS: Player[] = [
  { id: 'chess_wally', n: 'Wally Pruitt', tag: 'Learned the rules on Tuesday', level: 'Easy', rating: 600, lv: { depth: 2, ms: 400, noise: 130, slip: .16 }, pace: [1, 2.6], look: { shape: 'm0', outfit: 2, hair: 2, skin: 3, hairTint: '#8f6640', tint: '#c9e0cf', h: 1 },
    hello: ['them|Oh good, a person. The squirrel and I were down to one piece each.', 'them|The horse goes in an L. I have that one locked in.'], again: ['them|I read the back of the box since last time.'], start: 'Good luck. I will also need it.', check: 'Check! I think. Is that check?', takes: 'Mine now. Sorry, little guy.', lost: 'I had plans for that one.', idle: ['The grass is winning.', 'Take your time. I do.', 'That cloud looks like a bishop.'], win: 'I won? Nobody touch anything. I want a picture.', lose: 'That was beautiful. What happened?', draw: 'Nobody lost. Best kind.' },
  { id: 'chess_marisol', n: 'Marisol Quint', tag: 'Plays between classes', level: 'Medium', rating: 1000, lv: { depth: 3, ms: 600, noise: 62, slip: .04 }, pace: [1.2, 3.4], look: { shape: 'f0', outfit: 0, hair: 4, skin: 2, hairTint: '#3a2e29', tint: '#ffe9c9', h: .98 },
    hello: ['them|I have forty minutes and a sandwich. Sit.', 'them|If I look away I’m not bored. I’m watching the trees.'], again: ['them|Same table, same sandwich.'], start: 'No rush.', check: 'Check. No hurry.', takes: 'That was just sitting there.', lost: 'Fair. I saw it late.', idle: ['Smell that? Somebody mowed.', 'Best classroom on campus.', 'You can think out loud. I won’t listen.'], win: 'Good game. Want half a sandwich?', lose: 'Okay. That last part was lovely.', draw: 'Even. Like the sandwich halves.' },
  { id: 'chess_teodor', n: 'Teodor Hale', tag: 'Dreams in algebraic notation', level: 'Hard', rating: 1450, lv: { depth: 5, ms: 900, noise: 16, slip: 0 }, pace: [1.6, 4.5], look: { shape: 'm1', outfit: 3, hair: 1, skin: 1, hairTint: '#3a2e29', tint: '#cfd8e0', h: 1.02 },
    hello: ['them|Please. The white pieces are warm from the sun.', 'them|I play slowly. The lawn plays slower.'], again: ['them|I have been thinking about your seventh move.'], start: 'Let’s see where it goes.', check: 'Check.', takes: 'I’ll look after it.', lost: 'Yes. I would have done the same.', idle: ['Listen. No phones.', 'A quiet move is still a move.', 'The shadows have gone two squares since we sat down.'], win: 'Thank you for the game. Truly.', lose: 'I will replay that one tonight, happily.', draw: 'A perfect place to stop.' },
  { id: 'chess_fenn', n: 'Professor Odile Fenn', tag: 'Retired twice, undefeated in spring', level: 'Very hard', rating: 1850, lv: { depth: 14, ms: 1500, noise: 0, slip: 0 }, pace: [2, 5], look: { shape: 'f1', outfit: 4, hair: 0, skin: 4, hairTint: '#85858c', tint: '#d8c9ff', h: .97 },
    hello: ['them|I taught here for forty years. Now I do something useful.', 'them|Mind the pollen on the king.'], again: ['them|Ah. My favorite student came back for the exam.'], start: 'Breathe first. Then move.', check: 'Check, dear.', takes: 'Thank you.', lost: 'Good. Very good.', idle: ['These trees were here before my tenure.', 'You’re holding your breath. Let it go.', 'There is always one more idea in the position.'], win: 'You held on longer than most deans.', lose: 'Well. Full marks.', draw: 'We shall call it peace.' },
];
/** Where each table stands on the lawn. yaw turns the table: the visitor's chair is on its local +z side. */
export const SPOTS = [{ x: -131.5, z: 76.5, yaw: .5 }, { x: -138.5, z: 71.5, yaw: 2.2 }, { x: -139, z: 83, yaw: -.65 }, { x: -143.5, z: 90, yaw: 1.2 }, /* the open table, for two players */ { x: -134.5, z: 83.5, yaw: 2.6 }];
/** Keeps picnics and strollers off the tables. */
/** The table with no one sitting at it. Two players who challenge each other sit down here. */
export const OPEN = 4;
export const onLawn = (x: number, z: number) => SPOTS.some(s => Math.abs(s.x - x) < 3.2 && Math.abs(s.z - z) < 3.2);
export const START_RATING = 800;
/** New rating after a game. score is 1 for a win, half for a draw, 0 for a loss. */
export const rate = (me: number, them: number, score: number) => Math.max(100, Math.round(me + 40 * (score - 1 / (1 + 10 ** ((them - me) / 400)))));
