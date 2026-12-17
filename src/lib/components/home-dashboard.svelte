<script lang="ts">
  import { beforeNavigate } from '$app/navigation';
  import type { Transaction } from '#lib/types.ts';
  import { createSaveTransactionHandler } from '#lib/actions/transactions.ts';
  import { transactionsApi, categoriesApi, analyticsApi } from '#lib/api/index.ts';
  import { Button } from '#lib/components/ui/button/index.ts';
  import * as Card from '#lib/components/ui/card/index.ts';
  import { Progress } from '#lib/components/ui/progress/index.ts';
  import {
    formatAmount,
    formatCount,
    formatMonth,
    formatDeltaKopecks,
    formatDeltaPercent
  } from '#lib/utils/format.ts';
  import CategoryIcon from '#lib/components/category-icon.svelte';
  import ChartColumn from '@lucide/svelte/icons/chart-column';
  import List from '@lucide/svelte/icons/list';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import {
    endOfMonth,
    endOfWeek,
    getLocalTimeZone,
    startOfMonth,
    startOfWeek,
    today
  } from '@internationalized/date';
  import TransactionForm from '#lib/components/transaction-form.svelte';
  import { Skeleton } from '#lib/components/ui/skeleton/index.ts';
  import CountUp from '#lib/components/count-up.svelte';
  import { headerExtras, openAddExpense } from '#lib/stores/header-store.ts';
  import LL, { locale } from '#lib/i18n/index.ts';

  let {
    pagePath = '/',
    analyticsBase = '/analytics'
  }: {
    pagePath?: string;
    analyticsBase?: string;
  } = $props();

  const categoriesQuery = categoriesApi.queries.useCategoriesList();
  const transactionsQuery = transactionsApi.queries.useTransactionsList({ limit: 200 });
  const analyticsQuery = analyticsApi.queries.useAnalytics(() => undefined);
  const createTransactionMutation = transactionsApi.mutations.useCreateTransaction();
  const updateTransactionMutation = transactionsApi.mutations.useUpdateTransaction();

  const categories = $derived(categoriesQuery.data ?? []);
  const transactions = $derived(transactionsQuery.data ?? []);
  const loadingHome = $derived(analyticsQuery.isPending || transactionsQuery.isPending);
  const categoryTotalsHome = $derived(analyticsQuery.data?.categoryTotals ?? []);
  const monthlyTotalsHome = $derived(analyticsQuery.data?.monthlyTotals ?? []);
  const monthComparisonHome = $derived(analyticsQuery.data?.monthComparison ?? null);
  const monthTotal = $derived(monthComparisonHome?.currentTotal ?? 0);
  const periodSpending = $derived(analyticsQuery.data?.periodSpending ?? null);
  const topCategory = $derived(categoryTotalsHome[0] ?? null);

  const yearOverYearHome = $derived.by(() => {
    const cmp = monthComparisonHome;
    if (!cmp) return null;
    const [year, month] = cmp.month.split('-').map(Number);
    const lastYearYm = `${year - 1}-${String(month).padStart(2, '0')}`;
    const previousYearTotal = monthlyTotalsHome.find((t) => t.month === lastYearYm)?.total ?? 0;
    const delta = cmp.currentTotal - previousYearTotal;
    const deltaPercent = previousYearTotal === 0 ? null : (delta / previousYearTotal) * 100;
    return { lastYearYm, previousYearTotal, delta, deltaPercent };
  });

  const projectedMonthEnd = $derived(monthTotal + (periodSpending?.monthProjectionRemaining ?? 0));

  const monthProgress = $derived.by(() => {
    const now = new Date();
    const current = now.getDate();
    const total = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return { current, total, pct: Math.round((current / total) * 100) };
  });

  const monthTxs = $derived.by(() => {
    const ym = monthComparisonHome?.month;
    if (!ym) return [];
    return transactions.filter((tx) => tx.createdAt.startsWith(ym));
  });
  const monthTxCount = $derived(monthTxs.length);
  const avgCheck = $derived(monthTxCount > 0 ? Math.round(monthTotal / monthTxCount) : 0);

  const analyticsMonthHref = $derived(
    monthComparisonHome?.month
      ? `${analyticsBase}?month=${monthComparisonHome.month}`
      : analyticsBase
  );

  const txPeriodQuery = $derived.by(() => {
    const now = today(getLocalTimeZone());
    const ymd = (d: { year: number; month: number; day: number }) =>
      `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
    const range = (from: { year: number; month: number; day: number }, to: typeof from) =>
      `from=${ymd(from)}&to=${ymd(to)}`;
    return {
      today: range(now, now),
      week: range(startOfWeek(now, 'en-GB'), endOfWeek(now, 'en-GB')),
      month: range(startOfMonth(now), endOfMonth(now))
    };
  });
  const categoryMonthQuery = $derived(txPeriodQuery.month);

  let formOpen = $state(false);
  let editingTransaction = $state<Transaction | null>(null);

  const saveTransaction = createSaveTransactionHandler(
    createTransactionMutation,
    updateTransactionMutation,
    () => editingTransaction
  );

  function openCreate() {
    editingTransaction = null;
    formOpen = true;
  }

  function deltaClass(delta: number) {
    if (delta > 0) return 'text-destructive';
    if (delta < 0) return 'text-emerald-600 dark:text-emerald-400';
    return 'text-muted-foreground';
  }

  $effect(() => {
    headerExtras.set({ showAddButton: true });
  });

  $effect(() => {
    if ($openAddExpense) {
      openCreate();
      openAddExpense.set(false);
    }
  });

  beforeNavigate(({ from, to, shallow, type }) => {
    if (shallow && type === 'goto') return;

    if (from?.url.pathname === pagePath && to?.url.pathname !== pagePath) {
      headerExtras.set({ showAddButton: false });
    }
  });
</script>

{#snippet viewLink(href: string)}
  <Button variant="ghost" size="sm" {href}>
    {$LL.home.view()}
    <ArrowRight data-icon="inline-end" />
  </Button>
{/snippet}

<div class="@container/home">
  <div class="sticky top-0 z-20 rounded-md border-b bg-background/50 backdrop-blur-xl">
    <div class="mx-auto flex max-w-7xl flex-wrap items-center gap-2 p-3 @3xl/home:p-4">
      {#if loadingHome}
        <div class="flex w-full flex-wrap gap-2 *:flex-1">
          <Skeleton class="h-8 min-w-0" variant="glass" />
          <Skeleton class="h-8 min-w-0" variant="glass" />
          <Skeleton class="h-8 min-w-0" variant="glass" />
        </div>
      {:else if categoryTotalsHome.length > 0 || periodSpending}
        <div class="flex w-full flex-wrap gap-2 *:flex-1">
          <Button variant="outline" size="sm" href="/transactions">
            <List />
            {$LL.home.allTransactions()}
          </Button>
          <Button variant="outline" size="sm" href={analyticsMonthHref}>
            <ChartColumn />
            {#if monthComparisonHome}
              {$LL.home.analytics()} • {formatMonth(monthComparisonHome.month, $locale)}
            {:else}
              {$LL.home.analytics()}
            {/if}
          </Button>
          {#if topCategory}
            <Button
              variant="outline"
              size="sm"
              href="/transactions?categoryId={topCategory.categoryId}&{categoryMonthQuery}"
            >
              <CategoryIcon icon={topCategory.icon} color={topCategory.color} size="sm" />
              {$LL.home.topCategory({ name: topCategory.name })}
            </Button>
          {/if}
        </div>
      {/if}
    </div>
  </div>

  <div class="mx-auto flex max-w-7xl flex-col gap-4 p-3 @3xl/home:p-4">
    {#if loadingHome}
      <Card.Root variant="solid" class="[&&]:gap-0">
        <Card.Header class="[&&]:pb-3">
          <Skeleton class="h-4 w-32" variant="glass" />
          <Skeleton class="mt-1 h-10 w-40" variant="glass" />
          <Card.Action>
            <Skeleton class="h-8 w-24" variant="glass" />
          </Card.Action>
        </Card.Header>
        <Card.Content class="space-y-4">
          <div class="flex flex-wrap gap-x-4 gap-y-1">
            <Skeleton class="h-5 w-44" variant="glass" />
            <Skeleton class="h-5 w-40" variant="glass" />
            <Skeleton class="h-5 w-20" variant="glass" />
            <Skeleton class="h-5 w-36" variant="glass" />
            <Skeleton class="h-5 w-28" variant="glass" />
          </div>
          <div class="space-y-1.5">
            <Skeleton class="h-4 w-24" variant="glass" />
            <Skeleton class="h-1.5 w-full" variant="glass" />
          </div>
        </Card.Content>
      </Card.Root>

      <div class="flex flex-col gap-3 @xl/home:flex-row">
        {#each [0, 1] as i (i)}
          <Card.Root variant="solid" class="min-w-0 flex-1 [&&]:gap-0 [&&]:py-3">
            <Card.Header class="[&&]:px-3 [&&]:pb-0">
              <Skeleton class="h-4 w-16" variant="glass" />
              <Card.Action>
                <Skeleton class="h-8 w-24" variant="glass" />
              </Card.Action>
            </Card.Header>
            <Card.Content class="[&&]:px-3">
              <Skeleton class="h-7 w-24" variant="glass" />
              <Skeleton class="mt-1 h-4 w-40" variant="glass" />
            </Card.Content>
          </Card.Root>
        {/each}
      </div>

      <Card.Root variant="solid" class="[&&]:gap-0">
        <Card.Header>
          <Skeleton class="h-5 w-28" variant="glass" />
        </Card.Header>
        <Card.Content class="[&&]:p-0">
          <ul>
            {#each [0, 1, 2, 3, 4, 5, 6] as i (i)}
              <li class="border-t border-border/60 first:border-0">
                <div class="flex items-center gap-3 px-4 py-3">
                  <Skeleton class="size-8 rounded-md" variant="glass" />
                  <div class="min-w-0 flex-1">
                    <div class="flex items-baseline justify-between gap-3">
                      <Skeleton class="h-5 w-24" variant="glass" />
                      <Skeleton class="h-5 w-16" variant="glass" />
                    </div>
                    <div class="mt-1 flex items-center gap-2">
                      <Skeleton class="h-1 min-w-0 flex-1" variant="glass" />
                      <Skeleton class="h-5 w-8" variant="glass" />
                    </div>
                  </div>
                </div>
              </li>
            {/each}
          </ul>
        </Card.Content>
      </Card.Root>
    {:else}
      <Card.Root variant="solid" class="[&&]:gap-0">
        <Card.Header class="[&&]:pb-3">
          <p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {#if monthComparisonHome}
              {formatMonth(monthComparisonHome.month, $locale)}
            {:else}
              {$LL.lab.month()}
            {/if}
          </p>
          <p class="mt-1 text-4xl font-semibold tracking-tight tabular-nums">
            <CountUp to={monthTotal} format={formatAmount} />
          </p>
          <Card.Action>
            {@render viewLink(`/transactions?${txPeriodQuery.month}`)}
          </Card.Action>
        </Card.Header>
        <Card.Content class="space-y-4">
          <div class="flex flex-wrap gap-x-4 gap-y-1 text-sm max-sm:flex-col">
            {#if yearOverYearHome && (yearOverYearHome.previousYearTotal > 0 || monthTotal > 0)}
              <p>
                <span class="font-medium {deltaClass(yearOverYearHome.delta)}">
                  {formatDeltaKopecks(yearOverYearHome.delta)}
                  <span class="font-normal">
                    ({formatDeltaPercent(yearOverYearHome.deltaPercent)})
                  </span>
                </span>
                <span class="ms-1 text-muted-foreground">{$LL.lab.vsYear()}</span>
              </p>
            {/if}
            {#if monthComparisonHome && monthComparisonHome.previousTotal > 0}
              <p>
                <span class="font-medium {deltaClass(monthComparisonHome.delta)}">
                  {formatDeltaKopecks(monthComparisonHome.delta)}
                  <span class="font-normal">
                    ({formatDeltaPercent(monthComparisonHome.deltaPercent)})
                  </span>
                </span>
                <span class="ms-1 text-muted-foreground">{$LL.lab.vsMonth()}</span>
              </p>
            {/if}
            {#if monthTxCount > 0}
              <p class="text-muted-foreground">
                <span class="font-medium text-foreground tabular-nums">
                  {formatCount(monthTxCount)}
                </span>
                <span class="ms-1">{$LL.lab.payments({ count: monthTxCount })}</span>
              </p>
              <p class="text-muted-foreground">
                {$LL.lab.avgCheck().toLowerCase()}
                <span class="ms-1 font-medium text-foreground tabular-nums">
                  {formatAmount(avgCheck)}
                </span>
              </p>
            {/if}
            {#if periodSpending && periodSpending.week > 0}
              <p class="text-muted-foreground">
                {$LL.lab.projected()}
                <span class="ms-1 font-medium text-foreground tabular-nums">
                  {formatAmount(projectedMonthEnd)}
                </span>
              </p>
            {/if}
          </div>

          <div class="space-y-1.5">
            <div class="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {$LL.lab.dayOfMonth({
                  current: monthProgress.current,
                  total: monthProgress.total
                })}
              </span>
            </div>
            <Progress value={monthProgress.pct} class="h-1.5" />
          </div>
        </Card.Content>
      </Card.Root>

      {#if periodSpending}
        <div class="flex flex-col gap-3 @xl/home:flex-row">
          <Card.Root variant="solid" class="min-w-0 flex-1 [&&]:gap-0 [&&]:py-3">
            <Card.Header class="[&&]:px-3 [&&]:pb-0">
              <Card.Description class="text-xs tracking-wide uppercase">
                {$LL.lab.today()}
              </Card.Description>
              <Card.Action>
                {@render viewLink(`/transactions?${txPeriodQuery.today}`)}
              </Card.Action>
            </Card.Header>
            <Card.Content class="[&&]:px-3">
              <p class="text-lg font-semibold tabular-nums">
                {formatAmount(periodSpending.today)}
              </p>
              <p class="mt-1 text-xs text-muted-foreground">
                {#if periodSpending.weekDailyAverage > 0 && periodSpending.today < periodSpending.weekDailyAverage}
                  {$LL.lab.todayBelowAvg()}
                {:else if periodSpending.weekDailyAverage > 0}
                  {$LL.lab.todayAboveAvg()}
                {:else}
                  {$LL.home.todayDescription()}
                {/if}
              </p>
            </Card.Content>
          </Card.Root>
          <Card.Root variant="solid" class="min-w-0 flex-1 [&&]:gap-0 [&&]:py-3">
            <Card.Header class="[&&]:px-3 [&&]:pb-0">
              <Card.Description class="text-xs tracking-wide uppercase">
                {$LL.lab.week()}
              </Card.Description>
              <Card.Action>
                {@render viewLink(`/transactions?${txPeriodQuery.week}`)}
              </Card.Action>
            </Card.Header>
            <Card.Content class="[&&]:px-3">
              <p class="text-lg font-semibold tabular-nums">
                {formatAmount(periodSpending.week)}
              </p>
              <p class="mt-1 text-xs text-muted-foreground">
                {formatAmount(periodSpending.weekDailyAverage)}
                {$LL.lab.dailyAvg().toLowerCase()}
                • {$LL.lab.dayOfMonth({ current: periodSpending.daysElapsedInWeek, total: 7 })}
              </p>
            </Card.Content>
          </Card.Root>
        </div>
      {/if}

      <Card.Root variant="solid" class="[&&]:gap-0">
        <Card.Header>
          <Card.Title class="text-base">{$LL.lab.categories()}</Card.Title>
        </Card.Header>
        <Card.Content class="[&&]:p-0">
          {#if categoryTotalsHome.length === 0}
            <p class="px-4 py-6 text-sm text-muted-foreground">
              {$LL.home.noSpendingThisMonth()}
            </p>
          {:else}
            <ul>
              {#each categoryTotalsHome as cat (cat.categoryId)}
                {@const pct = monthTotal > 0 ? Math.round((cat.total / monthTotal) * 100) : 0}
                <li class="border-t border-border/60 first:border-0">
                  <a
                    href="/transactions?categoryId={cat.categoryId}&{categoryMonthQuery}"
                    class="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/30"
                  >
                    <CategoryIcon icon={cat.icon} color={cat.color} size="md" />
                    <div class="min-w-0 flex-1">
                      <div class="flex items-baseline justify-between gap-3">
                        <p class="truncate text-sm font-medium">{cat.name}</p>
                        <p class="shrink-0 text-sm font-semibold tabular-nums">
                          {formatAmount(cat.total)}
                        </p>
                      </div>
                      <div class="mt-1 flex items-center gap-2">
                        <Progress value={pct} color={cat.color} class="min-w-0 flex-1" />
                        <span class="w-8 text-right text-sm text-muted-foreground tabular-nums">
                          {pct}%
                        </span>
                      </div>
                    </div>
                  </a>
                </li>
              {/each}
            </ul>
          {/if}
        </Card.Content>
      </Card.Root>
    {/if}
  </div>
</div>

<TransactionForm bind:open={formOpen} {editingTransaction} {categories} {saveTransaction} />
