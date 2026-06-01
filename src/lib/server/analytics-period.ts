/** Calendar week: Monday (start) through Sunday (end), local server timezone. */
export function startOfCalendarWeek(date: Date) {
  const d = new Date(date);
  const weekday = d.getDay();
  const daysFromMonday = weekday === 0 ? 6 : weekday - 1;
  d.setDate(d.getDate() - daysFromMonday);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfCalendarWeek(date: Date) {
  const start = startOfCalendarWeek(date);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return end;
}

export function startOfCalendarDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfCalendarDay(date: Date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function toDateParam(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function daysElapsedInWeek(weekStart: Date, now: Date) {
  const startMs = startOfCalendarDay(weekStart).getTime();
  const nowMs = startOfCalendarDay(now).getTime();
  return Math.floor((nowMs - startMs) / 86_400_000) + 1;
}

export function buildPeriodSpending(todayTotal: number, weekTotal: number, now: Date) {
  const weekStart = startOfCalendarWeek(now);
  const weekEnd = endOfCalendarWeek(now);
  const daysElapsed = Math.max(1, daysElapsedInWeek(weekStart, now));
  const weekDailyAverage = Math.round(weekTotal / daysElapsed);

  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dayOfMonth = now.getDate();
  const daysRemaining = Math.max(0, daysInMonth - dayOfMonth);
  const monthProjection = weekDailyAverage * daysInMonth;
  const monthProjectionFromPace = daysRemaining > 0 ? weekDailyAverage * daysRemaining : null;

  return {
    today: todayTotal,
    week: weekTotal,
    weekDailyAverage,
    weekStart: toDateParam(weekStart),
    weekEnd: toDateParam(weekEnd),
    todayDate: toDateParam(now),
    daysElapsedInWeek: daysElapsed,
    monthProjection,
    monthProjectionRemaining: monthProjectionFromPace
  };
}
