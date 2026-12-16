/** Runs the chess player off the main thread so the campus never stutters while an opponent thinks. */
import { Brain, Chess, type Level } from './rules';
const brain = new Brain();
onmessage = (e: MessageEvent<{ id: number; moves: number[]; lv: Level }>) => { const g = new Chess(); for (const m of e.data.moves) g.play(m); postMessage({ id: e.data.id, ...brain.think(g, e.data.lv) }); };
