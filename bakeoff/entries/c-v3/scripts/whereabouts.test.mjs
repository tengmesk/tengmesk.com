import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/whereabouts.js', import.meta.url), 'utf8');
const whereabouts = new Function(`${src}; return whereabouts;`)();
const data = {
  updated: '2026-11-24', base: 'London', now: { city: 'Los Angeles', country: 'US', until: '2026-12' },
  next: [
    { city: 'Istanbul', from: '2026-12-05', to: '2026-12-07' }, { city: 'Tbilisi', from: '2026-12-07', to: '2026-12-15' },
    { city: 'London', from: '2026-12-15', to: '2026-12-21' }, { city: 'Chester', from: '2026-12-21', to: '2026-12-28' },
  ],
};
const on = (d, x = data) => { const w = whereabouts(x, d); return [w.city, w.next.map((t) => t.city).join(), w.home?.city ?? null]; };
test('the "now" city holds until the next trip starts', () => assert.deepEqual(on('2026-12-04'), ['Los Angeles', 'Istanbul,Tbilisi,London', null]));
test('on a changeover day the new city wins', () => assert.deepEqual(on('2026-12-07'), ['Tbilisi', 'London,Chester', null]));
test('stale "now" is ignored once later trips cover today', () => assert.deepEqual(on('2026-12-24'), ['Chester', '', 'London']));
test('last day of the last trip still counts', () => assert.equal(on('2026-12-28')[0], 'Chester'));
test('no trip today means base, and nothing past is shown', () => assert.deepEqual(on('2026-12-29'), ['London', '', null]));
test('tbc entries and open ends do not break it', () => {
  const x = { updated: '2027-01-05', base: 'London', now: { city: 'Miami', until: 'tbc' }, next: [{ city: 'tbc', from: 'tbc', to: 'tbc' }] };
  assert.equal(on('2027-01-10', x)[0], 'Miami');
  assert.equal(on('2027-02-10', x)[0], 'London');
});
test('empty file falls back to base', () => assert.equal(on('2027-01-10', { base: 'London' })[0], 'London'));
