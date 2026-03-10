<script lang="ts">
  import { onMount } from 'svelte';
  import * as Card from '$lib/components/ui/card';
  import { Button } from '$lib/components/ui/button';
  import * as Select from '$lib/components/ui/select';
  import * as Chart from '$lib/components/ui/chart';
  import { Skeleton } from '$lib/components/ui/skeleton';
  import { Spinner } from '$lib/components/ui/spinner';
  import { AreaChart, Area, BarChart, ChartClipPath, PieChart, Text } from 'layerchart';
  import { curveNatural } from 'd3-shape';
  import { cubicInOut } from 'svelte/easing';
  import { formatAmount, formatMonth, formatMonthChart } from '$lib/utils/format';
  import { IconDisplay } from '$lib/components/ui/icon-picker';
  import CategoryIcon from '$lib/components/category-icon.svelte';
  import { toast } from 'svelte-sonner';
  import { readableColor } from '$lib/utils.js';
  import { ChevronLeft, ChevronRight } from '@lucide/svelte';

  type Category = {
    id: number;
    name: string;
    icon: string | null;
    color: string;
  };

  type MonthlyTotal = { month: string; total: number };
  type CategoryTotal = {
    categoryId: number;
    name: string;
    icon: string | null;
    color: string;
    total: number;
  };
  type BreakdownRow = {
    month: string;
    categoryId: number;
    name: string;
    color: string;
    total: number;
  };

  let transactions = $state<{ id: number; amount: number; createdAt: string }[]>([]);
  let categories = $state<Category[]>([]);
  let monthlyTotals = $state<MonthlyTotal[]>([]);
  let categoryTotals = $state<CategoryTotal[]>([]);
  let breakdownRows = $state<BreakdownRow[]>([]);
  let loading = $state(true);

  let availableMonths = $derived([...new Set(monthlyTotals.map((m) => m.month))].sort());
  let selectedMonth = $state('');

  let selectedPieCategories = $state<Set<number>>(new Set());
  let selectedBarCategories = $state<Set<number>>(new Set());

  let selectedAreaYear = $state('');
  let selectedBarYear = $state('');

  async function loadAnalytics(month?: string) {
    const url = month ? `/api/analytics?month=${month}` : '/api/analytics';
    const res = await fetch(url);
    const data = await res.json();
    if (data.success) {
      monthlyTotals = data.data.monthlyTotals;
      categoryTotals = data.data.categoryTotals;
      breakdownRows = data.data.monthlyCategoryBreakdown;
    }
  }

  async function loadTransactions() {
    const res = await fetch('/api/transactions?limit=500');
    const data = await res.json();
    if (data.success) transactions = data.data;
  }

  async function loadCategories() {
    const res = await fetch('/api/categories');
    const data = await res.json();
    if (data.success) categories = data.data;
  }

  async function init() {
    loading = true;
    try {
      await Promise.all([loadAnalytics(), loadTransactions(), loadCategories()]);
      if (monthlyTotals.length > 0) {
        selectedMonth = monthlyTotals[monthlyTotals.length - 1].month;
        const latestYear = monthlyTotals[monthlyTotals.length - 1].month.slice(0, 4);
        selectedAreaYear = latestYear;
        selectedBarYear = latestYear;
      }
    } catch {
      toast.error('Failed to load analytics');
    } finally {
      loading = false;
    }
  }

  async function onMonthChange(month: string) {
    selectedMonth = month;
    await loadAnalytics(month);
  }

  function prevMonth() {
    const idx = availableMonths.indexOf(selectedMonth);
    if (idx > 0) onMonthChange(availableMonths[idx - 1]);
  }

  function nextMonth() {
    const idx = availableMonths.indexOf(selectedMonth);
    if (idx >= 0 && idx < availableMonths.length - 1) {
      onMonthChange(availableMonths[idx + 1]);
    }
  }

  const availableYears = $derived(
    [...new Set(monthlyTotals.map((m) => m.month.slice(0, 4)))].sort()
  );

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

  onMount(init);
