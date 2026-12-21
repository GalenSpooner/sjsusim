/** What the home screen says is new. */
import { btn, h } from './dom';

const NEWS: [string, string][] = [
  ['Welcome to San José State', 'A walkable campus and downtown San Jose, built from real map, elevation and aerial data.'],
  ['Tower Hall', 'The clock tower is the landmark of the title screen. Look for it from Tower Lawn.'],
  ['Spartan blue and gold', 'New colors, new names, and a city map in the phone.'],
  ['Spartan Tour', 'Real campus landmarks with short facts, and a stamp on your phone for each visit. This is rolling out as the revamp lands.'],
  ['Old modes', 'UW-era modes are being removed. The ones that remain are marked in the changelog.'],
];

export function news(): HTMLElement {
  const a = h('aside', 'news'), list = h('ul'); a.setAttribute('aria-label', 'What is new'); list.tabIndex = 0;
  for (const [name, text] of NEWS) { const li = h('li'); li.append(h('b', '', name), h('span', '', text)); list.append(li); }
  list.append(h('li', 'fix', 'Work in progress: more landmarks, street furniture, and San Jose activities are on the way. See docs/SJSU_REVAMP_PLAN.md.'));
  const head = h('div'), fold = btn('Hide', () => { const off = a.classList.toggle('off'); fold.textContent = off ? 'Show' : 'Hide'; fold.setAttribute('aria-expanded', String(!off)); }, ''); fold.setAttribute('aria-expanded', 'true');
  head.append(h('h2', '', 'What’s new'), fold); a.append(head, list); return a;
}
