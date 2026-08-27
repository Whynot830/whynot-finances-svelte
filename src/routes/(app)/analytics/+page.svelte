<script lang="ts">
  import { transactionsApi, categoriesApi, analyticsApi } from '$lib/api';
  import * as Card from '$lib/components/ui/card';
  import { Button } from '$lib/components/ui/button';
  import * as Select from '$lib/components/ui/select';
  import * as Chart from '$lib/components/ui/chart';
  import { Skeleton } from '$lib/components/ui/skeleton';
  import { Spinner } from '$lib/components/ui/spinner';
  import { AreaChart, Area, BarChart, ChartClipPath, PieChart, Text } from 'layerchart';
  import { curveCatmullRom } from 'd3-shape';
  import { cubicInOut } from 'svelte/easing';
  import {
    formatAmount,
    formatMonth,
    formatMonthChart,
    formatMonthShort,
    formatDeltaKopecks,
    formatDeltaPercent
  } from '$lib/utils/format';
  import { IconDisplay } from '$lib/components/ui/icon-picker';
  import CategoryIcon from '$lib/components/category-icon.svelte';
  import { readableColor } from '$lib/utils.js';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import { Input } from '$lib/components/ui/input';
  import { page } from '$app/state';
  import LL, { locale } from '$lib/i18n/i18n-svelte';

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

  const formatMonthAxis = $derived.by(() => (d: string) => formatMonthShort(d, $locale));
  const formatMonthChartLabel = $derived.by(() => (d: string) => formatMonthChart(d, $locale));
</script>

