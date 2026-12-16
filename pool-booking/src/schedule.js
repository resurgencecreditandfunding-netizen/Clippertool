// Scheduling engine. Pure functions: no database, no clock.
// Dates are ISO strings (YYYY-MM-DD) and all math runs in UTC so the server
// time zone never shifts a day.

import crypto from 'node:crypto';
import { BASE_MONTH_CONFIG, MONTH_DEFAULTS, MAX_JOBS_PER_MONTH, MAX_JOBS_PER_WEEK } from '../config/site.js';

export const PATTERN_DAYS = { 3: [1, 3, 5], 2: [2, 4], 0: [] };
export const PATTERN_LABELS = {
  3: '3 slots: Mon, Wed, Fri',
  2: '2 slots: Tue, Thu',
  1: '1 slot: single day',
  0: '0: week blocked',
};

import { VISIT_DAYS_BEFORE } from '../config/finishes.js';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const isIsoDate = (s) => typeof s === 'string' && ISO.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z'));

export function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// 1 = Monday ... 7 = Sunday
export function weekday(iso) {
  const w = new Date(iso + 'T00:00:00Z').getUTCDay();
  return w === 0 ? 7 : w;
}

// Last day to sign the agreement in person: VISIT_DAYS_BEFORE days before the
// start date, moved back to Saturday when that lands on a Sunday.
export function visitBy(startIso, daysBefore = VISIT_DAYS_BEFORE) {
  const d = addDays(startIso, -daysBefore);
  return weekday(d) === 7 ? addDays(d, -1) : d;
}

export const mondayOf = (iso) => addDays(iso, 1 - weekday(iso));

export function datesOfMonth(month) {
  const out = [];
  let d = month + '-01';
  while (d.startsWith(month)) {
    out.push(d);
    d = addDays(d, 1);
  }
  return out;
}

// Monday-start weeks that contain at least one weekday of the month.
// Each week lists only the Mon-Fri dates that fall inside the month.
export function weeksOfMonth(month) {
  const weeks = [];
  const byStart = new Map();
  for (const date of datesOfMonth(month)) {
    if (weekday(date) > 5) continue;
    const start = mondayOf(date);
    if (!byStart.has(start)) {
      const w = { weekStart: start, index: weeks.length, dates: [] };
      byStart.set(start, w);
      weeks.push(w);
    }
    byStart.get(start).dates.push(date);
  }
  return weeks;
}

export function normalizeConfig(month, stored = {}) {
  const cfg = { ...BASE_MONTH_CONFIG, ...(MONTH_DEFAULTS[month] || {}), ...stored };
  cfg.pattern = Number(cfg.pattern);
  cfg.singleDay = Number(cfg.singleDay);
  cfg.blockPercent = Math.min(100, Math.max(0, Number(cfg.blockPercent) || 0));
  cfg.shownDates = Math.min(MAX_JOBS_PER_MONTH, Math.max(0, Math.floor(Number(cfg.shownDates) || 0)));
  cfg.visibleWeeks = Math.max(0, Math.floor(Number(cfg.visibleWeeks) || 0));
  cfg.releaseThreshold = Math.max(0, Math.floor(Number(cfg.releaseThreshold) || 0));
  // Leave at least 2 days to set up the agreement visit before its deadline.
  cfg.minLeadDays = Math.max(VISIT_DAYS_BEFORE + 2, Math.floor(Number(cfg.minLeadDays) || 0));
  cfg.releasedHighWater = Math.max(0, Math.floor(Number(cfg.releasedHighWater) || 0));
  cfg.manualBlocks = [...new Set(cfg.manualBlocks || [])].filter(isIsoDate).sort();
  cfg.manualUnblocks = [...new Set(cfg.manualUnblocks || [])].filter(isIsoDate).sort();
  cfg.weekOverrides = { ...(cfg.weekOverrides || {}) };
  cfg.releaseOn = { ...(cfg.releaseOn || {}) };
  return cfg;
}

export function weekPattern(cfg, weekStart) {
  const o = cfg.weekOverrides[weekStart];
  if (o && o.pattern !== undefined && o.pattern !== null && o.pattern !== '') {
    return { pattern: Number(o.pattern), singleDay: Number(o.singleDay ?? cfg.singleDay) };
  }
  return { pattern: cfg.pattern, singleDay: cfg.singleDay };
}

export function patternDaysOfWeek(week, { pattern, singleDay }) {
  const days = pattern === 1 ? [singleDay] : PATTERN_DAYS[pattern] || [];
  return week.dates.filter((d) => days.includes(weekday(d)));
}

// Stable pseudo-random rank: the same seed and date always give the same rank,
// so the blocked days do not reshuffle on refresh or restart.
const rank = (seed, date) => crypto.createHash('sha256').update(`${seed}|${date}`).digest('hex');

export function autoBlockedDays(cfg, month, patternDays) {
  const count = Math.round((cfg.blockPercent / 100) * patternDays.length);
  const seed = cfg.blockSeed || month;
  return new Set(
    [...patternDays].sort((a, b) => (rank(seed, a) < rank(seed, b) ? -1 : 1)).slice(0, count),
  );
}