</script>

<div class="container mx-auto max-w-6xl space-y-4 p-4 md:p-8">
  <div class="flex items-center gap-2">
    <Button
      variant="outline"
      size="icon"
      disabled={loading || availableMonths.indexOf(selectedMonth) <= 0}
      onclick={prevMonth}
      aria-label="Previous month"
    >
      <ChevronLeft />
    </Button>
    <Select.Root
      type="single"
      value={selectedMonth}
      onValueChange={onMonthChange}
      disabled={loading}
    >
      <Select.Trigger class="min-w-32 max-sm:w-full!">
        {selectedMonth ? formatMonth(selectedMonth) : 'Select month'}
      </Select.Trigger>
      <Select.Content>
        {#each availableMonths as m}
          <Select.Item value={m} label={formatMonth(m)}>{formatMonth(m)}</Select.Item>
        {/each}
      </Select.Content>
    </Select.Root>
    <Button
      variant="outline"
      size="icon"
      disabled={loading || availableMonths.indexOf(selectedMonth) >= availableMonths.length - 1}
      onclick={nextMonth}
      aria-label="Next month"
    >
      <ChevronRight />
    </Button>
  </div>

  <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
    <Card.Root class="gap-0">
      <Card.Header>
        <Card.Description>Current month</Card.Description>
      </Card.Header>
      <Card.Content class="flex flex-1 flex-col justify-center">
        {#if loading}
          <Spinner class="mt-1 size-8" />
        {:else}
          <p class="text-xl font-bold">{formatAmount(currentMonthTotal)}</p>
          <p class="text-sm text-muted-foreground">
            {selectedMonth ? formatMonth(selectedMonth) : '—'}
          </p>
        {/if}
      </Card.Content>
    </Card.Root>
    <Card.Root class="gap-0">
      <Card.Header>
        <Card.Description>Top category</Card.Description>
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
        <Card.Title class="text-base">Monthly spending trend</Card.Title>
        <Card.Description>Total expenses by month</Card.Description>
        <Card.Action>
          <div class="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              class="size-7"
              disabled={loading || availableYears.indexOf(selectedAreaYear) <= 0}
              onclick={() => {
                const idx = availableYears.indexOf(selectedAreaYear);
                if (idx > 0) selectedAreaYear = availableYears[idx - 1];
              }}
              aria-label="Previous year"
            >
              <ChevronLeft class="size-4" />
            </Button>
            <Select.Root
              type="single"
              value={selectedAreaYear}
              onValueChange={(v) => (selectedAreaYear = v)}
              disabled={loading}
            >
              <Select.Trigger size="sm" class="min-w-16">
                {selectedAreaYear || '—'}
              </Select.Trigger>
              <Select.Content>
                {#each availableYears as y}
                  <Select.Item value={y} label={y}>{y}</Select.Item>
                {/each}
              </Select.Content>
            </Select.Root>
            <Button
              variant="ghost"
              size="icon"
              class="size-7"
              disabled={loading ||
                availableYears.indexOf(selectedAreaYear) >= availableYears.length - 1}
              onclick={() => {
                const idx = availableYears.indexOf(selectedAreaYear);
                if (idx < availableYears.length - 1) selectedAreaYear = availableYears[idx + 1];
              }}
              aria-label="Next year"
            >
              <ChevronRight class="size-4" />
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
            No data
          </div>
        {:else}
          {@const chartConfig = { total: { label: 'Expenses', color: 'var(--chart-1)' } }}
          <Chart.Container config={chartConfig} class="max-h-96 min-h-56 w-full pb-12">
            <AreaChart
              data={areaChartData}
              x="month"
              axis="x"
              yPadding={[10, 10]}
              series={[{ key: 'total', label: 'Expenses ₽', color: 'var(--chart-1)' }]}
              props={{
                area: {
                  curve: curveNatural,
                  'fill-opacity': 0.4,
                  line: { class: 'stroke-1' },
                  motion: 'tween'
                },
                xAxis: {
                  format: (d: string) => formatMonthChart(d),
                  tickLabelProps: { rotate: -45, textAnchor: 'end', dy: 4 }
                },
                yAxis: { format: () => '' }
              }}
            >
              {#snippet marks({ series, getAreaProps })}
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
                  {#each series as s, i (s.key)}
                    <Area {...getAreaProps(s, i)} fill="url(#fillExpenses)" />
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
                      return formatMonthChart(month);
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
        <Card.Title class="text-base">Spending by category</Card.Title>
        <Card.Description>Breakdown for the selected month</Card.Description>
      </Card.Header>
      <Card.Content class="flex-1">
        {#if loading}
          <Skeleton class="h-56 w-full" />
        {:else if pieDataFiltered.length === 0}
          <div
            class="flex h-full min-h-48 items-center justify-center text-sm text-muted-foreground"
          >
            No data for this month
          </div>
        {:else}
          {@const pieConfig = Object.fromEntries(
            pieDataFiltered.map((d) => [d.key, { label: d.key, color: d.color }])
          )}
          <Chart.Container config={pieConfig} class="max-h-96 min-h-56 w-full">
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
                  value="total"
                  textAnchor="middle"
                  verticalAnchor="middle"
                  class="fill-muted-foreground text-xs"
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
                Reset
              </Button>
            {/if}
          </div>
        {/if}
      </Card.Content>
    </Card.Root>

    <Card.Root class="sm:col-span-2">
      <Card.Header>
        <Card.Title class="text-base">Spending by category per month</Card.Title>
        <Card.Description>Category breakdown by month</Card.Description>
        <Card.Action>
          <div class="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              class="size-7"
              disabled={loading || availableYears.indexOf(selectedBarYear) <= 0}
              onclick={() => {
                const idx = availableYears.indexOf(selectedBarYear);
                if (idx > 0) selectedBarYear = availableYears[idx - 1];
              }}
              aria-label="Previous year"
            >
              <ChevronLeft class="size-4" />
            </Button>
            <Select.Root
              type="single"
              value={selectedBarYear}
              onValueChange={(v) => (selectedBarYear = v)}
              disabled={loading}
            >
              <Select.Trigger size="sm" class="min-w-16">
                {selectedBarYear || '—'}
              </Select.Trigger>
              <Select.Content>
                {#each availableYears as y}
                  <Select.Item value={y} label={y}>{y}</Select.Item>
                {/each}
              </Select.Content>
            </Select.Root>
            <Button
              variant="ghost"
              size="icon"
              class="size-7"
              disabled={loading ||
                availableYears.indexOf(selectedBarYear) >= availableYears.length - 1}
              onclick={() => {
                const idx = availableYears.indexOf(selectedBarYear);
                if (idx < availableYears.length - 1) selectedBarYear = availableYears[idx + 1];
              }}
              aria-label="Next year"
            >
              <ChevronRight class="size-4" />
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
            No data
          </div>
        {:else}
          {@const barConfig = Object.fromEntries(
            barSeries.map((s) => [s.key, { label: s.label, color: s.color }])
          )}
          <Chart.Container config={barConfig} class="max-h-96 min-h-56 w-full pb-12">
            <BarChart
              data={barChartData}
              x="month"
              axis="x"
              seriesLayout="stack"
              series={barSeries}
              props={{
                xAxis: {
                  format: (d: string) => formatMonthChart(d),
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
                      return formatMonthChart(month);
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
                Reset
              </Button>
            {/if}
          </div>
        {/if}
      </Card.Content>
    </Card.Root>

    <Card.Root class="gap-0 border-dashed">
      <Card.Header>
        <Card.Description>Total spent (all time)</Card.Description>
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
        <Card.Description>Monthly average</Card.Description>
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
