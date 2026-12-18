<script lang="ts">
  import { transactionsApi, categoriesApi, analyticsApi } from '#lib/api/index.ts';
  import * as Card from '#lib/components/ui/card/index.ts';
  import { Button } from '#lib/components/ui/button/index.ts';
  import * as Select from '#lib/components/ui/select/index.ts';
  import * as Chart from '#lib/components/ui/chart/index.ts';
  import { Skeleton } from '#lib/components/ui/skeleton/index.ts';
  import { AreaChart, Area, BarChart, ChartClipPath, PieChart, Text } from 'layerchart';
  import { curveCatmullRom } from 'd3-shape';
  import { cubicInOut } from 'svelte/easing';
  import {
    formatAmount,
    formatCount,
    formatDateShort,
    formatMonth,
    formatMonthChart,
    formatMonthShort,
    formatDeltaKopecks,
    formatDeltaPercent,
    formatCompactNumber
  } from '#lib/utils/format.ts';
  import { IconDisplay } from '#lib/components/ui/icon-picker/index.ts';
  import CategoryIcon from '#lib/components/category-icon.svelte';
  import { readableColor } from '#lib/utils.ts';
  import { toIntlLocaleTag } from '#lib/i18n/locale-tag.ts';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import BrushCleaning from '@lucide/svelte/icons/brush-cleaning';
  import { Input } from '#lib/components/ui/input/index.ts';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { monthBounds, transactionsHref } from '#lib/transactions-href.ts';
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import LL, { locale } from '#lib/i18n/index.ts';
  import CountUp from '#lib/components/count-up.svelte';
  import { uiPrefs } from '#lib/ui-prefs.svelte.ts';

  let selectedMonth = $state('');

  const analyticsQuery = analyticsApi.queries.useAnalytics(() => selectedMonth || undefined);
  const transactionsQuery = transactionsApi.queries.useTransactionsList({ limit: 500 });
  const categoriesQuery = categoriesApi.queries.useCategoriesList();

  const monthlyTotals = $derived(analyticsQuery.data?.monthlyTotals ?? []);
  const categoryTotals = $derived(analyticsQuery.data?.categoryTotals ?? []);
  const breakdownRows = $derived(analyticsQuery.data?.monthlyCategoryBreakdown ?? []);
  const monthComparison = $derived(analyticsQuery.data?.monthComparison ?? null);
  const transactions = $derived(transactionsQuery.data ?? []);
  const categories = $derived(categoriesQuery.data ?? []);
  const loading = $derived(
    analyticsQuery.isPending || transactionsQuery.isPending || categoriesQuery.isPending
  );

  const monthMin = $derived(
    monthlyTotals.length > 0 ? monthlyTotals[0]!.month : new Date().toISOString().slice(0, 7)
  );
  const monthMax = $derived(
    monthlyTotals.length > 0
      ? monthlyTotals[monthlyTotals.length - 1]!.month
      : new Date().toISOString().slice(0, 7)
  );

  const yearOptions = $derived.by(() => {
    const minY = Number(monthMin.slice(0, 4));
    const maxY = Number(monthMax.slice(0, 4));
    return Array.from({ length: maxY - minY + 1 }, (_, i) => minY + i);
  });

  const chartClass = 'h-full min-h-56 w-full pb-2 [&&]:p-2 [&&]:@3xl/lab:p-3';
  const simpleStatCardClass = 'flex flex-1 flex-col justify-between';
  const chartYDomain = [0, null] as [number, null];

  let selectedPieCategories = $state<Set<number>>(new Set());
  let selectedBarCategories = $state<Set<number>>(new Set());

  const currentYear = new Date().getFullYear();
  let selectedAreaYear = $state('');
  let selectedBarYear = $state('');

  $effect(() => {
    const fromUrl = page.url.searchParams.get('month');
    if (fromUrl && /^\d{4}-\d{2}$/.test(fromUrl)) {
      selectedMonth = fromUrl;
      const year = fromUrl.slice(0, 4);
      selectedAreaYear = year;
      selectedBarYear = year;
      return;
    }
    const totals = monthlyTotals;
    const opts = yearOptions;
    if (totals.length > 0 && opts.length > 0 && !selectedMonth) {
      selectedMonth = totals[totals.length - 1]!.month;
      const latestYear = Number(totals[totals.length - 1]!.month.slice(0, 4));
      if (opts.includes(latestYear)) {
        selectedAreaYear = String(latestYear);
        selectedBarYear = String(latestYear);
      } else {
        selectedAreaYear = String(opts[opts.length - 1] ?? currentYear);
        selectedBarYear = String(opts[opts.length - 1] ?? currentYear);
      }
    }
  });

  function allMonthsForYear(year: string) {
    return Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`);
  }

  function shiftMonth(ym: string, delta: number) {
    const [y, m] = ym.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function clampMonth(ym: string) {
    if (ym < monthMin) return monthMin;
    if (ym > monthMax) return monthMax;
    return ym;
  }

  function selectAnalyticsMonth(yearMonth: string) {
    if (!yearMonth) return;
    const next = clampMonth(yearMonth);
    if (next === page.url.searchParams.get('month')) return;
    void goto(`/analytics?month=${next}`, { replace: true, reset: false });
  }

  function monthTransactionsHref(yearMonth: string, categoryId?: number) {
    return transactionsHref({ categoryId, ...monthBounds(yearMonth) });
  }

  let lastNavigation = '';

  function openTransactions(href: string) {
    if (href === lastNavigation) return;
    lastNavigation = href;
    queueMicrotask(() => {
      if (lastNavigation === href) lastNavigation = '';
    });
    void goto(href);
  }

  function categoryIdAtPointer(
    event: MouseEvent,
    data: Record<string, unknown>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    scale: any
  ) {
    const target = event.currentTarget as Element | null;
    if (!target || !scale?.invert || !scale.range) return undefined;
    const box = target.getBoundingClientRect();
    if (box.height <= 0) return undefined;
    const [rangeStart, rangeEnd] = scale.range();
    const top = Math.min(rangeStart, rangeEnd);
    const bottom = Math.max(rangeStart, rangeEnd);
    const ratio = (event.clientY - box.top) / box.height;
    const value = scale.invert(top + ratio * (bottom - top));
    if (!Number.isFinite(value) || value < 0) return undefined;

    let cursor = 0;
    for (const series of barSeries) {
      const part = data[series.key];
      const amount = typeof part === 'number' ? part : 0;
      if (amount <= 0) continue;
      cursor += amount;
      if (value <= cursor) {
        const match = /^cat_(\d+)$/.exec(series.key);
        return match ? Number(match[1]) : undefined;
      }
    }
    return undefined;
  }

  // Layerchart's chart context type is large; only the y scale is needed for hit testing.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let stackedBarContext = $state<any>();

  const areaChartData = $derived.by(() => {
    if (!selectedAreaYear) return [];
    const totalsMap = new Map(monthlyTotals.map((m) => [m.month, m.total]));
    return allMonthsForYear(selectedAreaYear).map((month) => ({
      month,
      total: (totalsMap.get(month) ?? 0) / 100
    }));
  });

  const barChartData = $derived.by(() => {
    if (!selectedBarYear) return [];
    const months = allMonthsForYear(selectedBarYear);
    return months.map((month) => {
      const row: Record<string, unknown> = { month };
      breakdownRows
        .filter((r) => r.month === month)
        .forEach((r) => {
          if (selectedBarCategories.size === 0 || selectedBarCategories.has(r.categoryId)) {
            row[`cat_${r.categoryId}`] = r.total / 100;
          }
        });
      return row;
    });
  });

  const barSeries = $derived.by(() => {
    const relevantRows = selectedBarYear
      ? breakdownRows.filter((r) => r.month.startsWith(selectedBarYear))
      : breakdownRows;
    const catIds = [...new Set(relevantRows.map((r) => r.categoryId))];
    return catIds
      .filter((id) => selectedBarCategories.size === 0 || selectedBarCategories.has(id))
      .map((id) => {
        const found = relevantRows.find((r) => r.categoryId === id);
        return {
          key: `cat_${id}`,
          label: found?.name ?? String(id),
          color: found?.color ?? '#6b7280'
        };
      });
  });

  const barYDomain = $derived.by((): [number, number | null] => {
    let max = 0;
    for (const row of barChartData) {
      let sum = 0;
      for (const series of barSeries) {
        const value = row[series.key];
        if (typeof value === 'number' && Number.isFinite(value)) sum += value;
      }
      if (sum > max) max = sum;
    }
    return [0, max > 0 ? max : null];
  });

  const pieDataFiltered = $derived.by(() => {
    const filtered =
      selectedPieCategories.size === 0
        ? categoryTotals
        : categoryTotals.filter((c) => selectedPieCategories.has(c.categoryId));
    return filtered.map((c) => ({
      key: c.name,
      value: c.total / 100,
      color: c.color
    }));
  });

  const pieTotal = $derived.by(() =>
    pieDataFiltered.reduce((s, d) => s + Math.round(d.value * 100), 0)
  );
  const totalAllTime = $derived(transactions.reduce((s, t) => s + t.amount, 0));
  const currentMonthTotal = $derived(
    selectedMonth ? categoryTotals.reduce((s, c) => s + c.total, 0) : 0
  );
  const avgMonthly = $derived(
    monthlyTotals.length > 0
      ? monthlyTotals.reduce((s, m) => s + m.total, 0) / monthlyTotals.length
      : 0
  );
  const topCategory = $derived(categoryTotals[0] ?? null);

  const selectedMonthTxs = $derived(
    selectedMonth ? transactions.filter((tx) => tx.createdAt.startsWith(selectedMonth)) : []
  );
  const monthTxCount = $derived(selectedMonthTxs.length);
  const avgCheck = $derived(monthTxCount > 0 ? Math.round(currentMonthTotal / monthTxCount) : 0);
  const largestTx = $derived.by(() => {
    let best = selectedMonthTxs[0] ?? null;
    for (const tx of selectedMonthTxs) {
      if (!best || tx.amount > best.amount) best = tx;
    }
    return best;
  });

  const yearOverYear = $derived.by(() => {
    if (!selectedMonth) return null;
    const [year, month] = selectedMonth.split('-').map(Number);
    const lastYearYm = `${year - 1}-${String(month).padStart(2, '0')}`;
    const previousYearTotal = monthlyTotals.find((t) => t.month === lastYearYm)?.total ?? 0;
    const delta = currentMonthTotal - previousYearTotal;
    const deltaPercent = previousYearTotal === 0 ? null : (delta / previousYearTotal) * 100;
    return { lastYearYm, previousYearTotal, delta, deltaPercent };
  });

  const weekdayLabels = $derived.by(() => {
    const tag = toIntlLocaleTag($locale);
    return Array.from({ length: 7 }, (_, i) =>
      new Intl.DateTimeFormat(tag, { weekday: 'short' }).format(new Date(2024, 0, 1 + i))
    );
  });

  const weekdayTotals = $derived.by(() => {
    const totals = [0, 0, 0, 0, 0, 0, 0];
    for (const tx of selectedMonthTxs) {
      const wd = new Date(tx.createdAt).getDay();
      const idx = wd === 0 ? 6 : wd - 1;
      totals[idx] += tx.amount;
    }
    return totals;
  });
  const weekdayChartData = $derived(
    weekdayLabels.map((weekday, i) => ({
      weekday,
      total: (weekdayTotals[i] ?? 0) / 100
    }))
  );
  const busiestWeekday = $derived.by(() => {
    let idx = 0;
    for (let i = 1; i < 7; i++) {
      if (weekdayTotals[i] > weekdayTotals[idx]) idx = i;
    }
    return weekdayTotals[idx] > 0 ? weekdayLabels[idx] : null;
  });

  const dailyTotals = $derived.by(() => {
    if (!selectedMonth) return [];
    const [y, m] = selectedMonth.split('-').map(Number);
    const days = new Date(y, m, 0).getDate();
    const byDay = new Map<number, number>();
    for (const tx of selectedMonthTxs) {
      const day = Number(tx.createdAt.slice(8, 10));
      byDay.set(day, (byDay.get(day) ?? 0) + tx.amount);
    }
    return Array.from({ length: days }, (_, i) => ({
      day: i + 1,
      total: byDay.get(i + 1) ?? 0
    }));
  });
  const dailyChartData = $derived(dailyTotals.map((d) => ({ day: d.day, total: d.total / 100 })));

  const formatMonthAxis = $derived.by(() => (d: string) => formatMonthShort(d, $locale));
  const formatTooltipMonth = $derived.by(
    () => (value: unknown) =>
      typeof value === 'string' && /^\d{4}-\d{2}$/.test(value)
        ? formatMonthChart(value, $locale)
        : value != null
          ? String(value)
          : ''
  );
  const formatTooltipDay = $derived.by(() => (value: unknown) => {
    if (typeof value !== 'number' || !selectedMonth) {
      return value != null ? String(value) : '';
    }
    const iso = `${selectedMonth}-${String(value).padStart(2, '0')}T12:00:00`;
    return formatDateShort(iso, $locale);
  });

  const formatAxisAmount = $derived.by(() => {
    const loc = $locale;
    return (value: unknown) =>
      typeof value === 'number' && Number.isFinite(value) && value >= 0
        ? formatCompactNumber(value, loc)
        : '';
  });

  function deltaClass(delta: number) {
    if (delta > 0) return 'text-destructive';
    if (delta < 0) return 'text-emerald-600 dark:text-emerald-400';
    return 'text-muted-foreground';
  }
</script>

<div class="@container/lab">
  <div class="sticky top-0 z-20 rounded-md border-b bg-background/50 backdrop-blur-xl">
    <div class="mx-auto flex max-w-7xl flex-wrap items-center gap-2 p-3 @3xl/lab:p-4">
      <Button
        variant="outline"
        size="icon-sm"
        disabled={loading || !selectedMonth || selectedMonth <= monthMin}
        onclick={() => selectAnalyticsMonth(shiftMonth(selectedMonth, -1))}
        aria-label={$LL.analytics.previousYear()}
      >
        <ChevronLeft />
      </Button>
      <Input
        type="month"
        value={selectedMonth}
        min={monthMin}
        max={monthMax}
        disabled={loading}
        class="w-44"
        onchange={(event) => {
          const value = event.currentTarget.value;
          if (value) selectAnalyticsMonth(value);
        }}
      />
      <Button
        variant="outline"
        size="icon-sm"
        disabled={loading || !selectedMonth || selectedMonth >= monthMax}
        onclick={() => selectAnalyticsMonth(shiftMonth(selectedMonth, 1))}
        aria-label={$LL.analytics.nextYear()}
      >
        <ChevronRight />
      </Button>
      {#if selectedMonth}
        <p class="text-sm font-medium">
          {formatMonth(selectedMonth, $locale)}
        </p>
      {/if}
    </div>
  </div>

  <div class="mx-auto flex max-w-7xl flex-col gap-4 p-3 @3xl/lab:p-4">
    <div class="grid grid-cols-2 gap-3">
      <Card.Root variant="solid" class="[&&]:gap-0">
        <Card.Header>
          <Card.Description class="text-xs tracking-wide uppercase">
            {$LL.analytics.selectedMonthTotal()}
          </Card.Description>
        </Card.Header>
        <Card.Content class={simpleStatCardClass}>
          {#if loading}
            <Skeleton class="h-8 w-28" variant="glass" />
            <Skeleton class="mt-2 h-4 w-32" variant="glass" />
          {:else}
            {#if selectedMonth}
              <a
                href={monthTransactionsHref(selectedMonth)}
                class="text-2xl font-semibold tracking-tight tabular-nums underline-offset-4 hover:underline"
                aria-label={$LL.analytics.openTransactions()}
              >
                <CountUp to={currentMonthTotal} format={formatAmount} />
              </a>
            {:else}
              <p class="text-2xl font-semibold tracking-tight tabular-nums">
                <CountUp to={currentMonthTotal} format={formatAmount} />
              </p>
            {/if}
            {#if monthComparison}
              <p class="mt-2 text-xs {deltaClass(monthComparison.delta)}">
                {formatDeltaKopecks(monthComparison.delta)}
                <span class="text-muted-foreground">
                  ({formatDeltaPercent(monthComparison.deltaPercent)})
                </span>
              </p>
            {/if}
          {/if}
        </Card.Content>
      </Card.Root>

      <Card.Root variant="solid" class="[&&]:gap-0">
        <Card.Header>
          <Card.Description class="text-xs tracking-wide uppercase">
            {$LL.lab.vsYear()}
          </Card.Description>
        </Card.Header>
        <Card.Content class={simpleStatCardClass}>
          {#if loading}
            <Skeleton class="h-8 w-20" variant="glass" />
            <Skeleton class="mt-2 h-4 w-36" variant="glass" />
          {:else if yearOverYear}
            <p
              class="text-2xl font-semibold tracking-tight tabular-nums {deltaClass(
                yearOverYear.delta
              )}"
            >
              {formatDeltaPercent(yearOverYear.deltaPercent)}
            </p>
            <p class="mt-2 text-xs text-muted-foreground">
              {formatAmount(yearOverYear.previousYearTotal)}
              {$LL.lab.lastYear().toLowerCase()}
            </p>
          {/if}
        </Card.Content>
      </Card.Root>

      <Card.Root variant="solid" class="[&&]:gap-0">
        <Card.Header>
          <Card.Description class="text-xs tracking-wide uppercase">
            {$LL.analytics.topCategory()}
          </Card.Description>
        </Card.Header>
        <Card.Content class={simpleStatCardClass}>
          {#if loading}
            <div class="flex flex-1 items-center gap-2">
              <Skeleton class="size-8 rounded-md" variant="glass" />
              <Skeleton class="h-4 min-w-0 flex-1" variant="glass" />
            </div>
          {:else if topCategory}
            <div class="flex flex-1 items-center gap-2">
              <CategoryIcon icon={topCategory.icon} color={topCategory.color} size="md" />
              <p class="flex items-center gap-1 text-muted-foreground">
                {#if selectedMonth}
                  <a
                    href={monthTransactionsHref(selectedMonth, topCategory.categoryId)}
                    class="truncate text-base font-semibold text-foreground underline-offset-4 hover:underline"
                  >
                    {topCategory.name}
                  </a>
                {:else}
                  <span class="truncate text-base font-semibold text-foreground">
                    {topCategory.name}
                  </span>
                {/if}
                <span>&ndash;</span>
                <span class="text-sm text-muted-foreground tabular-nums">
                  {formatAmount(topCategory.total)}
                  {#if currentMonthTotal > 0}
                    • {Math.round((topCategory.total / currentMonthTotal) * 100)}%
                  {/if}
                </span>
              </p>
            </div>
          {:else}
            <p class="text-sm text-muted-foreground">—</p>
          {/if}
        </Card.Content>
      </Card.Root>

      <Card.Root variant="solid" class="[&&]:gap-0">
        <Card.Header>
          <Card.Description class="text-xs tracking-wide uppercase">
            {$LL.lab.avgCheck()}
          </Card.Description>
        </Card.Header>
        <Card.Content class={simpleStatCardClass}>
          {#if loading}
            <Skeleton class="h-8 w-24" variant="glass" />
            <Skeleton class="mt-2 h-4 w-28" variant="glass" />
          {:else}
            <p class="text-2xl font-semibold tracking-tight tabular-nums">
              {formatAmount(avgCheck)}
            </p>
            <p class="mt-2 text-xs text-muted-foreground">
              <span class="tabular-nums">{formatCount(monthTxCount)}</span>
              <span>{$LL.lab.payments({ count: monthTxCount })}</span>
            </p>
          {/if}
        </Card.Content>
      </Card.Root>

      <Card.Root variant="solid" class="col-span-2 [&&]:gap-0">
        <Card.Header>
          <Card.Description class="text-xs tracking-wide uppercase">
            {$LL.lab.largest()}
          </Card.Description>
        </Card.Header>
        <Card.Content class={simpleStatCardClass}>
          {#if loading}
            <Skeleton class="h-8 w-28" variant="glass" />
            <Skeleton class="mt-2 h-4 w-48" variant="glass" />
          {:else if largestTx}
            <p class="text-2xl font-semibold tracking-tight tabular-nums">
              {formatAmount(largestTx.amount)}
            </p>
            <p class="mt-2 truncate text-xs text-muted-foreground">
              <span class="tabular-nums">{formatDateShort(largestTx.createdAt, $locale)}</span>
              <span class="mx-1">·</span>
              <span>{largestTx.description || largestTx.category?.name}</span>
            </p>
          {:else}
            <p class="text-sm font-medium">{$LL.lab.noLargest()}</p>
          {/if}
        </Card.Content>
      </Card.Root>
    </div>

    <div class="flex flex-col gap-4 @3xl/lab:flex-row @3xl/lab:items-stretch">
      <Card.Root variant="solid" class="min-w-0 flex-1 @3xl/lab:w-[58%]">
        <Card.Header>
          <Card.Title class="text-base">{$LL.analytics.monthlyTrend()}</Card.Title>
          <Card.Description>{$LL.analytics.totalByMonth()}</Card.Description>
          <Card.Action>
            <div class="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                disabled={loading || yearOptions.indexOf(Number(selectedAreaYear)) <= 0}
                onclick={() => {
                  const idx = yearOptions.indexOf(Number(selectedAreaYear));
                  if (idx > 0) selectedAreaYear = String(yearOptions[idx - 1]);
                }}
                aria-label={$LL.analytics.previousYear()}
              >
                <ChevronLeft />
              </Button>
              <Select.Root
                type="single"
                value={selectedAreaYear}
                onValueChange={(v) => (selectedAreaYear = v ?? selectedAreaYear)}
                disabled={loading}
              >
                <Select.Trigger size="sm" class="w-22">
                  {selectedAreaYear || '—'}
                </Select.Trigger>
                <Select.Content>
                  {#each yearOptions as y (y)}
                    <Select.Item value={String(y)} label={String(y)}>{y}</Select.Item>
                  {/each}
                </Select.Content>
              </Select.Root>
              <Button
                variant="ghost"
                size="icon"
                disabled={loading ||
                  yearOptions.indexOf(Number(selectedAreaYear)) >= yearOptions.length - 1}
                onclick={() => {
                  const idx = yearOptions.indexOf(Number(selectedAreaYear));
                  if (idx < yearOptions.length - 1) selectedAreaYear = String(yearOptions[idx + 1]);
                }}
                aria-label={$LL.analytics.nextYear()}
              >
                <ChevronRight />
              </Button>
            </div>
          </Card.Action>
        </Card.Header>
        <Card.Content class="flex flex-1 flex-col">
          {#if loading}
            <Skeleton variant="glass" class="h-full min-h-56 w-full" />
          {:else if areaChartData.length === 0}
            <div class="flex h-56 items-center justify-center text-sm text-muted-foreground">
              {$LL.analytics.noData()}
            </div>
          {:else}
            {@const chartConfig = {
              total: { label: $LL.analytics.expenses(), color: 'var(--chart-1)' }
            }}
            <Chart.Container config={chartConfig} class="{chartClass} chart-nav">
              <AreaChart
                data={areaChartData}
                x="month"
                onPointClick={(_event, details) => {
                  const month = details.data?.month;
                  if (typeof month === 'string') selectAnalyticsMonth(month);
                }}
                yDomain={chartYDomain}
                yPadding={[0, 10]}
                series={[
                  { key: 'total', label: $LL.analytics.expensesRub(), color: 'var(--chart-1)' }
                ]}
                props={{
                  area: {
                    curve: curveCatmullRom.alpha(0.5),
                    fillOpacity: 0.4,
                    line: { class: 'stroke-1' },
                    motion: uiPrefs.motion ? 'tween' : { type: 'tween', duration: 0 }
                  },
                  xAxis: {
                    format: formatMonthAxis,
                    tickLabelProps: { rotate: -45, textAnchor: 'end', dy: 4 }
                  },
                  yAxis: {
                    format: formatAxisAmount
                  }
                }}
              >
                {#snippet marks({ context })}
                  <defs>
                    <linearGradient id="labFillExpenses" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stop-color="var(--color-total)" stop-opacity={1} />
                      <stop offset="95%" stop-color="var(--color-total)" stop-opacity={0.1} />
                    </linearGradient>
                  </defs>
                  <ChartClipPath
                    initialWidth={uiPrefs.motion ? 0 : undefined}
                    motion={uiPrefs.motion
                      ? { width: { type: 'tween', duration: 1000, easing: cubicInOut } }
                      : { width: { type: 'tween', duration: 0 } }}
                  >
                    {#each context.series.visibleSeries as s (s.key)}
                      <Area
                        seriesKey={s.key}
                        fill="url(#labFillExpenses)"
                        curve={curveCatmullRom.alpha(0.5)}
                        fillOpacity={0.4}
                        line={{ class: 'stroke-1' }}
                        motion={uiPrefs.motion ? 'tween' : { type: 'tween', duration: 0 }}
                      />
                    {/each}
                  </ChartClipPath>
                {/snippet}
                {#snippet tooltip()}
                  <Chart.Tooltip
                    labelKey="month"
                    labelFormatter={formatTooltipMonth}
                    variant="glass"
                  />
                {/snippet}
              </AreaChart>
            </Chart.Container>
          {/if}
        </Card.Content>
      </Card.Root>

      <Card.Root variant="solid" class="min-w-0 @3xl/lab:w-[42%]">
        <Card.Header>
          <Card.Title class="text-base">{$LL.analytics.spendingByCategory()}</Card.Title>
          <Card.Description>{$LL.analytics.breakdownSelectedMonth()}</Card.Description>
        </Card.Header>
        <Card.Content class="flex flex-1 flex-col">
          {#if loading}
            <Skeleton variant="glass" class="aspect-video min-h-56 w-full" />
          {:else if pieDataFiltered.length === 0}
            <div class="flex h-56 items-center justify-center text-sm text-muted-foreground">
              {$LL.analytics.noDataMonth()}
            </div>
          {:else}
            {@const pieConfig = Object.fromEntries(
              pieDataFiltered.map((d) => [d.key, { label: d.key, color: d.color }])
            )}
            <Chart.Container config={pieConfig} class="{chartClass} chart-nav">
              <PieChart
                data={pieDataFiltered}
                key="key"
                onArcClick={(_event, detail) => {
                  if (!selectedMonth) return;
                  const name = detail.data?.key;
                  const category = categoryTotals.find((item) => item.name === name);
                  if (!category) return;
                  openTransactions(monthTransactionsHref(selectedMonth, category.categoryId));
                }}
                value="value"
                innerRadius={-28}
                outerRadius={96}
                cornerRadius={4}
                padAngle={0.02}
                legend={false}
                cRange={pieDataFiltered.map((d) => d.color)}
                props={{
                  pie: {
                    motion: uiPrefs.motion
                      ? { type: 'tween', duration: 800, easing: cubicInOut }
                      : { type: 'tween', duration: 0 }
                  }
                }}
              >
                {#snippet aboveMarks()}
                  <Text
                    value={formatAmount(pieTotal)}
                    textAnchor="middle"
                    verticalAnchor="middle"
                    class="fill-foreground text-base! font-semibold"
                    dy={-6}
                  />
                  <Text
                    value={$LL.common.total()}
                    textAnchor="middle"
                    verticalAnchor="middle"
                    class="fill-muted-foreground [&&]:text-xs"
                    dy={12}
                  />
                {/snippet}
                {#snippet tooltip()}
                  <Chart.Tooltip hideLabel variant="glass" />
                {/snippet}
              </PieChart>
            </Chart.Container>
          {/if}
          {#if loading}
            <div class="mt-3 flex flex-wrap gap-1.5">
              {#each [0, 1, 2, 3, 4, 5, 6] as i (i)}
                <Skeleton class="h-8 w-28 rounded-full" variant="glass" />
              {/each}
            </div>
          {:else}
            <div class="mt-3 flex flex-wrap gap-1.5">
              {#each categoryTotals as cat (cat.categoryId)}
                <div class="inline-flex items-center">
                  <Button
                    variant="outline"
                    size="sm"
                    class="rounded-full"
                    style={selectedPieCategories.has(cat.categoryId)
                      ? `background-color: ${cat.color}; color: ${readableColor(cat.color)}; border-color: ${cat.color}`
                      : `border-color: ${cat.color}40; color: ${cat.color}`}
                    onclick={() => {
                      const next = new Set(selectedPieCategories);
                      if (next.has(cat.categoryId)) next.delete(cat.categoryId);
                      else next.add(cat.categoryId);
                      selectedPieCategories = next;
                    }}
                  >
                    <IconDisplay name={cat.icon ?? undefined} class="mr-1 shrink-0" />
                    {cat.name}
                  </Button>
                  {#if selectedMonth}
                    <a
                      href={monthTransactionsHref(selectedMonth, cat.categoryId)}
                      class="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                      aria-label={`${$LL.analytics.openTransactions()}: ${cat.name}`}
                    >
                      <ArrowUpRight class="size-3.5" />
                    </a>
                  {/if}
                </div>
              {/each}
              {#if selectedPieCategories.size > 0}
                <Button
                  title={$LL.common.reset()}
                  variant="outline"
                  size="icon-sm"
                  class="rounded-full"
                  onclick={() => (selectedPieCategories = new Set())}
                >
                  <BrushCleaning />
                </Button>
              {/if}
            </div>
          {/if}
        </Card.Content>
      </Card.Root>
    </div>

    <div class="flex flex-col gap-4 @3xl/lab:flex-row @3xl/lab:items-stretch">
      <Card.Root variant="solid" class="min-w-0 @3xl/lab:w-[55%] @5xl/lab:w-[65%]">
        <Card.Header>
          <Card.Title class="text-base">{$LL.analytics.byCategoryPerMonth()}</Card.Title>
          <Card.Description>{$LL.analytics.categoryBreakdownByMonth()}</Card.Description>
          <Card.Action>
            <div class="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                disabled={loading || yearOptions.indexOf(Number(selectedBarYear)) <= 0}
                onclick={() => {
                  const idx = yearOptions.indexOf(Number(selectedBarYear));
                  if (idx > 0) selectedBarYear = String(yearOptions[idx - 1]);
                }}
                aria-label={$LL.analytics.previousYear()}
              >
                <ChevronLeft />
              </Button>
              <Select.Root
                type="single"
                value={selectedBarYear}
                onValueChange={(v) => (selectedBarYear = v ?? selectedBarYear)}
                disabled={loading}
              >
                <Select.Trigger size="sm" class="w-22">
                  {selectedBarYear || '—'}
                </Select.Trigger>
                <Select.Content>
                  {#each yearOptions as y (y)}
                    <Select.Item value={String(y)} label={String(y)}>{y}</Select.Item>
                  {/each}
                </Select.Content>
              </Select.Root>
              <Button
                variant="ghost"
                size="icon"
                disabled={loading ||
                  yearOptions.indexOf(Number(selectedBarYear)) >= yearOptions.length - 1}
                onclick={() => {
                  const idx = yearOptions.indexOf(Number(selectedBarYear));
                  if (idx < yearOptions.length - 1) selectedBarYear = String(yearOptions[idx + 1]);
                }}
                aria-label={$LL.analytics.nextYear()}
              >
                <ChevronRight />
              </Button>
            </div>
          </Card.Action>
        </Card.Header>
        <Card.Content class="flex flex-1 flex-col">
          {#if loading}
            <Skeleton variant="glass" class="aspect-video min-h-56 w-full" />
          {:else if barChartData.length === 0}
            <div class="flex h-56 items-center justify-center text-sm text-muted-foreground">
              {$LL.analytics.noData()}
            </div>
          {:else}
            {@const barConfig = Object.fromEntries(
              barSeries.map((s) => [s.key, { label: s.label, color: s.color }])
            )}
            <Chart.Container config={barConfig} class="{chartClass} chart-nav">
              <BarChart
                data={barChartData}
                x="month"
                seriesLayout="stack"
                bind:context={stackedBarContext}
                tooltipContext={{
                  onclick: (event, detail) => {
                    const data = detail.data as Record<string, unknown> | null;
                    const month = data?.month;
                    if (typeof month !== 'string') return;
                    const categoryId = data
                      ? categoryIdAtPointer(event, data, stackedBarContext?.yScale)
                      : undefined;
                    openTransactions(monthTransactionsHref(month, categoryId));
                  }
                }}
                series={barSeries}
                yDomain={barYDomain}
                yPadding={[0, 10]}
                props={{
                  xAxis: {
                    format: formatMonthAxis,
                    tickLabelProps: { rotate: -45, textAnchor: 'end', dy: 4 }
                  },
                  yAxis: {
                    format: formatAxisAmount
                  },
                  bars: {
                    stroke: 'none',
                    initialHeight: 0,
                    initialY: 0,
                    motion: uiPrefs.motion
                      ? { type: 'tween', duration: 600, easing: cubicInOut }
                      : { type: 'tween', duration: 0 }
                  }
                }}
              >
                {#snippet tooltip()}
                  <Chart.Tooltip
                    labelKey="month"
                    labelFormatter={formatTooltipMonth}
                    variant="glass"
                  />
                {/snippet}
              </BarChart>
            </Chart.Container>
          {/if}
          {#if loading}
            <div class="mt-3 flex flex-wrap gap-1.5">
              {#each [0, 1, 2, 3, 4, 5, 6] as i (i)}
                <Skeleton class="h-8 w-28 rounded-full" variant="glass" />
              {/each}
            </div>
          {:else}
            <div class="mt-3 flex flex-wrap gap-1.5">
              {#each categories as cat (cat.id)}
                <Button
                  variant="outline"
                  size="sm"
                  class="rounded-full"
                  style={selectedBarCategories.has(cat.id)
                    ? `background-color: ${cat.color}; color: ${readableColor(cat.color)}; border-color: ${cat.color}`
                    : `border-color: ${cat.color}40; color: ${cat.color}`}
                  onclick={() => {
                    const next = new Set(selectedBarCategories);
                    if (next.has(cat.id)) next.delete(cat.id);
                    else next.add(cat.id);
                    selectedBarCategories = next;
                  }}
                >
                  <IconDisplay name={cat.icon ?? undefined} class="mr-1 shrink-0" />
                  {cat.name}
                </Button>
              {/each}
              {#if selectedBarCategories.size > 0}
                <Button
                  title={$LL.common.reset()}
                  variant="outline"
                  size="icon-sm"
                  class="rounded-full"
                  onclick={() => (selectedBarCategories = new Set())}
                >
                  <BrushCleaning />
                </Button>
              {/if}
            </div>
          {/if}
        </Card.Content>
      </Card.Root>

      <Card.Root variant="solid" class="min-w-0 flex-1">
        <Card.Header>
          <Card.Title class="text-base">{$LL.analytics.momByCategory()}</Card.Title>
          <Card.Description>
            {monthComparison
              ? $LL.analytics.comparedTo({
                  month: formatMonth(monthComparison.previousMonth, $locale, 'instrumental')
                })
              : $LL.analytics.previousMonthFallback()}
          </Card.Description>
        </Card.Header>
        <Card.Content class="overflow-hidden [&&]:p-0">
          {#if loading}
            <table class="w-full text-sm">
              <thead class="sticky top-0 z-10 border-b bg-muted">
                <tr>
                  <th class="px-3 py-2 text-left font-medium text-muted-foreground">
                    {$LL.analytics.colCategory()}
                  </th>
                  <th class="px-3 py-2 text-right font-medium text-muted-foreground">
                    {$LL.analytics.colDelta()}
                  </th>
                </tr>
              </thead>
              <tbody>
                {#each [0, 1, 2, 3, 4, 5, 6] as i (i)}
                  <tr class="border-b border-border/60 last:border-0">
                    <td class="px-3 py-2.5">
                      <div class="flex min-w-0 items-center gap-2">
                        <Skeleton class="size-6 rounded-sm" variant="glass" />
                        <div class="min-w-0 flex-1">
                          <Skeleton class="h-5 w-24" variant="glass" />
                          <Skeleton class="mt-1 h-3 w-32" variant="glass" />
                        </div>
                      </div>
                    </td>
                    <td class="px-3 py-2.5">
                      <div class="ms-auto flex w-fit flex-col items-end gap-1">
                        <Skeleton class="h-4 w-16" variant="glass" />
                        <Skeleton class="h-3 w-10" variant="glass" />
                      </div>
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          {:else if !monthComparison || monthComparison.byCategory.length === 0}
            <p class="p-6 text-sm text-muted-foreground">{$LL.analytics.noCategoryComparison()}</p>
          {:else}
            <table class="w-full text-sm">
              <thead class="sticky top-0 z-10 border-b bg-muted">
                <tr>
                  <th class="px-3 py-2 text-left font-medium text-muted-foreground">
                    {$LL.analytics.colCategory()}
                  </th>
                  <th class="px-3 py-2 text-right font-medium text-muted-foreground">
                    {$LL.analytics.colDelta()}
                  </th>
                </tr>
              </thead>
              <tbody>
                {#each monthComparison.byCategory as row (row.categoryId)}
                  <tr class="border-b border-border/60 last:border-0">
                    <td class="px-3 py-2.5">
                      <div class="flex min-w-0 items-center gap-2">
                        <CategoryIcon icon={row.icon} color={row.color} size="sm" />
                        <div class="min-w-0">
                          <p class="truncate font-medium">{row.name}</p>
                          <p class="text-xs text-muted-foreground tabular-nums">
                            <a
                              href={monthTransactionsHref(
                                monthComparison.month,
                                row.categoryId
                              )}
                              class="underline-offset-2 hover:underline"
                            >
                              {formatAmount(row.currentTotal)}
                            </a>
                            <span class="text-muted-foreground/70">
                              ←
                              <a
                                href={monthTransactionsHref(
                                  monthComparison.previousMonth,
                                  row.categoryId
                                )}
                                class="underline-offset-2 hover:underline"
                              >
                                {formatAmount(row.previousTotal)}
                              </a>
                            </span>
                          </p>
                        </div>
                      </div>
                    </td>
                    <td class="px-3 py-2.5 text-right">
                      <p class="font-medium tabular-nums {deltaClass(row.delta)}">
                        {formatDeltaKopecks(row.delta)}
                      </p>
                      <p class="text-xs text-muted-foreground tabular-nums">
                        {formatDeltaPercent(row.deltaPercent)}
                      </p>
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          {/if}
        </Card.Content>
      </Card.Root>
    </div>

    <div class="flex flex-col gap-4 @3xl/lab:flex-row @3xl/lab:items-stretch">
      <Card.Root variant="solid" class="min-w-0 @3xl/lab:w-[42%]">
        <Card.Header>
          <Card.Title class="text-base">{$LL.lab.weekday()}</Card.Title>
          <Card.Description>
            {#if busiestWeekday}
              {$LL.lab.busiest()}: {busiestWeekday}
            {:else}
              {selectedMonth ? formatMonth(selectedMonth, $locale) : '—'}
            {/if}
          </Card.Description>
        </Card.Header>
        <Card.Content class="flex flex-1 flex-col">
          {#if loading}
            <Skeleton variant="glass" class="aspect-video min-h-56 w-full" />
          {:else if weekdayChartData.every((d) => d.total === 0)}
            <div class="flex h-56 items-center justify-center text-sm text-muted-foreground">
              {$LL.analytics.noDataMonth()}
            </div>
          {:else}
            {@const weekdayConfig = {
              total: { label: $LL.analytics.expenses(), color: 'var(--chart-1)' }
            }}
            <Chart.Container config={weekdayConfig} class={chartClass}>
              <BarChart
                data={weekdayChartData}
                x="weekday"
                series={[
                  { key: 'total', label: $LL.analytics.expensesRub(), color: 'var(--chart-1)' }
                ]}
                yDomain={chartYDomain}
                yPadding={[0, 10]}
                props={{
                  yAxis: {
                    format: formatAxisAmount
                  },
                  bars: {
                    stroke: 'none',
                    initialHeight: 0,
                    initialY: 0,
                    motion: uiPrefs.motion
                      ? { type: 'tween', duration: 600, easing: cubicInOut }
                      : { type: 'tween', duration: 0 }
                  }
                }}
              >
                {#snippet tooltip()}
                  <Chart.Tooltip labelKey="weekday" variant="glass" />
                {/snippet}
              </BarChart>
            </Chart.Container>
          {/if}
        </Card.Content>
      </Card.Root>

      <Card.Root variant="solid" class="min-w-0 flex-1 @3xl/lab:w-[58%]">
        <Card.Header>
          <Card.Title class="text-base">{$LL.lab.daily()}</Card.Title>
          <Card.Description>
            {selectedMonth ? formatMonth(selectedMonth, $locale) : '—'}
          </Card.Description>
        </Card.Header>
        <Card.Content class="flex flex-1 flex-col">
          {#if loading}
            <Skeleton variant="glass" class="aspect-video min-h-56 w-full" />
          {:else if dailyChartData.length === 0}
            <p class="text-sm text-muted-foreground">{$LL.analytics.noDataMonth()}</p>
          {:else}
            {@const dailyConfig = {
              total: { label: $LL.analytics.expenses(), color: 'var(--chart-1)' }
            }}
            <Chart.Container config={dailyConfig} class="{chartClass} chart-nav">
              <BarChart
                data={dailyChartData}
                x="day"
                tooltipContext={{
                  onclick: (_event, detail) => {
                    const dayNumber = (detail.data as { day?: unknown } | null)?.day;
                    if (!selectedMonth || typeof dayNumber !== 'number') return;
                    const day = `${selectedMonth}-${String(dayNumber).padStart(2, '0')}`;
                    openTransactions(transactionsHref({ from: day, to: day }));
                  }
                }}
                series={[
                  { key: 'total', label: $LL.analytics.expensesRub(), color: 'var(--chart-1)' }
                ]}
                yDomain={chartYDomain}
                yPadding={[0, 10]}
                props={{
                  xAxis: {
                    format: (d: number) => (d === 1 || d % 5 === 0 ? String(d) : '')
                  },
                  yAxis: {
                    format: formatAxisAmount
                  },
                  bars: {
                    stroke: 'none',
                    initialHeight: 0,
                    initialY: 0,
                    motion: uiPrefs.motion
                      ? { type: 'tween', duration: 600, easing: cubicInOut }
                      : { type: 'tween', duration: 0 }
                  }
                }}
              >
                {#snippet tooltip()}
                  <Chart.Tooltip labelKey="day" labelFormatter={formatTooltipDay} variant="glass" />
                {/snippet}
              </BarChart>
            </Chart.Container>
          {/if}
        </Card.Content>
      </Card.Root>
    </div>

    <div class="grid grid-cols-1 gap-4 @3xl/lab:grid-cols-2">
      <Card.Root class="[&&]:gap-0">
        <Card.Header>
          <Card.Description class="text-xs tracking-wide uppercase">
            {$LL.analytics.totalAllTime()}
          </Card.Description>
        </Card.Header>
        <Card.Content>
          {#if loading}
            <Skeleton class="h-7 w-28" variant="glass" />
          {:else}
            <p class="text-xl font-semibold tabular-nums">
              <CountUp to={totalAllTime} format={formatAmount} />
            </p>
          {/if}
        </Card.Content>
      </Card.Root>

      <Card.Root class="[&&]:gap-0">
        <Card.Header>
          <Card.Description class="text-xs tracking-wide uppercase">
            {$LL.analytics.monthlyAverage()}
          </Card.Description>
        </Card.Header>
        <Card.Content>
          {#if loading}
            <Skeleton class="h-7 w-28" variant="glass" />
          {:else}
            <p class="text-xl font-semibold tabular-nums">
              <CountUp to={Math.round(avgMonthly)} format={formatAmount} />
            </p>
          {/if}
        </Card.Content>
      </Card.Root>
    </div>
  </div>
</div>

<style>
  :global(.chart-nav .lc-tooltip-context),
  :global(.chart-nav .lc-tooltip-rect),
  :global(.chart-nav .lc-pie-arc) {
    cursor: pointer;
  }
</style>
