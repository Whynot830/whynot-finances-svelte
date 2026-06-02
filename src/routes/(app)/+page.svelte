<script lang="ts">
  import { beforeNavigate } from '$app/navigation';
  import type { Transaction } from '$lib/types';
  import {
    createDeleteTransactionHandler,
    createSaveTransactionHandler
  } from '$lib/actions/transactions';
  import { transactionsApi, categoriesApi, analyticsApi } from '$lib/api';
  import { Button } from '$lib/components/ui/button';
  import { Badge } from '$lib/components/ui/badge';
  import * as Empty from '$lib/components/ui/empty';
  import * as Card from '$lib/components/ui/card';
  import {
    formatAmount,
    formatDateShort,
    formatMonth,
    formatDeltaKopecks,
    formatDeltaPercent
  } from '$lib/utils/format';
  import CategoryIcon from '$lib/components/category-icon.svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import Wallet from '@lucide/svelte/icons/wallet';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import ArrowRight from '@lucide/svelte/icons/arrow-right';
  import Sun from '@lucide/svelte/icons/sun';
  import CalendarDays from '@lucide/svelte/icons/calendar-days';
  import ChartColumn from '@lucide/svelte/icons/chart-column';
  import List from '@lucide/svelte/icons/list';
  import TransactionForm from '$lib/components/transaction-form.svelte';
  import TransactionDeleteDialog from '$lib/components/transaction-delete-dialog.svelte';
  import { Skeleton } from '$lib/components/ui/skeleton';
  import { Spinner } from '$lib/components/ui/spinner';
  import { headerExtras, openAddExpense } from '$lib/stores/header-store';
  import { readableColor } from '$lib/utils';
  import LL, { locale } from '$lib/i18n/i18n-svelte';

  const categoriesQuery = categoriesApi.queries.useCategoriesList();
  const transactionsQuery = transactionsApi.queries.useTransactionsList({ limit: 20 });
  const analyticsQuery = analyticsApi.queries.useAnalytics(() => undefined);
  const createTransactionMutation = transactionsApi.mutations.useCreateTransaction();
  const updateTransactionMutation = transactionsApi.mutations.useUpdateTransaction();
  const deleteTransactionMutation = transactionsApi.mutations.useDeleteTransaction();

  const categories = $derived(categoriesQuery.data ?? []);
  const transactions = $derived(transactionsQuery.data ?? []);
  const loadingTx = $derived(transactionsQuery.isPending);
  const loadingAnalytics = $derived(analyticsQuery.isPending);
  const loadingHome = $derived(loadingAnalytics || loadingTx);
  const categoryTotalsHome = $derived(analyticsQuery.data?.categoryTotals ?? []);
  const monthlyTotalsHome = $derived(analyticsQuery.data?.monthlyTotals ?? []);
  const monthComparisonHome = $derived(analyticsQuery.data?.monthComparison ?? null);
  const monthTotal = $derived(monthComparisonHome?.currentTotal ?? 0);

  const yearOverYearHome = $derived.by(() => {
    const cmp = monthComparisonHome;
    if (!cmp) return null;

    const [year, month] = cmp.month.split('-').map(Number);
    const lastYearYm = `${year - 1}-${String(month).padStart(2, '0')}`;
    const previousYearTotal = monthlyTotalsHome.find((t) => t.month === lastYearYm)?.total ?? 0;
    const delta = cmp.currentTotal - previousYearTotal;
    const deltaPercent = previousYearTotal === 0 ? null : (delta / previousYearTotal) * 100;

    return {
      lastYearYm,
      previousYearTotal,
      delta,
      deltaPercent
    };
  });
  const topCategory = $derived(categoryTotalsHome[0] ?? null);
  const periodSpending = $derived(analyticsQuery.data?.periodSpending ?? null);

  const projectedMonthEnd = $derived(monthTotal + (periodSpending?.monthProjectionRemaining ?? 0));

  const analyticsMonthHref = $derived(
    monthComparisonHome?.month ? `/analytics?month=${monthComparisonHome.month}` : '/analytics'
  );

  const transactionsWeekHref = $derived(
    periodSpending
      ? `/transactions?from=${periodSpending.weekStart}&to=${periodSpending.weekEnd}`
      : '/transactions'
  );

  const transactionsTodayHref = $derived(
    periodSpending
      ? `/transactions?from=${periodSpending.todayDate}&to=${periodSpending.todayDate}`
      : '/transactions'
  );

  let formOpen = $state(false);
  let deleteDialogOpen = $state(false);
  let editingTransaction = $state<Transaction | null>(null);
  let deletingTransaction = $state<Transaction | null>(null);

  const saveTransaction = createSaveTransactionHandler(
    createTransactionMutation,
    updateTransactionMutation,
    () => editingTransaction
  );

  function openCreate() {
    editingTransaction = null;
    formOpen = true;
  }

  function openEdit(tx: Transaction) {
    editingTransaction = tx;
    formOpen = true;
  }

  function openDelete(tx: Transaction) {
    deletingTransaction = tx;
    deleteDialogOpen = true;
  }

  const deleteTransaction = createDeleteTransactionHandler(deleteTransactionMutation, {
    onSuccess: () => {
      deleteDialogOpen = false;
      deletingTransaction = null;
    }
  });

  $effect(() => {
    headerExtras.set({ showAddButton: true });
  });

  $effect(() => {
    if ($openAddExpense) {
      openCreate();
      openAddExpense.set(false);
    }
  });

  beforeNavigate(({ from, to }) => {
    if (from?.url.pathname === '/' && to?.url.pathname !== '/') {
      headerExtras.set({ showAddButton: false });
    }
  });