<div class="container mx-auto max-w-6xl space-y-4 p-4 md:p-8">
  <div class="flex items-center gap-2">
    <Input
      type="month"
      bind:value={selectedMonth}
      min={monthMin}
      max={monthMax}
      disabled={loading}
    />
  </div>

  <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
    <Card.Root class="gap-0">
      <Card.Header>
        <Card.Description>{$LL.analytics.selectedMonthTotal()}</Card.Description>
      </Card.Header>
      <Card.Content class="flex flex-1 flex-col justify-center gap-2">
        {#if loading}
          <Spinner class="mt-1 size-8" />
        {:else}
          <p class="text-xl font-bold">{formatAmount(currentMonthTotal)}</p>
          <p class="text-sm text-muted-foreground">
            {selectedMonth ? formatMonth(selectedMonth, $locale) : '—'}
          </p>
          {#if monthComparison && monthComparison.previousTotal === 0 && monthComparison.currentTotal > 0}
            <p class="text-sm text-muted-foreground">
              {$LL.analytics.noSpendingPrevMonth({
                month: formatMonth(monthComparison.previousMonth, $locale, 'prepositional')
              })}
            </p>
          {:else if monthComparison}
            <p class="text-sm">
              <span class="text-muted-foreground"
                >{$LL.analytics.vsPreviousMonth({
                  month: formatMonth(monthComparison.previousMonth, $locale, 'dative')
                })}</span
              >
              <span class="ms-1 font-medium">{formatDeltaKopecks(monthComparison.delta)}</span>
              <span class="ms-1 text-muted-foreground"
                >({formatDeltaPercent(monthComparison.deltaPercent)})</span
              >
            </p>
          {/if}
        {/if}
      </Card.Content>
    </Card.Root>
    <Card.Root class="gap-0">
      <Card.Header>
        <Card.Description>{$LL.analytics.topCategory()}</Card.Description>
      </Card.Header>
      <Card.Content class="flex flex-1 flex-col justify-center">
        {#if loading}
          <Spinner class="mt-1 size-8" />
        {:else if topCategory}
          <div class="flex items-center gap-2">
            <CategoryIcon icon={topCategory.icon} color={topCategory.color} size="md" />
            <span class="font-bold">{topCategory.name}</span>
          </div>
        {:else}
          <p class="text-sm text-muted-foreground">—</p>
        {/if}
      </Card.Content>
    </Card.Root>

    <Card.Root class="sm:col-span-2">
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
      <Card.Content class="overflow-hidden p-0">
        {#if loading}
          <div class="p-6">
            <Skeleton class="h-40 w-full" />
          </div>
        {:else if !monthComparison || monthComparison.byCategory.length === 0}
          <p class="p-6 text-sm text-muted-foreground">{$LL.analytics.noCategoryComparison()}</p>
        {:else}
          <div class="max-h-80 overflow-auto">
            <table class="w-full text-sm">
              <thead class="sticky top-0 z-10 border-b bg-muted">
                <tr>
                  <th class="px-3 py-2 text-left font-medium text-muted-foreground md:px-4 md:py-3"
                    >{$LL.analytics.colCategory()}</th
                  >
                  <th
                    class="px-3 py-2 text-right font-medium whitespace-nowrap text-muted-foreground md:px-4 md:py-3"
                    >{$LL.analytics.colThisMonth()}</th
                  >
                  <th
                    class="px-3 py-2 text-right font-medium whitespace-nowrap text-muted-foreground md:px-4 md:py-3"
                    >{$LL.analytics.colPrev()}</th
                  >
                  <th
                    class="px-3 py-2 text-right font-medium whitespace-nowrap text-muted-foreground md:px-4 md:py-3"
                    >{$LL.analytics.colDelta()}</th
                  >
                  <th
                    class="px-3 py-2 text-right font-medium whitespace-nowrap text-muted-foreground md:px-4 md:py-3"
                    >{$LL.analytics.colDeltaPercent()}</th
                  >
                </tr>
              </thead>
              <tbody>
                {#each monthComparison.byCategory as row (row.categoryId)}
                  <tr
                    class="border-b border-border/60 transition-colors last:border-0 hover:bg-muted/30"
                  >
                    <td class="px-3 py-2 md:px-4 md:py-3">
                      <div class="flex min-w-0 items-center gap-2">
                        <CategoryIcon icon={row.icon} color={row.color} size="md" />
                        <span class="truncate font-medium">{row.name}</span>
                      </div>
                    </td>
                    <td class="px-3 py-2 text-right font-medium tabular-nums md:px-4 md:py-3">
                      {formatAmount(row.currentTotal)}
                    </td>
                    <td
                      class="px-3 py-2 text-right text-muted-foreground tabular-nums md:px-4 md:py-3"
                    >
                      {formatAmount(row.previousTotal)}
                    </td>
                    <td class="px-3 py-2 text-right font-medium tabular-nums md:px-4 md:py-3">
                      {formatDeltaKopecks(row.delta)}
                    </td>
                    <td
                      class="px-3 py-2 text-right text-muted-foreground tabular-nums md:px-4 md:py-3"
                    >
                      {formatDeltaPercent(row.deltaPercent)}
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        {/if}
      </Card.Content>
    </Card.Root>

    <Card.Root class="sm:col-span-2">
      <Card.Header>
        <Card.Title class="text-base">{$LL.analytics.spendingByCategory()}</Card.Title>
        <Card.Description>{$LL.analytics.breakdownSelectedMonth()}</Card.Description>
      </Card.Header>
      <Card.Content class="flex-1">
        {#if loading}
          <Skeleton class="h-56 w-full" />
        {:else if pieDataFiltered.length === 0}
          <div
            class="flex h-full min-h-48 items-center justify-center text-sm text-muted-foreground"
          >
            {$LL.analytics.noDataMonth()}
          </div>
        {:else}
          {@const pieConfig = Object.fromEntries(
            pieDataFiltered.map((d) => [d.key, { label: d.key, color: d.color }])
          )}
          <Chart.Container config={pieConfig} class="max-h-96 min-h-56 w-full pb-2">
            <PieChart
              data={pieDataFiltered}
              key="key"
              value="value"
              c={(d) => d.color}
              innerRadius={-30}
              outerRadius={120}
              cornerRadius={4}
              padAngle={0.02}
              legend={false}
              cRange={pieDataFiltered.map((d) => d.color)}
              props={{
                pie: { motion: { type: 'tween', duration: 800, easing: cubicInOut } }
              }}
            >
              {#snippet aboveMarks()}
                <Text
                  value={formatAmount(pieTotal)}
                  textAnchor="middle"
                  verticalAnchor="middle"
                  class="fill-foreground text-lg! font-semibold"
                  dy={-6}
                />
                <Text
                  value={$LL.common.total()}
                  textAnchor="middle"
                  verticalAnchor="middle"
                  class="fill-muted-foreground [&&]:text-sm"
                  dy={12}
                />
              {/snippet}
              {#snippet tooltip()}
                <Chart.Tooltip />
              {/snippet}
            </PieChart>
          </Chart.Container>
        {/if}
        {#if !loading}
          <div class="mt-4 flex flex-wrap gap-1.5">
            {#each categoryTotals as cat (cat.categoryId)}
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
            {/each}
            {#if selectedPieCategories.size > 0}
              <Button
                variant="outline"
                size="sm"
                class="rounded-full text-muted-foreground"
                onclick={() => (selectedPieCategories = new Set())}
              >
                {$LL.common.reset()}
              </Button>
            {/if}
          </div>
        {/if}
      </Card.Content>
    </Card.Root>

    <Card.Root class="sm:col-span-2">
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
                {#each yearOptions as y}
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
      <Card.Content class="flex-1">
        {#if loading}
          <Skeleton class="h-56 w-full" />
        {:else if areaChartData.length === 0}
          <div
            class="flex h-full min-h-48 items-center justify-center text-sm text-muted-foreground"
          >
            {$LL.analytics.noData()}
          </div>
        {:else}
          {@const chartConfig = {
            total: { label: $LL.analytics.expenses(), color: 'var(--chart-1)' }
          }}
          <Chart.Container config={chartConfig} class="max-h-96 min-h-56 w-full pb-2">
            <AreaChart
              data={areaChartData}
              x="month"
              axis="x"
              yPadding={[10, 10]}
              series={[
                { key: 'total', label: $LL.analytics.expensesRub(), color: 'var(--chart-1)' }
              ]}
              props={{
                area: {
                  curve: curveCatmullRom.alpha(0.5),
                  fillOpacity: 0.4,
                  line: { class: 'stroke-1' },
                  motion: 'tween'
                },
                xAxis: {
                  format: formatMonthAxis,
                  tickLabelProps: { rotate: -45, textAnchor: 'end', dy: 4 }
                }
              }}
            >
              {#snippet marks({ context })}
                <defs>
                  <linearGradient id="fillExpenses" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stop-color="var(--color-total)" stop-opacity={1} />
                    <stop offset="95%" stop-color="var(--color-total)" stop-opacity={0.1} />
                  </linearGradient>
                </defs>
                <ChartClipPath
                  initialWidth={0}
                  motion={{
                    width: { type: 'tween', duration: 1000, easing: cubicInOut }
                  }}
                >
                  {#each context.series.visibleSeries as s (s.key)}
                    <Area
                      seriesKey={s.key}
                      fill="url(#fillExpenses)"
                      curve={curveCatmullRom.alpha(0.5)}
                      fillOpacity={0.4}
                      line={{ class: 'stroke-1' }}
                      motion="tween"
                    />
                  {/each}
                </ChartClipPath>
              {/snippet}
              {#snippet tooltip()}
                <Chart.Tooltip
                  labelKey="month"
                  labelFormatter={(value, payload) => {
                    const month =
                      payload?.[0]?.payload?.month ??
                      payload?.[0]?.payload?.payload?.month ??
                      value;
                    if (typeof month === 'string' && /^\d{4}-\d{2}$/.test(month)) {
                      return formatMonthChartLabel(month);
                    }
                    return value != null ? String(value) : '';
                  }}
                />
              {/snippet}
            </AreaChart>
          </Chart.Container>
        {/if}
      </Card.Content>
    </Card.Root>

    <Card.Root class="sm:col-span-2">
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
                {#each yearOptions as y}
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
      <Card.Content>
        {#if loading}
          <Skeleton class="h-56 w-full" />
        {:else if barChartData.length === 0}
          <div
            class="flex h-full min-h-48 items-center justify-center text-sm text-muted-foreground"
          >
            {$LL.analytics.noData()}
          </div>
        {:else}
          {@const barConfig = Object.fromEntries(
            barSeries.map((s) => [s.key, { label: s.label, color: s.color }])
          )}
          <Chart.Container config={barConfig} class="max-h-96 min-h-56 w-full pb-2">
            <BarChart
              data={barChartData}
              x="month"
              axis="x"
              seriesLayout="stack"
              series={barSeries}
              yPadding={[0, 10]}
              props={{
                xAxis: {
                  format: formatMonthAxis,
                  tickLabelProps: { rotate: -45, textAnchor: 'end', dy: 4 }
                },
                bars: {
                  stroke: 'none',
                  initialHeight: 0,
                  initialY: 0,
                  motion: { type: 'tween', duration: 600, easing: cubicInOut }
                }
              }}
            >
              {#snippet tooltip()}
                <Chart.Tooltip
                  labelKey="month"
                  labelFormatter={(value, payload) => {
                    const month =
                      payload?.[0]?.payload?.month ??
                      payload?.[0]?.payload?.payload?.month ??
                      value;
                    if (typeof month === 'string' && /^\d{4}-\d{2}$/.test(month)) {
                      return formatMonthChartLabel(month);
                    }
                    return value != null ? String(value) : '';
                  }}
                />
              {/snippet}
            </BarChart>
          </Chart.Container>
        {/if}
        {#if !loading}
          <div class="mt-4 flex flex-wrap gap-1.5">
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
                variant="outline"
                size="sm"
                class="rounded-full text-muted-foreground"
                onclick={() => (selectedBarCategories = new Set())}
              >
                {$LL.common.reset()}
              </Button>
            {/if}
          </div>
        {/if}
      </Card.Content>
    </Card.Root>

    <Card.Root class="gap-0 border-dashed">
      <Card.Header>
        <Card.Description>{$LL.analytics.totalAllTime()}</Card.Description>
      </Card.Header>
      <Card.Content class="flex flex-1 flex-col justify-center">
        {#if loading}
          <Spinner class="mt-1 size-8" />
        {:else}
          <p class="text-xl font-bold">{formatAmount(totalAllTime)}</p>
        {/if}
      </Card.Content>
    </Card.Root>
    <Card.Root class="gap-0 border-dashed">
      <Card.Header>
        <Card.Description>{$LL.analytics.monthlyAverage()}</Card.Description>
      </Card.Header>
      <Card.Content class="flex flex-1 flex-col justify-center">
        {#if loading}
          <Spinner class="mt-1 size-8" />
        {:else}
          <p class="text-xl font-bold">{formatAmount(Math.round(avgMonthly))}</p>
        {/if}
      </Card.Content>
    </Card.Root>
  </div>
</div>
