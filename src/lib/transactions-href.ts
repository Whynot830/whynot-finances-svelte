export function monthBounds(yearMonth: string): { from: string; to: string } {
  const [year, month] = yearMonth.split('-').map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  const mm = String(month).padStart(2, '0');
  return {
    from: `${year}-${mm}-01`,
    to: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`
  };
}

export function transactionsHref(options: {
  categoryId?: number;
  from?: string;
  to?: string;
}): string {
  const params = new URLSearchParams();
  if (options.categoryId != null) params.set('categoryId', String(options.categoryId));
  if (options.from) params.set('from', options.from);
  if (options.to) params.set('to', options.to);
  const query = params.toString();
  return query ? `/transactions?${query}` : '/transactions';
}

export function localDayRangeIso(
  from: string | null,
  to: string | null
): { startDate?: string; endDate?: string } {
  return {
    startDate: from ? localDayIso(from, false) : undefined,
    endDate: to ? localDayIso(to, true) : undefined
  };
}

function localDayIso(yearMonthDay: string, end: boolean): string | undefined {
  const parts = yearMonthDay.split('-').map(Number);
  if (parts.length !== 3 || parts.some((part) => Number.isNaN(part))) return undefined;
  const [year, month, day] = parts;
  const date = new Date(
    year,
    month - 1,
    day,
    end ? 23 : 0,
    end ? 59 : 0,
    end ? 59 : 0,
    end ? 999 : 0
  );
  return date.toISOString();
}
