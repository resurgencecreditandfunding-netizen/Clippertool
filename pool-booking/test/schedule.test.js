import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMonth, weeksOfMonth, weekday, publicView, normalizeConfig, autoBlockedDays, dayStatus,
} from '../src/schedule.js';

const TODAY = '2026-12-14';
const allDays = (v) => v.weeks.flatMap((w) => w.days);
const slots = (v) => allDays(v).filter((d) => d.slot);
// Release everything so pattern tests are not affected by phased release.
const OPEN_ALL = { visibleWeeks: 9, manualBlocks: [] };

test('weeks are Monday-based and only hold weekdays inside the month', () => {
  const w = weeksOfMonth('2027-01');
  assert.equal(w[0].weekStart, '2026-12-28');
  assert.deepEqual(w[0].dates, ['2027-01-01']);
  assert.equal(w.length, 5);
  for (const week of w) for (const d of week.dates) {
    assert.ok(d.startsWith('2027-01'));
    assert.ok(weekday(d) <= 5);
  }
});

test('defaults: January 3/week, February and March 2/week', () => {
  assert.equal(normalizeConfig('2027-01').pattern, 3);
  assert.equal(normalizeConfig('2027-02').pattern, 2);
  assert.equal(normalizeConfig('2027-03').pattern, 2);
  assert.equal(normalizeConfig('2027-01').visibleWeeks, 2);
});

test('pattern 3 = Mon/Wed/Fri, 2 = Tue/Thu, 1 = chosen day, 0 = none', () => {
  const v3 = buildMonth('2027-02', { ...OPEN_ALL, pattern: 3 }, { today: TODAY });
  assert.deepEqual([...new Set(slots(v3).map((d) => d.weekday))].sort(), [1, 3, 5]);
  assert.equal(slots(v3).length, 12);

  const v2 = buildMonth('2027-02', { ...OPEN_ALL, pattern: 2 }, { today: TODAY });
  assert.deepEqual([...new Set(slots(v2).map((d) => d.weekday))].sort(), [2, 4]);
  assert.equal(slots(v2).length, 8);

  const v1 = buildMonth('2027-02', { ...OPEN_ALL, pattern: 1, singleDay: 4 }, { today: TODAY });
  assert.ok(slots(v1).every((d) => d.weekday === 4));
  assert.equal(slots(v1).length, 4);

  const v0 = buildMonth('2027-02', { ...OPEN_ALL, pattern: 0 }, { today: TODAY });
  assert.equal(slots(v0).length, 0);
  assert.ok(allDays(v0).every((d) => d.status === 'none'));
});

test('week override changes only that week', () => {
  const v = buildMonth('2027-02', {
    ...OPEN_ALL, pattern: 2,
    weekOverrides: { '2027-02-08': { pattern: 3 }, '2027-02-15': { pattern: 0 }, '2027-02-22': { pattern: 1, singleDay: 1 } },
  }, { today: TODAY });
  const byWeek = Object.fromEntries(v.weeks.map((w) => [w.weekStart, w.days.filter((d) => d.slot).map((d) => d.weekday)]));
  assert.deepEqual(byWeek['2027-02-01'], [2, 4]);
  assert.deepEqual(byWeek['2027-02-08'], [1, 3, 5]);
  assert.deepEqual(byWeek['2027-02-15'], []);
  assert.deepEqual(byWeek['2027-02-22'], [1]);
});

test('percentage blocking picks round(pct x days) and is stable', () => {
  const cfg = { ...OPEN_ALL, pattern: 3, blockPercent: 40 };
  const a = buildMonth('2027-01', cfg, { today: TODAY });
  const b = buildMonth('2027-01', cfg, { today: TODAY });
  const blockedA = slots(a).filter((d) => d.autoBlocked).map((d) => d.date);
  const blockedB = slots(b).filter((d) => d.autoBlocked).map((d) => d.date);
  assert.equal(blockedA.length, Math.round(0.4 * slots(a).length));
  assert.deepEqual(blockedA, blockedB, 'same input gives the same blocked days');
});

