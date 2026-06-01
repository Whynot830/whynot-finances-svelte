import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { transactions, categories } from '$lib/server/db/schema';
import {
  buildPeriodSpending,
  endOfCalendarDay,
  endOfCalendarWeek,
  startOfCalendarDay,
  startOfCalendarWeek
} from '$lib/server/analytics-period';
import { eq, and, gte, lte, sql } from 'drizzle-orm';

const START_HIST = new Date(2020, 0, 1);

function boundsForCalendarMonth(ym: string) {
  const [year, month] = ym.split('-').map(Number);
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0, 23, 59, 59, 999);
  return { start, end };
}

function previousCalendarMonth(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  const py = d.getFullYear();
  const pm = d.getMonth() + 1;
  return `${py}-${String(pm).padStart(2, '0')}`;
}

async function sumTransactionsForRange(userId: string, rangeStart: Date, rangeEnd: Date) {
  const [row] = await db
    .select({ total: sql<number>`coalesce(sum(${transactions.amount}), 0)` })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        gte(transactions.createdAt, rangeStart),
        lte(transactions.createdAt, rangeEnd)
      )
    );
  return Number(row?.total ?? 0);
}

async function categoryTotalsForRange(userId: string, rangeStart: Date, rangeEnd: Date) {
  const rows = await db
    .select({
      categoryId: categories.id,
      name: categories.name,
      icon: categories.icon,
      color: categories.color,
      total: sql<number>`sum(${transactions.amount})`
    })
    .from(transactions)
    .innerJoin(categories, eq(transactions.categoryId, categories.id))
    .where(
      and(
        eq(transactions.userId, userId),
        gte(transactions.createdAt, rangeStart),
        lte(transactions.createdAt, rangeEnd)
      )
    )
    .groupBy(categories.id, categories.name, categories.icon, categories.color)
    .orderBy(sql`sum(${transactions.amount}) desc`);

  return rows.map((r) => ({
    categoryId: r.categoryId,
    name: r.name,
    icon: r.icon,
    color: r.color,
    total: Number(r.total)
  }));
}

function buildMonthComparison(
  month: string,
  previousMonth: string,
  currentRows: Awaited<ReturnType<typeof categoryTotalsForRange>>,
  previousRows: Awaited<ReturnType<typeof categoryTotalsForRange>>
) {
  const curMap = new Map(currentRows.map((r) => [r.categoryId, r]));
  const prevMap = new Map(previousRows.map((r) => [r.categoryId, r]));
  const ids = [...new Set([...curMap.keys(), ...prevMap.keys()])];

  const currentTotal = currentRows.reduce((s, r) => s + r.total, 0);
  const previousTotal = previousRows.reduce((s, r) => s + r.total, 0);
  const delta = currentTotal - previousTotal;
  const deltaPercent = previousTotal === 0 ? null : (delta / previousTotal) * 100;

  const byCategory = ids
    .map((categoryId) => {
      const cur = curMap.get(categoryId);
      const prev = prevMap.get(categoryId);
      const currentCat = cur?.total ?? 0;
      const previousCat = prev?.total ?? 0;
      const d = currentCat - previousCat;
      const dPct = previousCat === 0 ? null : (d / previousCat) * 100;
      const meta = cur ?? prev!;
      return {
        categoryId,
        name: meta.name,
        icon: meta.icon,
        color: meta.color,
        currentTotal: currentCat,
        previousTotal: previousCat,
        delta: d,
        deltaPercent: dPct
      };
    })
    .filter((r) => r.currentTotal > 0 || r.previousTotal > 0)
    .sort((a, b) => b.currentTotal - a.currentTotal);

  return {
    month,
    previousMonth,
    currentTotal,
    previousTotal,
    delta,
    deltaPercent,
    byCategory
  };
}

export const GET: RequestHandler = async ({ url, locals }) => {
  try {
    if (!locals.user) return error(401, { message: 'Unauthorized' });
    const userId = locals.user.id;

    const monthParam = url.searchParams.get('month');

    const monthlyRows = await db
      .select({
        month: sql<string>`to_char(${transactions.createdAt}, 'YYYY-MM')`,
        total: sql<number>`sum(${transactions.amount})`
      })
      .from(transactions)
      .where(and(eq(transactions.userId, userId), gte(transactions.createdAt, START_HIST)))
      .groupBy(sql`to_char(${transactions.createdAt}, 'YYYY-MM')`)
      .orderBy(sql`to_char(${transactions.createdAt}, 'YYYY-MM')`);

    let targetYm: string;
    if (monthParam) {
      targetYm = monthParam;
    } else {
      const now = new Date();
      targetYm = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    }

    const { start: categoryStart, end: categoryEnd } = boundsForCalendarMonth(targetYm);
    const prevYm = previousCalendarMonth(targetYm);
    const { start: prevStart, end: prevEnd } = boundsForCalendarMonth(prevYm);

    const [categoryRows, previousCategoryRows] = await Promise.all([
      categoryTotalsForRange(userId, categoryStart, categoryEnd),
      categoryTotalsForRange(userId, prevStart, prevEnd)
    ]);

    const monthComparison = buildMonthComparison(
      targetYm,
      prevYm,
      categoryRows,
      previousCategoryRows
    );

    const now = new Date();
    const todayStart = startOfCalendarDay(now);
    const todayEnd = endOfCalendarDay(now);
    const weekStart = startOfCalendarWeek(now);
    const weekEnd = endOfCalendarWeek(now);

    const [todayTotal, weekTotal] = await Promise.all([
      sumTransactionsForRange(userId, todayStart, todayEnd),
      sumTransactionsForRange(userId, weekStart, weekEnd)
    ]);

    const periodSpending = buildPeriodSpending(todayTotal, weekTotal, now);

    const breakdownRows = await db
      .select({
        month: sql<string>`to_char(${transactions.createdAt}, 'YYYY-MM')`,
        categoryId: categories.id,
        name: categories.name,
        color: categories.color,
        total: sql<number>`sum(${transactions.amount})`
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(and(eq(transactions.userId, userId), gte(transactions.createdAt, START_HIST)))
      .groupBy(
        sql`to_char(${transactions.createdAt}, 'YYYY-MM')`,
        categories.id,
        categories.name,
        categories.color
      )
      .orderBy(sql`to_char(${transactions.createdAt}, 'YYYY-MM')`);

    return json({
      success: true,
      data: {
        monthlyTotals: monthlyRows.map((r) => ({
          month: r.month,
          total: Number(r.total)
        })),
        categoryTotals: categoryRows,
        monthlyCategoryBreakdown: breakdownRows.map((r) => ({
          month: r.month,
          categoryId: r.categoryId,
          name: r.name,
          color: r.color,
          total: Number(r.total)
        })),
        monthComparison,
        periodSpending
      }
    });
  } catch (err) {
    console.error('Error fetching analytics:', err);
    return error(500, { message: 'Failed to fetch analytics' });
  }
};