/**
 * Build the full state of one month.
 * @param {string} month          'YYYY-MM'
 * @param {object} storedConfig   admin settings for the month (merged with defaults)
 * @param {object} ctx
 * @param {Set<string>} ctx.booked  dates holding an active booking
 * @param {string} ctx.today        today's date in the business time zone
 */
export function buildMonth(month, storedConfig, { booked = new Set(), today }) {
  const cfg = normalizeConfig(month, storedConfig);
  const weeks = weeksOfMonth(month);
  const firstBookable = addDays(today, cfg.minLeadDays);
  const manualBlocks = new Set(cfg.manualBlocks);
  const manualUnblocks = new Set(cfg.manualUnblocks);

  const slotWeeks = weeks.map((w) => ({ ...w, pat: weekPattern(cfg, w.weekStart) }));
  const allPatternDays = slotWeeks.flatMap((w) => patternDaysOfWeek(w, w.pat));
  const auto = autoBlockedDays(cfg, month, allPatternDays);
  const patternSet = new Set(allPatternDays);

  const monthFull = [...booked].filter((d) => d.startsWith(month)).length >= MAX_JOBS_PER_MONTH;
  const days = new Map();
  for (const w of slotWeeks) {
    const weekFull = [...booked].filter((d) => mondayOf(d) === w.weekStart).length >= MAX_JOBS_PER_WEEK;
    for (const date of w.dates) {
      const slot = patternSet.has(date);
      const autoBlocked = slot && auto.has(date);
      const blocked = slot && ((autoBlocked && !manualUnblocks.has(date)) || manualBlocks.has(date));
      const isBooked = slot && booked.has(date);
      const tooSoon = date < firstBookable;
      days.set(date, {
        date,
        weekday: weekday(date),
        slot,
        autoBlocked,
        manualBlocked: manualBlocks.has(date),
        manualUnblocked: manualUnblocks.has(date),
        blocked,
        booked: isBooked,
        tooSoon,
        bookable: slot && !blocked && !isBooked && !tooSoon && !monthFull && !weekFull,
      });
    }
  }

  // Phased release.
  const bookablePerWeek = slotWeeks.map((w) => w.dates.filter((d) => days.get(d).bookable).length);
  const firstLiveWeek = (() => {
    const i = weeks.findIndex((w) => w.dates.some((d) => d >= today));
    return i === -1 ? weeks.length : i;
  })();
  let released = Math.max(firstLiveWeek + cfg.visibleWeeks, cfg.releasedHighWater);
  weeks.forEach((w, i) => {
    const on = cfg.releaseOn[w.weekStart];
    if (on && isIsoDate(on) && today >= on) released = Math.max(released, i + 1);
  });
  released = Math.min(released, weeks.length);
  const openInReleased = () => bookablePerWeek.slice(0, released).reduce((a, b) => a + b, 0);
  while (released < weeks.length && openInReleased() < cfg.releaseThreshold) released += 1;

  // Shown-dates cap: customers see a fixed number of dates in the month, in
  // pattern order from the earliest. Booked dates count toward it, so the
  // number open only goes down as people book. The admin sees everything and
  // raises the number to release more.
  const cap = cfg.shownDates;
  const shown = new Set();
  if (cap > 0) {
    const all = slotWeeks.flatMap((w) => w.dates.filter((d) => days.get(d).slot));
    for (const d of all) if (days.get(d).booked) shown.add(d);
    for (const d of all) {
      if (shown.size >= cap) break;
      if (days.get(d).bookable) shown.add(d);
    }
  }
  const isOpenWeek = (i) => cap > 0 || i < released;

  const outWeeks = slotWeeks.map((w, i) => {
    const isReleased = isOpenWeek(i);
    return {
      weekStart: w.weekStart,
      index: i,
      released: isReleased,
      pattern: w.pat.pattern,
      singleDay: w.pat.singleDay,
      overridden: Boolean(cfg.weekOverrides[w.weekStart]),
      releaseOn: cfg.releaseOn[w.weekStart] || null,
      days: w.dates.map((d) => {
        const day = days.get(d);
        let status;
        if (!day.slot) status = 'none';
        else if (!isReleased) status = 'soon';
        else if (day.bookable && cap > 0 && !shown.has(d)) status = 'held';
        else status = day.bookable ? 'open' : 'unavailable';
        return { ...day, held: status === 'held', status };
      }),
    };
  });

  const openDates = outWeeks.flatMap((w) => w.days.filter((d) => d.status === 'open').map((d) => d.date));
  return {
    month,
    config: cfg,
    weeks: outWeeks,
    releasedWeeks: released,
    shownDates: cap,
    openDates,
    openCount: openDates.length,
    soonCount: outWeeks.flatMap((w) => w.days).filter((d) => d.status === 'soon').length,
  };
}

// What visitors see. Booked and blocked days are indistinguishable here.
export function publicView(view) {
  return {
    month: view.month,
    openCount: view.openCount,
    weeks: view.weeks.map((w) => ({
      weekStart: w.weekStart,
      released: w.released,
      days: w.days.map((d) => ({ date: d.date, weekday: d.weekday, status: d.status === 'held' ? 'unavailable' : d.status })),
    })),
  };
}

export function dayStatus(view, date) {
  for (const w of view.weeks) for (const d of w.days) if (d.date === date) return d.status;
  return 'none';
}