test('raising the percentage keeps earlier blocked days blocked', () => {
  const days = slots(buildMonth('2027-01', { ...OPEN_ALL, pattern: 3 }, { today: TODAY })).map((d) => d.date);
  const at40 = autoBlockedDays(normalizeConfig('2027-01', { blockPercent: 40 }), '2027-01', days);
  const at60 = autoBlockedDays(normalizeConfig('2027-01', { blockPercent: 60 }), '2027-01', days);
  for (const d of at40) assert.ok(at60.has(d));
});

test('a different seed reshuffles; blank seed uses the month key', () => {
  const days = slots(buildMonth('2027-01', { ...OPEN_ALL, pattern: 3 }, { today: TODAY })).map((d) => d.date);
  const s1 = [...autoBlockedDays(normalizeConfig('2027-01', { blockPercent: 50 }), '2027-01', days)].sort();
  const s2 = [...autoBlockedDays(normalizeConfig('2027-01', { blockPercent: 50, blockSeed: '2027-01' }), '2027-01', days)].sort();
  const s3 = [...autoBlockedDays(normalizeConfig('2027-01', { blockPercent: 50, blockSeed: 'other' }), '2027-01', days)].sort();
  assert.deepEqual(s1, s2);
  assert.notDeepEqual(s1, s3);
});

test('manual unblock, manual block and swap', () => {
  const base = { ...OPEN_ALL, pattern: 3, blockPercent: 40 };
  const v = buildMonth('2027-01', base, { today: TODAY });
  const autoDay = slots(v).find((d) => d.autoBlocked).date;
  const openDay = slots(v).find((d) => !d.autoBlocked).date;
  const swapped = buildMonth('2027-01', { ...base, manualUnblocks: [autoDay], manualBlocks: [openDay] }, { today: TODAY });
  assert.equal(dayStatus(swapped, autoDay), 'open');
  assert.equal(dayStatus(swapped, openDay), 'unavailable');
  assert.equal(slots(swapped).filter((d) => d.blocked).length, slots(v).filter((d) => d.blocked).length);
});

test('New Year\'s Day is blocked by default and can be unblocked', () => {
  const v = buildMonth('2027-01', { visibleWeeks: 9 }, { today: TODAY });
  assert.equal(dayStatus(v, '2027-01-01'), 'unavailable');
  const u = buildMonth('2027-01', { visibleWeeks: 9, manualBlocks: [] }, { today: TODAY });
  assert.equal(dayStatus(u, '2027-01-01'), 'open');
});

test('booked and blocked days look identical to visitors', () => {
  const cfg = { ...OPEN_ALL, pattern: 2, manualBlocks: ['2027-02-02'] };
  const v = buildMonth('2027-02', cfg, { today: TODAY, booked: new Set(['2027-02-04']) });
  const pub = publicView(v);
  const pubDays = pub.weeks.flatMap((w) => w.days);
  const blocked = pubDays.find((d) => d.date === '2027-02-02');
  const booked = pubDays.find((d) => d.date === '2027-02-04');
  assert.deepEqual(Object.keys(blocked).sort(), ['date', 'status', 'weekday']);
  assert.equal(blocked.status, 'unavailable');
  assert.equal(booked.status, 'unavailable');
  assert.ok(!JSON.stringify(pub).includes('booked'));
  assert.ok(!JSON.stringify(pub).includes('blocked'));
});

test('minimum notice makes near dates unavailable', () => {
  const v = buildMonth('2027-02', { ...OPEN_ALL, pattern: 2, minLeadDays: 3 }, { today: '2027-02-01' });
  assert.equal(dayStatus(v, '2027-02-02'), 'unavailable');
  // Never under 5 days, so the agreement visit fits before the start date.
  assert.equal(dayStatus(v, '2027-02-04'), 'unavailable');
  assert.equal(dayStatus(v, '2027-02-09'), 'open');
});