</script>

<div class="container mx-auto max-w-4xl space-y-6 p-4 md:p-8">
  {#if loadingHome}
    <div
      class="flex items-center gap-2 rounded-lg border border-dashed bg-muted/30 px-4 py-3 text-sm text-muted-foreground"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <Spinner class="size-5 shrink-0" />
      <span>{$LL.home.loadingDashboard()}</span>
    </div>
  {/if}

  <section class="space-y-2">
    <h2 class="font-semibold">{$LL.home.quickAccess()}</h2>
    {#if loadingHome}
      <div class="flex flex-wrap gap-2">
        <Skeleton class="h-9 w-40 rounded-md" />
        <Skeleton class="h-9 w-36 rounded-md" />
        <Skeleton class="h-9 w-28 rounded-md" />
      </div>
    {:else if categoryTotalsHome.length > 0 || periodSpending}
      <div class="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" href={analyticsMonthHref}>
          <ChartColumn />
          {#if monthComparisonHome}
            {$LL.home.analytics()} · {formatMonth(monthComparisonHome.month, $locale)}
          {:else}
            {$LL.home.analytics()}
          {/if}
        </Button>
        <Button variant="outline" size="sm" href="/transactions">
          <List />
          {$LL.home.allTransactions()}
        </Button>
        <Button variant="outline" size="sm" href={transactionsWeekHref}>
          <CalendarDays />
          {$LL.home.thisWeek()}
        </Button>
        {#if topCategory}
          <Button
            variant="outline"
            size="sm"
            href="/transactions?categoryId={topCategory.categoryId}"
          >
            <CategoryIcon icon={topCategory.icon} color={topCategory.color} size="sm" />
            {$LL.home.topCategory({ name: topCategory.name })}
          </Button>
        {/if}
      </div>
    {/if}
  </section>

  <section class="space-y-3">
    <h2 class="font-semibold">{$LL.home.currentPace()}</h2>
    {#if loadingHome}
      <div class="grid gap-3 sm:grid-cols-2">
        <Skeleton class="h-28 w-full rounded-xl" />
        <Skeleton class="h-28 w-full rounded-xl" />
      </div>
    {:else if periodSpending}
      <div class="grid gap-3 sm:grid-cols-2">
        <Card.Root class="gap-0">
          <Card.Header class="pb-2">
            <div class="flex items-center justify-between gap-2">
              <Card.Title class="flex items-center gap-2 text-base">
                <Sun class="size-4 text-muted-foreground" />
                {$LL.home.today()}
              </Card.Title>
              <Button variant="ghost" size="sm" class="h-8 px-2" href={transactionsTodayHref}>
                {$LL.home.view()}
                <ArrowRight class="size-3.5" />
              </Button>
            </div>
            <Card.Description>{$LL.home.todayDescription()}</Card.Description>
          </Card.Header>
          <Card.Content>
            <p class="text-2xl font-bold tabular-nums">{formatAmount(periodSpending.today)}</p>
          </Card.Content>
        </Card.Root>

        <Card.Root class="gap-0">
          <Card.Header class="pb-2">
            <div class="flex items-center justify-between gap-2">
              <Card.Title class="flex items-center gap-2 text-base">
                <CalendarDays class="size-4 text-muted-foreground" />
                {$LL.home.thisWeek()}
              </Card.Title>
              <Button variant="ghost" size="sm" class="h-8 px-2" href={transactionsWeekHref}>
                {$LL.home.view()}
                <ArrowRight class="size-3.5" />
              </Button>
            </div>
            <Card.Description>
              {$LL.home.thisWeekRange({
                start: formatDateShort(periodSpending.weekStart, $locale),
                end: formatDateShort(periodSpending.weekEnd, $locale)
              })}
            </Card.Description>
          </Card.Header>
          <Card.Content class="space-y-1">
            <p class="text-2xl font-bold tabular-nums">{formatAmount(periodSpending.week)}</p>
            <p class="text-sm text-muted-foreground">
              {$LL.home.weekDailyAverage({ amount: formatAmount(periodSpending.weekDailyAverage) })}
              {#if periodSpending.week > 0}
                {$LL.home.weekDayOf({
                  current: periodSpending.daysElapsedInWeek,
                  total: 7
                })}
              {/if}
            </p>
            {#if periodSpending.week > 0 && monthComparisonHome}
              <p class="text-sm text-muted-foreground">
                {$LL.home.projectedMonthEnd({
                  amount: formatAmount(projectedMonthEnd),
                  month: formatMonth(monthComparisonHome.month, $locale, 'genitive')
                })}
              </p>
            {/if}
          </Card.Content>
        </Card.Root>
      </div>
    {/if}
  </section>

  <section class="space-y-3">
    <h2 class="font-semibold">{$LL.home.thisMonth()}</h2>
    {#if loadingHome}
      <Skeleton class="h-64 w-full rounded-xl" />
    {:else if categoryTotalsHome.length === 0 && monthTotal === 0}
      <p class="text-sm text-muted-foreground">{$LL.home.noSpendingThisMonth()}</p>
    {:else}
      <Card.Root class="gap-0">
        <Card.Header class="pb-2">
          <div class="flex items-center justify-between gap-2">
            <Card.Title class="flex items-center gap-2 text-base">
              <ChartColumn class="size-4 text-muted-foreground" />
              {#if monthComparisonHome}
                {formatMonth(monthComparisonHome.month, $locale)}
              {:else}
                {$LL.home.thisMonth()}
              {/if}
            </Card.Title>
            <Button variant="ghost" size="sm" class="h-8 px-2" href={analyticsMonthHref}>
              {$LL.home.view()}
              <ArrowRight class="size-3.5" />
            </Button>
          </div>
          <Card.Description>{$LL.home.monthYoYDescription()}</Card.Description>
        </Card.Header>
        <Card.Content class="space-y-2 pb-4">
          <p class="text-2xl font-bold tabular-nums">{formatAmount(monthTotal)}</p>
          {#if yearOverYearHome}
            {#if yearOverYearHome.previousYearTotal === 0 && monthTotal > 0}
              <p class="text-sm text-muted-foreground">
                {$LL.home.noSpendingLastYear({
                  month: formatMonth(yearOverYearHome.lastYearYm, $locale, 'prepositional')
                })}
              </p>
            {:else if yearOverYearHome.previousYearTotal > 0 || monthTotal > 0}
              <p class="text-sm">
                <span class="text-muted-foreground">
                  {$LL.home.vsSameMonthLastYear({
                    month: formatMonth(yearOverYearHome.lastYearYm, $locale, 'dative')
                  })}
                </span>
                <span class="ms-1 font-medium">{formatDeltaKopecks(yearOverYearHome.delta)}</span>
                <span class="ms-1 text-muted-foreground">
                  ({formatDeltaPercent(yearOverYearHome.deltaPercent)})
                </span>
              </p>
            {/if}
          {/if}
          {#if monthComparisonHome && (monthComparisonHome.previousTotal > 0 || monthComparisonHome.currentTotal > 0)}
            {#if monthComparisonHome.previousTotal === 0 && monthComparisonHome.currentTotal > 0}
              <p class="text-sm text-muted-foreground">
                {$LL.analytics.noSpendingPrevMonth({
                  month: formatMonth(monthComparisonHome.previousMonth, $locale, 'prepositional')
                })}
              </p>
            {:else if monthComparisonHome.previousTotal > 0}
              <p class="text-sm text-muted-foreground">
                <span>
                  {$LL.home.vsPreviousMonthShort({
                    month: formatMonth(monthComparisonHome.previousMonth, $locale, 'instrumental')
                  })}
                </span>
                <span class="ms-1 font-medium text-foreground">
                  {formatDeltaKopecks(monthComparisonHome.delta)}
                </span>
                <span class="ms-1">
                  ({formatDeltaPercent(monthComparisonHome.deltaPercent)})
                </span>
              </p>
            {/if}
          {/if}
        </Card.Content>
      </Card.Root>

      {#if categoryTotalsHome.length > 0}
        <Card.Root class="gap-0">
          <Card.Header class="pb-2">
            <Card.Title class="text-base">{$LL.home.allCategories()}</Card.Title>
            <Card.Description>
              {#if monthComparisonHome}
                {$LL.home.monthShareDescription({
                  month: formatMonth(monthComparisonHome.month, $locale)
                })}
              {:else}
                {$LL.home.spendingByCategory()}
              {/if}
            </Card.Description>
          </Card.Header>
          <Card.Content class="overflow-x-auto p-0">
            <table class="w-full text-sm">
              <thead>
                <tr class="border-b text-sm font-medium text-muted-foreground">
                  <th class="px-4 py-2 ps-6 pe-2 text-left font-medium">{$LL.home.category()}</th>
                  <th class="w-16 px-2 py-2 text-right font-medium">{$LL.home.share()}</th>
                  <th class="w-28 py-2 ps-2 pe-6 text-right font-medium">{$LL.home.amount()}</th>
                </tr>
              </thead>
              <tbody>
                {#each categoryTotalsHome as cat (cat.categoryId)}
                  {@const pct = monthTotal > 0 ? Math.round((cat.total / monthTotal) * 100) : 0}
                  <tr class="border-b border-border/60 last:border-0">
                    <td class="py-3 ps-6 pe-2">
                      <div class="flex min-w-0 items-center gap-3">
                        <CategoryIcon icon={cat.icon} color={cat.color} size="sm" />
                        <div class="min-w-0 flex-1">
                          <p class="truncate font-medium">{cat.name}</p>
                          <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                            <div
                              class="h-full max-w-full rounded-full transition-all"
                              style="width: {pct}%; background-color: {cat.color}"
                            ></div>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td
                      class="px-2 py-3 text-right whitespace-nowrap text-muted-foreground tabular-nums"
                    >
                      {pct}%
                    </td>
                    <td
                      class="px-2 py-3 pe-6 text-right font-semibold whitespace-nowrap tabular-nums"
                    >
                      {formatAmount(cat.total)}
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </Card.Content>
        </Card.Root>
      {/if}
    {/if}
  </section>

  <section class="space-y-3">
    <div class="flex shrink-0 items-center justify-between">
      <h2 class="font-semibold">{$LL.home.recentTransactions()}</h2>
      {#if !loadingHome}
        <Button variant="ghost" size="sm" href="/transactions">
          {$LL.home.viewAll()}
          <ArrowRight />
        </Button>
      {/if}
    </div>

    {#if loadingHome}
      <div class="flex flex-col gap-2">
        {#each Array(5) as _, i (i)}
          <Skeleton class="h-20 w-full rounded-xl" />
        {/each}
      </div>
    {:else if transactions.length === 0}
      <Empty.Root class="border-2 border-dashed">
        <Empty.Media variant="icon">
          <Wallet />
        </Empty.Media>
        <Empty.Header>
          <Empty.Title>{$LL.home.noTransactionsTitle()}</Empty.Title>
          <Empty.Description>{$LL.home.noTransactionsDescription()}</Empty.Description>
        </Empty.Header>
        <Empty.Content>
          <Button onclick={openCreate}>
            <Plus />
            {$LL.home.addExpense()}
          </Button>
        </Empty.Content>
      </Empty.Root>
    {:else}
      <div class="flex flex-col gap-2">
        {#each transactions as tx (tx.id)}
          {@const cat = tx.category}
          <div
            class="flex items-center gap-3 rounded-xl border bg-card px-4 py-3 transition-colors hover:border-primary/30"
          >
            <CategoryIcon icon={cat?.icon} color={cat?.color ?? '#6b7280'} />

            <div class="min-w-0 flex-1">
              {#if tx.description}
                <p class="mt-0.5 truncate text-sm font-medium">{tx.description}</p>
              {/if}
              {#if cat}
                <Badge
                  variant="outline"
                  style="background-color: {cat.color}; border-color: {cat.color}60; color: {readableColor(
                    cat.color
                  )}"
                >
                  {cat.name}
                </Badge>
              {/if}
            </div>

            <div class="shrink-0 text-right">
              <p class="font-semibold text-destructive">−{formatAmount(tx.amount)}</p>
              <p class="text-sm text-muted-foreground">{formatDateShort(tx.createdAt, $locale)}</p>
            </div>

            <div class="flex shrink-0 gap-1">
              <Button variant="secondary" size="icon" onclick={() => openEdit(tx)}>
                <Pencil />
              </Button>
              <Button variant="destructive" size="icon" onclick={() => openDelete(tx)}>
                <Trash2 />
              </Button>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </section>
</div>

<TransactionForm bind:open={formOpen} {editingTransaction} {categories} {saveTransaction} />

<TransactionDeleteDialog
  bind:open={deleteDialogOpen}
  transaction={deletingTransaction}
  onConfirm={() => {
    if (deletingTransaction) deleteTransaction(deletingTransaction);
  }}
  onCancel={() => (deletingTransaction = null)}
/>
