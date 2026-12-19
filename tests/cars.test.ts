import { WIRE, SECRET } from '../src/vehicles/models';
// @ts-ignore plain JavaScript
import { SECRET as NUMBER } from '../server/move.js';
import { push, sweep, type Box } from '../src/vehicles/hit';
const car = (x: number, z: number, yaw = 0): Box => ({ x, y: 0, z, yaw, l: 2, w: .9 }), ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
export function carsThatTouchArePushedApart() { const a = car(0, 0), b = car(.5, 3), p = push(a, b)!; ok(!!p, 'overlap missed'); ok(!push({ ...a, x: a.x + p.x * 1.001, z: a.z + p.z * 1.001 }, b), 'still overlapping after the push'); }
export function crossedCarsTouch() { ok(!!push(car(0, 0), car(0, 2.5, Math.PI / 2)), 'crossed overlap missed'); ok(!push(car(0, 0), car(0, 3.1, Math.PI / 2)), 'false hit'); }
export function bridgesDoNotCollide() { ok(!push(car(0, 0), { ...car(0, 0), y: 5 }), 'hit a car on the bridge above'); }
export function fastCarsDoNotTunnel() { const k = sweep(car(0, 0), 0, 30, [car(0, 12, Math.PI / 2)]); ok(k * 30 < 9.2 && k * 30 > 8.5, `stopped at ${k * 30}`); }
export function overlappingCarCanLeave() { ok(sweep(car(0, 0), 0, -3, [car(0, 3)]) === 1, 'stuck'); }
export function serverKnowsTheSecretCar() { ok(WIRE.indexOf(SECRET) === NUMBER, `the secret car is number ${WIRE.indexOf(SECRET)}, the server expects ${NUMBER}`); }