test('phased release shows only the next N weeks', () => {
  const v = buildMonth('2027-03', { shownDates: 0, pattern: 2, visibleWeeks: 2, releaseThreshold: 0 }, { today: TODAY });
  assert.deepEqual(v.weeks.map((w) => w.released), [true, true, false, false, false]);
  assert.ok(v.weeks[2].days.filter((d) => d.slot).every((d) => d.status === 'soon'));
  assert.equal(v.openCount, 4);
});

test('N weeks count from the current week once the month starts', () => {
  const v = buildMonth('2027-03', { shownDates: 0, pattern: 2, visibleWeeks: 2, releaseThreshold: 0, minLeadDays: 0 }, { today: '2027-03-10' });
  // Week of Mar 1 is no longer first: the current week (Mar 8) and the next are released.
  assert.equal(v.releasedWeeks, 3);
  assert.equal(v.weeks[3].released, false);
});

test('threshold opens the next week when open dates run low', () => {
  const cfg = { shownDates: 0, pattern: 2, visibleWeeks: 2, releaseThreshold: 2 };
  const before = buildMonth('2027-03', cfg, { today: TODAY });
  assert.equal(before.releasedWeeks, 2);
  // Book 3 of the 4 visible dates: 1 open < threshold 2, so week 3 opens.
  const booked = new Set(before.openDates.slice(0, 3));
  const after = buildMonth('2027-03', cfg, { today: TODAY, booked });
  assert.equal(after.releasedWeeks, 3);
  assert.equal(after.openCount, 3);
});

test('threshold keeps opening weeks past fully blocked weeks', () => {
  const cfg = { shownDates: 0, pattern: 2, visibleWeeks: 1, releaseThreshold: 2, weekOverrides: { '2027-03-08': { pattern: 0 } } };
  const booked = new Set(['2027-03-02', '2027-03-04']);
  const v = buildMonth('2027-03', cfg, { today: TODAY, booked });
  assert.equal(v.releasedWeeks, 3);
  assert.equal(v.openCount, 2);
});

test('release date opens a week on that date', () => {
  const cfg = { shownDates: 0, pattern: 2, visibleWeeks: 1, releaseThreshold: 0, releaseOn: { '2027-03-15': '2027-01-20' } };
  assert.equal(buildMonth('2027-03', cfg, { today: '2027-01-19' }).weeks[2].released, false);
  const on = buildMonth('2027-03', cfg, { today: '2027-01-20' });
  assert.equal(on.weeks[2].released, true);
  assert.equal(on.weeks[1].released, true, 'earlier weeks open with it');
});

test('released high-water mark keeps weeks open', () => {
  const v = buildMonth('2027-03', { shownDates: 0, pattern: 2, visibleWeeks: 1, releaseThreshold: 0, releasedHighWater: 4 }, { today: TODAY });
  assert.equal(v.releasedWeeks, 4);
});

test('soon status takes priority over blocked and booked in unreleased weeks', () => {
  const v = buildMonth('2027-03', { shownDates: 0, pattern: 2, visibleWeeks: 1, releaseThreshold: 0, manualBlocks: ['2027-03-30'] }, {
    today: TODAY, booked: new Set(['2027-03-25']),
  });
  assert.equal(dayStatus(v, '2027-03-30'), 'soon');
  assert.equal(dayStatus(v, '2027-03-25'), 'soon');
});

test('agreement visit deadline is 3 days before the start, never on a Sunday', async () => {
  const { visitBy } = await import('../src/schedule.js');
  assert.equal(visitBy('2027-01-14'), '2027-01-11'); // Thursday -> Monday
  assert.equal(visitBy('2027-01-12'), '2027-01-09'); // Tuesday -> Saturday
  assert.equal(visitBy('2027-01-13'), '2027-01-09'); // Wednesday -> Sunday, moved to Saturday
});

test('special order tiles stay within the cap', async () => {
  const { TILES, SPECIAL_ORDER_MAX } = await import('../config/finishes.js');
  assert.ok(TILES.filter((t) => t.special).length <= SPECIAL_ORDER_MAX);
});
