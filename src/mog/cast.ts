/** Mog battle rivals. All of them are made up. They stand around Red Square and get harder in this order. */
import type { Look } from '../npc/chars';
export interface Rival {
  id: string; n: string; tag: string; look: Look; /** Spot in Red Square. */ x: number; z: number; anim: string;
  /** Average score per round (0 to 100): jaw, eyes, angle. */ skill: [number, number, number]; /** How fast the targets move for the player. */ hard: number;
  aura: number; hello: string[]; again: string[]; talk: string; win: string; lose: string;
}
export const RIVALS: Rival[] = [
  { id: 'mog_kyle', n: 'Kyle Vandermeer', tag: 'Has not unclenched since orientation', look: { shape: 'm0', outfit: 1, hair: 3, skin: 0, hairTint: '#553a2a', tint: '#cfd8e0', h: .99 }, x: -296, z: 230, anim: 'Idle_FoldArms_Loop', skill: [52, 38, 44], hard: .75, aura: 60,
    hello: ['*|He points at his jaw. Then at your jaw. Then he shakes his head.', 'them|Mmmf.', '*|His tongue is glued to the roof of his mouth. He has been like this since September.'], again: ['them|Mmmf?', '*|He has practiced. You can hear his teeth.'], talk: 'Mmmf.', win: 'Mmmmmmmf.', lose: 'I can talk again. It’s awful.' },
  { id: 'mog_bianca', n: 'Bianca Voss', tag: 'Last blinked in October', look: { shape: 'f1', outfit: 3, hair: 3, skin: 2, hairTint: '#3a2e29', h: .98 }, x: -279, z: 227, anim: 'Idle_Loop', skill: [54, 70, 56], hard: 1, aura: 110,
    hello: ['them|You blinked. Twice, just now. I counted.', 'them|I stared down a campus goose once. It moved to Portland.'], again: ['them|You’re back. Your eyelids are already tired.'], talk: 'Blink. I dare you.', win: 'That’s what I thought.', lose: 'Something’s in my eye. It’s your face.' },
  { id: 'mog_brock', n: 'Brock Tamblyn', tag: 'Has to turn sideways for doors', look: { shape: 'm1', outfit: 5, hair: 0, skin: 5, hairTint: '#3a2e29', tint: '#c9e0cf', h: 1.08 }, x: -273, z: 242, anim: 'Idle_FoldArms_Loop', skill: [74, 60, 66], hard: 1.2, aura: 180,
    hello: ['them|Sorry, didn’t see you. I only see things at my height.', 'them|I don’t block your sun on purpose. It’s just how I stand.'], again: ['them|Round two? Bring a stool.'], talk: 'How’s the weather down there?', win: 'Stand up. Oh. You are.', lose: 'I feel… five foot nine.' },
  { id: 'mog_thorne', n: 'Professor Adonis Thorne', tag: 'Endowed Chair of Symmetry', look: { shape: 'm0', outfit: 7, hair: 1, skin: 4, hairTint: '#85858c', h: 1.04 }, x: -301, z: 246, anim: 'Idle_Loop', skill: [80, 78, 82], hard: 1.45, aura: 320,
    hello: ['them|My left profile has its own office hours.', 'them|I do not grade on a curve. I grade on a jawline.'], again: ['them|Retaking the course? How brave.'], talk: 'Class is in session.', win: 'See me after class. In fact, just see me.', lose: 'I must… resign the chair.' },
];
export const RANKS: [number, string][] = [[0, 'Background character'], [60, 'Main character'], [170, 'Certified mogger'], [350, 'Aura landlord'], [670, 'Face of campus']];
export const rankOf = (aura: number) => { let r = RANKS[0][1]; for (const [a, n] of RANKS) if (aura >= a) r = n; return r; };
export const ROUNDS = [
  { n: 'Jawline', how: 'Hold {k} to lift the tongue. Stay in the gold.', good: ['Cuts glass.', 'Cuts glass and the person holding it.', 'You could open mail with that.'], bad: ['Soft launch.', 'More of a suggestion.', 'That’s a neck.'] },
  { n: 'Eye contact', how: 'Press {k} when the ring closes. Do not blink.', good: ['Didn’t blink. Didn’t even think about it.', 'A pigeon looked away.', 'Colder than the fountain.'], bad: ['Blinked like a turn signal.', 'Looked at the floor. The floor won.', 'Watery.'] },
  { n: 'The angle', how: 'Turn with {a} and {d}. Find the light and hold it.', good: ['The sun asked for a photo.', 'Every side is the good side.', 'Golden hour started because of this.'], bad: ['Driver’s license lighting.', 'Front camera, opened by accident.', 'There was light. You were elsewhere.'] },
] as const;
