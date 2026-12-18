/** Mog battle rivals. All of them are made up. They stand around Red Square and get harder in this order. */
import type { Look } from '../npc/chars';
export interface Rival {
  id: string; n: string; tag: string; look: Look; /** Spot in Red Square. */ x: number; z: number; anim: string;
  /** Average score per round (0 to 100): jaw, eyes, angle. */ skill: [number, number, number]; /** How fast the targets move for the player. */ hard: number;
  aura: number; /** Rounds they like (indexes into ROUNDS); these come up more often against them. */ fav?: number[]; hello: string[]; again: string[]; talk: string; win: string; lose: string;
}
export const RIVALS: Rival[] = [
  { id: 'mog_kyle', n: 'Kyle Vandermeer', tag: 'Has not unclenched since orientation', look: { shape: 'm0', outfit: 1, hair: 3, skin: 0, hairTint: '#553a2a', tint: '#cfd8e0', h: .99 }, x: -296, z: 230, anim: 'Idle_FoldArms_Loop', skill: [52, 38, 44], hard: .75, aura: 60, fav: [0, 4],
    hello: ['*|He points at his jaw. Then at your jaw. Then he shakes his head.', 'them|Mmmf.', '*|His tongue is glued to the roof of his mouth. He has been like this since September.'], again: ['them|Mmmf?', '*|He has practiced. You can hear his teeth.'], talk: 'Mmmf.', win: 'Mmmmmmmf.', lose: 'I can talk again. It’s awful.' },
  { id: 'mog_bianca', n: 'Bianca Voss', tag: 'Last blinked in October', look: { shape: 'f1', outfit: 3, hair: 3, skin: 2, hairTint: '#3a2e29', h: .98 }, x: -279, z: 227, anim: 'Idle_Loop', skill: [54, 70, 56], hard: 1, aura: 110, fav: [1, 5],
    hello: ['them|You blinked. Twice, just now. I counted.', 'them|I stared down a campus goose once. It moved to Portland.'], again: ['them|You’re back. Your eyelids are already tired.'], talk: 'Blink. I dare you.', win: 'That’s what I thought.', lose: 'Something’s in my eye. It’s your face.' },
  { id: 'mog_brock', n: 'Brock Tamblyn', tag: 'Has to turn sideways for doors', look: { shape: 'm1', outfit: 5, hair: 0, skin: 5, hairTint: '#3a2e29', tint: '#c9e0cf', h: 1.08 }, x: -273, z: 242, anim: 'Idle_FoldArms_Loop', skill: [74, 60, 66], hard: 1.2, aura: 180, fav: [4, 7],
    hello: ['them|Sorry, didn’t see you. I only see things at my height.', 'them|I don’t block your sun on purpose. It’s just how I stand.'], again: ['them|Round two? Bring a stool.'], talk: 'How’s the weather down there?', win: 'Stand up. Oh. You are.', lose: 'I feel… five foot nine.' },
  { id: 'mog_lumen', n: 'DJ Lumen', tag: 'Hears a beat in the fire alarm', look: { shape: 'm1', outfit: 2, hair: 2, skin: 3, hairTint: '#1d1a18', tint: '#2b2b33', h: 1.01 }, x: -284, z: 222, anim: 'Dance_Shuffle', skill: [62, 72, 64], hard: 1.3, aura: 230, fav: [4, 3],
    hello: ['them|Your heartbeat is off tempo. I can hear it from here.', 'them|I flex in 4/4. You flex in panic.'], again: ['them|Back for the remix?'], talk: 'Drop the beat. Or just drop.', win: 'Mic. Dropped. On you.', lose: 'The bass… it left me.' },
  { id: 'mog_marisol', n: 'Marisol Vega', tag: 'Fashion major, judges your socks', look: { shape: 'f0', outfit: 4, hair: 4, skin: 1, hairTint: '#2a1810', tint: '#c03a6a', h: 1 }, x: -306, z: 236, anim: 'Idle_FoldArms_Loop', skill: [70, 66, 74], hard: 1.35, aura: 270, fav: [6, 7],
    hello: ['them|Who dressed you? I want their name for my report.', 'them|I walked into Red Square once. It has been a runway since.'], again: ['them|Same outfit? Brave.'], talk: 'Turn around. Slowly. No.', win: 'Next season, maybe.', lose: 'I need to rethink… everything.' },
  { id: 'mog_thorne', n: 'Professor Adonis Thorne', tag: 'Endowed Chair of Symmetry', look: { shape: 'm0', outfit: 7, hair: 1, skin: 4, hairTint: '#85858c', h: 1.04 }, x: -301, z: 246, anim: 'Idle_Loop', skill: [80, 78, 82], hard: 1.45, aura: 320, fav: [2, 6],
    hello: ['them|My left profile has its own office hours.', 'them|I do not grade on a curve. I grade on a jawline.'], again: ['them|Retaking the course? How brave.'], talk: 'Class is in session.', win: 'See me after class. In fact, just see me.', lose: 'I must… resign the chair.' },
];
export const RANKS: [number, string][] = [[0, 'Background character'], [60, 'Main character'], [170, 'Certified mogger'], [350, 'Aura landlord'], [670, 'Face of campus']];
export const rankOf = (aura: number) => { let r = RANKS[0][1]; for (const [a, n] of RANKS) if (aura >= a) r = n; return r; };
export const ROUNDS = [
  { n: 'Jawline', how: 'Hold {k} to lift the tongue. Stay in the gold.', good: ['Cuts glass.', 'Cuts glass and the person holding it.', 'You could open mail with that.'], bad: ['Soft launch.', 'More of a suggestion.', 'That’s a neck.'] },
  { n: 'Eye contact', how: 'Press {k} when the ring closes. Do not blink.', good: ['Didn’t blink. Didn’t even think about it.', 'A pigeon looked away.', 'Colder than the fountain.'], bad: ['Blinked like a turn signal.', 'Looked at the floor. The floor won.', 'Watery.'] },
  { n: 'The angle', how: 'Turn with {a} and {d}. Find the light and hold it.', good: ['The sun asked for a photo.', 'Every side is the good side.', 'Golden hour started because of this.'], bad: ['Driver’s license lighting.', 'Front camera, opened by accident.', 'There was light. You were elsewhere.'] },
  { n: 'Pose-off', how: 'Hit {a}, {d} or {k} as each arrow reaches the middle.', good: ['Vogue called.', 'The statue on the Quad took notes.', 'Frame it.'], bad: ['That was a stretch, not a pose.', 'Elbows everywhere.', 'Mannequin energy, but the sad kind.'] },
  { n: 'Rhythm flex', how: 'Flex with {a} or {d} when each ring closes.', good: ['The beat flexed back.', 'Biceps in 4/4 time.', 'A drummer wept.'], bad: ['Off the beat. Off the planet.', 'Flexed in a different song.', 'Arms filed a complaint.'] },
  { n: 'Staring contest', how: 'Hold {k} to keep your eyes open. Itch? Tap the arrow without letting go.', good: ['Eyes like a lighthouse.', 'Didn’t blink. Might never again.', 'The fountain dried up first.'], bad: ['Blinked. Loudly.', 'Watery and losing.', 'Your eyelids won this one.'] },
  { n: 'Outfit showdown', how: 'Pick with {a} or {d}. Listen to what the crowd wants.', good: ['The fit is fitting.', 'Drip detected.', 'A stylist fainted.'], bad: ['Dressed by a raccoon.', 'Laundry day energy.', 'Bold choice. Wrong, but bold.'] },
  { n: 'Walk-up entrance', how: 'Press {k} as the needle crosses the gold. Five strides.', good: ['Runway ready.', 'The ground felt honoured.', 'Main character walk.'], bad: ['Tripped on nothing.', 'Shopping cart walk.', 'Was that a shuffle?'] },
] as const;
