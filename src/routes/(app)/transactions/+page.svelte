<script lang="ts">
  import { untrack } from 'svelte';
  import { beforeNavigate, goto } from '$app/navigation';
  import { page } from '$app/state';
  import { localDayRangeIso } from '#lib/transactions-href.ts';
  import { transactionsApi, categoriesApi, type CreateTransactionInput } from '#lib/api/index.ts';
  import {
    createDeleteTransactionHandler,
    createSaveTransactionHandler
  } from '#lib/actions/transactions.ts';
  import * as Card from '#lib/components/ui/card/index.ts';
  import { Button } from '#lib/components/ui/button/index.ts';
  import { Badge } from '#lib/components/ui/badge/index.ts';
  import { Input } from '#lib/components/ui/input/index.ts';
  import { IconDisplay } from '#lib/components/ui/icon-picker/index.ts';
  import { createSvelteTable, DataTable, FlexRender } from '#lib/components/ui/data-table/index.ts';
  import {
    createColumnHelper,
    getCoreRowModel,
    getSortedRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    type SortingState,
    type ColumnFiltersState,
    type FilterFn
  } from '@tanstack/table-core';
  import Check from '@lucide/svelte/icons/check';
  import ChevronsUpDown from '@lucide/svelte/icons/chevrons-up-down';
  import CalendarRange from '@lucide/svelte/icons/calendar-range';
  import CalendarDays from '@lucide/svelte/icons/calendar-days';
  import X from '@lucide/svelte/icons/x';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import * as Popover from '#lib/components/ui/popover/index.ts';
  import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.ts';
  import * as Combobox from '#lib/components/ui/combobox/index.ts';
  import * as Command from '#lib/components/ui/command/index.ts';
  import { Calendar } from '#lib/components/ui/calendar/index.ts';
  import {
    CalendarDate,
    endOfMonth,
    endOfWeek,
    getLocalTimeZone,
    startOfMonth,
    startOfWeek,
    today,
    type CalendarDate as CalendarDateType
  } from '@internationalized/date';
  import Fuse from 'fuse.js';
  import { cn } from '#lib/utils.ts';
  import { formatAmount, formatDate, formatDateLong } from '#lib/utils/format.ts';
  import { toIntlLocaleTag } from '#lib/i18n/locale-tag.ts';
  import LL, { locale } from '#lib/i18n/index.ts';
  import CategoryIcon from '#lib/components/category-icon.svelte';
  import type { Category, Transaction } from '#lib/types.ts';
  import TransactionForm from '#lib/components/transaction-form.svelte';
  import TransactionDeleteDialog from '#lib/components/transaction-delete-dialog.svelte';
  import { Skeleton } from '#lib/components/ui/skeleton/index.ts';
  import { openAddExpense } from '#lib/stores/header-store.ts';

  const transactionsQuery = transactionsApi.queries.useTransactionsList(() => {
    const params = page.url.searchParams;
    const categoryRaw = params.get('categoryId');
    const categoryId = categoryRaw ? Number(categoryRaw) : undefined;
    const range = localDayRangeIso(params.get('from'), params.get('to'));
    return {
      limit: 500,
      categoryId: categoryId != null && !Number.isNaN(categoryId) ? categoryId : undefined,
      ...range
    };
  });
  const categoriesQuery = categoriesApi.queries.useCategoriesList();
  const createTransactionMutation = transactionsApi.mutations.useCreateTransaction();
  const updateTransactionMutation = transactionsApi.mutations.useUpdateTransaction();
  const deleteTransactionMutation = transactionsApi.mutations.useDeleteTransaction();

  const transactions = $derived(transactionsQuery.data ?? []);
  const categories = $derived(categoriesQuery.data ?? []);
  const loading = $derived(transactionsQuery.isPending || categoriesQuery.isPending);

  const saveTransaction = createSaveTransactionHandler(
    createTransactionMutation,
    updateTransactionMutation,
    () => editingTransaction
  );

  let formOpen = $state(false);
  let editingTransaction = $state<Transaction | null>(null);
  let deleteDialogOpen = $state(false);
  let deletingTransaction = $state<Transaction | null>(null);

  let sorting = $state<SortingState>([{ id: 'createdAt', desc: true }]);
  let columnFilters = $state<ColumnFiltersState>([]);
  let globalFilter = $state('');
  let pagination = $state({ pageIndex: 0, pageSize: 15 });
  let dateFrom = $state<CalendarDateType | undefined>(undefined);
  let dateTo = $state<CalendarDateType | undefined>(undefined);
  let categoryFilterId = $state<number | null>(null);
  let selectedCategory = $state<Category | null>(null);
  let categoryComboOpen = $state(false);
  const filteredBySearch = $derived.by(() => {
    const q = globalFilter.trim();
    if (!q) return transactions;
    const fuse = new Fuse(transactions, {
      keys: [
        { name: 'description', weight: 1 },
        { name: 'amount', getFn: (tx: Transaction) => String(tx.amount / 100), weight: 0.5 },
        { name: 'category.name', weight: 0.8 }
      ],
      threshold: 0.4,
      ignoreLocation: true
    });
    return fuse.search(q).map((r) => r.item);
  });

  const categoryFilterFn: FilterFn<Transaction> = (row, _columnId, filterValue: number | null) => {
    if (filterValue == null) return true;
    return row.original.category?.id === filterValue;
  };

  const dateRangeFilterFn: FilterFn<Transaction> = (
    row,
    _columnId,
    filterValue: [CalendarDateType | undefined, CalendarDateType | undefined]
  ) => {
    const [from, to] = filterValue;
    const date = new Date(row.original.createdAt);
    if (from) {
      const fromDate = from.toDate(getLocalTimeZone());
      fromDate.setHours(0, 0, 0, 0);
      if (date < fromDate) return false;
    }
    if (to) {
      const toDate = to.toDate(getLocalTimeZone());
      toDate.setHours(23, 59, 59, 999);
      if (date > toDate) return false;
    }
    return true;
  };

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

  const colHelper = createColumnHelper<Transaction>();
  const columns = $derived.by(() => {
    const loc = $locale;
    return [
      colHelper.accessor('createdAt', {
        header: $LL.transactions.colDate(),
        cell: (info) => formatDate(info.getValue(), loc),
        sortingFn: 'datetime',
        filterFn: dateRangeFilterFn
      }),
      colHelper.accessor((row) => row.category?.name ?? '—', {
        id: 'category',
        header: $LL.transactions.colCategory(),
        filterFn: categoryFilterFn
      }),
      colHelper.accessor('amount', {
        header: $LL.transactions.colAmount(),
        cell: (info) => formatAmount(info.getValue())
      }),
      colHelper.accessor('description', {
        header: $LL.transactions.colDescription(),
        cell: (info) => info.getValue() ?? '—'
      }),
      colHelper.display({ id: 'actions', header: '', enableSorting: false, cell: () => null })
    ];
  });

  const table = createSvelteTable({
    get data() {
      return filteredBySearch;
    },
    get columns() {
      return columns;
    },
    state: {
      get sorting() {
        return sorting;
      },
      get columnFilters() {
        return columnFilters;
      },
      get pagination() {
        return pagination;
      }
    },
    onSortingChange: (updater) => {
      sorting = typeof updater === 'function' ? updater(sorting) : updater;
    },
    onColumnFiltersChange: (updater) => {
      columnFilters = typeof updater === 'function' ? updater(columnFilters) : updater;
      pagination = { ...pagination, pageIndex: 0 };
    },
    onGlobalFilterChange: (updater) => {
      globalFilter = typeof updater === 'function' ? updater(globalFilter) : updater;
      pagination = { ...pagination, pageIndex: 0 };
    },
    onPaginationChange: (updater) => {
      pagination = typeof updater === 'function' ? updater(pagination) : updater;
    },
    getRowId: (row) => String(row.id),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel()
  });

  function parseYmd(value: string | null) {
    if (!value) return undefined;
    const parts = value.split('-').map(Number);
    if (parts.length !== 3 || parts.some((part) => Number.isNaN(part))) return undefined;
    return new CalendarDate(parts[0], parts[1], parts[2]);
  }

  function sameDay(a: CalendarDateType | undefined, b: CalendarDateType | undefined) {
    if (!a || !b) return a == b;
    return a.year === b.year && a.month === b.month && a.day === b.day;
  }

  $effect(() => {
    const params = page.url.searchParams;
    const from = parseYmd(params.get('from'));
    const to = parseYmd(params.get('to'));
    if (!sameDay(dateFrom, from)) dateFrom = from;
    if (!sameDay(dateTo, to)) dateTo = to;

    if (!params.has('categoryId')) {
      if (selectedCategory) selectedCategory = null;
      return;
    }
    if (categories.length === 0) return;
    const id = Number(params.get('categoryId'));
    const next = categories.find((category) => category.id === id) ?? null;
    if (selectedCategory?.id !== next?.id) selectedCategory = next;
  });

  function publishFilters(
    next: {
      category?: Category | null;
      from?: CalendarDateType;
      to?: CalendarDateType;
    } = {}
  ) {
    const category = 'category' in next ? next.category : selectedCategory;
    const from = 'from' in next ? next.from : dateFrom;
    const to = 'to' in next ? next.to : dateTo;
    const params = new URLSearchParams();
    if (category) params.set('categoryId', String(category.id));
    if (from) params.set('from', toYmd(from));
    if (to) params.set('to', toYmd(to));
    const current = new URLSearchParams();
    const currentCategory = page.url.searchParams.get('categoryId');
    const currentFrom = page.url.searchParams.get('from');
    const currentTo = page.url.searchParams.get('to');
    if (currentCategory) current.set('categoryId', currentCategory);
    if (currentFrom) current.set('from', currentFrom);
    if (currentTo) current.set('to', currentTo);
    const search = params.toString();
    if (search === current.toString()) return;
    const url = search ? `/transactions?${search}` : '/transactions';
    void goto(url, { replace: true, shallow: true, reset: false });
  }

  $effect(() => {
    const from = dateFrom;
    const to = dateTo;
    untrack(() => {
      const hasFilter = from || to;
      table.getColumn('createdAt')?.setFilterValue(hasFilter ? [from, to] : undefined);
    });
  });

  $effect(() => {
    const catId = selectedCategory?.id;
    untrack(() => {
      table.getColumn('category')?.setFilterValue(catId ?? undefined);
      if (catId != null) {
        pagination = { ...pagination, pageIndex: 0 };
      }
    });
  });

  $effect(() => {
    if ($openAddExpense) {
      openCreate();
      openAddExpense.set(false);
    }
  });

  beforeNavigate(({ from, shallow, type }) => {
    if (shallow && type === 'goto') return;

    if (from?.url.pathname === '/transactions') {
      openAddExpense.set(false);
    }
  });

  const calendarLocale = $derived(toIntlLocaleTag($locale));

  const formatCalendarDate = $derived.by(() => (d: CalendarDateType | undefined) => {
    if (!d) return undefined;
    return formatDateLong(d.toDate(getLocalTimeZone()), $locale);
  });

  type QuickFilter = 'today' | 'week' | 'month';

  function toYmd(d: CalendarDateType) {
    return `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
  }

  const periodRanges = $derived.by(() => {
    const now = today(getLocalTimeZone());
    return {
      today: [now, now],
      week: [startOfWeek(now, 'en-GB'), endOfWeek(now, 'en-GB')],
      month: [startOfMonth(now), endOfMonth(now)]
    } as const satisfies Record<QuickFilter, readonly [CalendarDateType, CalendarDateType]>;
  });

  const activeQuickFilter = $derived.by((): QuickFilter | null => {
    if (!dateFrom || !dateTo) return null;
    const from = toYmd(dateFrom);
    const to = toYmd(dateTo);
    for (const key of ['today', 'week', 'month'] as const) {
      const [start, end] = periodRanges[key];
      if (from === toYmd(start) && to === toYmd(end)) return key;
    }
    return null;
  });

  function applyQuickFilter(period: QuickFilter) {
    const [from, to] = periodRanges[period];
    dateFrom = from;
    dateTo = to;
    publishFilters({ from, to });
  }

  function clearQuickFilter() {
    dateFrom = undefined;
    dateTo = undefined;
    publishFilters({ from: undefined, to: undefined });
  }

  function clearCategoryFilter() {
    selectedCategory = null;
    publishFilters({ category: null });
  }

  const quickFilterLabel = $derived.by(() => {
    if (activeQuickFilter === 'today') return $LL.transactions.today();
    if (activeQuickFilter === 'week') return $LL.transactions.thisWeek();
    if (activeQuickFilter === 'month') return $LL.transactions.thisMonth();
    return $LL.transactions.quickFilter();
  });
</script>

{#snippet filterClear(clear: () => void)}
  <Button
    size="icon-xs"
    class="absolute inset-e-1 z-10"
    aria-label={$LL.transactions.clearFilter()}
    onclick={clear}
  >
    <X />
  </Button>
{/snippet}

<div class="flex h-full flex-col gap-1.5 overflow-hidden p-3 md:gap-2.5 md:p-4">
  {#if loading}
    <Card.Header class="shrink-0 [&&]:p-0">
      <div class="flex flex-1 flex-wrap items-center gap-3">
        <Skeleton class="h-8 w-26" variant="glass" />
        <Skeleton class="h-8 w-26" variant="glass" />
        <Skeleton class="h-8 w-28" variant="glass" />
        <Skeleton class="ml-auto h-8 max-w-sm min-w-32 flex-1" variant="glass" />
      </div>
    </Card.Header>
    <Skeleton class="min-h-0 flex-1" variant="glass" />
  {:else}
    <Card.Header class="shrink-0 [&&]:p-0">
      <div class="flex flex-1 flex-wrap items-center gap-3">
        <Combobox.Root bind:open={categoryComboOpen}>
          <div class="relative inline-flex items-center">
            <Combobox.Trigger>
              {#snippet children({ props }: { props: Record<string, unknown> })}
                <Button
                  {...props}
                  variant="outline"
                  class={cn('shrink-0', { 'pe-8': selectedCategory })}
                  style="background-color: {selectedCategory?.color}20; border-color: {selectedCategory?.color}40;"
                  size="sm"
                >
                  {#if selectedCategory}
                    <IconDisplay name={selectedCategory.icon ?? undefined} class="size-4" />
                    {selectedCategory.name}
                  {:else}
                    {$LL.transactions.filterCategory()}
                  {/if}
                  {#if !selectedCategory}
                    <ChevronsUpDown class="opacity-50" />
                  {/if}
                </Button>
              {/snippet}
            </Combobox.Trigger>
            {#if selectedCategory}
              {@render filterClear(clearCategoryFilter)}
            {/if}
          </div>
          <Combobox.Content>
            <Command.Root class="max-md:rounded-none">
              <Command.Input placeholder={$LL.transactions.searchCategories()} />
              <Command.List>
                <Command.Empty>{$LL.transactions.noCategoriesFound()}</Command.Empty>
                <Command.Group>
                  <Command.Item
                    value={$LL.transactions.filterAllCategories()}
                    onSelect={() => {
                      selectedCategory = null;
                      categoryComboOpen = false;
                      publishFilters({ category: null });
                    }}
                    aria-checked={selectedCategory == null}
                    class="flex items-center justify-between"
                  >
                    <span>{$LL.transactions.filterAllCategories()}</span>
                    <Check
                      class={cn('size-4 shrink-0', selectedCategory != null && 'text-transparent')}
                    />
                  </Command.Item>
                  {#each categories as cat (cat.id)}
                    <Command.Item
                      value={cat.name}
                      onSelect={() => {
                        selectedCategory = cat;
                        categoryComboOpen = false;
                        publishFilters({ category: cat });
                      }}
                      class="flex items-center justify-between"
                    >
                      <span class="flex items-center gap-2">
                        <span style="color: {cat.color}">
                          <IconDisplay name={cat.icon ?? undefined} class="text-inherit" />
                        </span>
                        {cat.name}
                      </span>
                      <Check
                        class={cn(
                          'size-4 shrink-0',
                          selectedCategory !== cat && 'text-transparent'
                        )}
                      />
                    </Command.Item>
                  {/each}
                </Command.Group>
              </Command.List>
            </Command.Root>
          </Combobox.Content>
        </Combobox.Root>
        <DropdownMenu.Root>
          <div class="relative inline-flex items-center">
            <DropdownMenu.Trigger>
              {#snippet child({ props })}
                <Button
                  variant={activeQuickFilter ? 'default' : 'outline'}
                  size="sm"
                  class={cn('shrink-0', { 'pe-8': activeQuickFilter })}
                  {...props}
                >
                  <CalendarDays />
                  {quickFilterLabel}
                </Button>
              {/snippet}
            </DropdownMenu.Trigger>
            {#if activeQuickFilter}
              {@render filterClear(clearQuickFilter)}
            {/if}
          </div>
          <DropdownMenu.Content>
            <DropdownMenu.Item onSelect={() => applyQuickFilter('today')}>
              {$LL.transactions.today()}
              <Check
                class={cn('ms-auto size-4', activeQuickFilter !== 'today' && 'text-transparent')}
              />
            </DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => applyQuickFilter('week')}>
              {$LL.transactions.thisWeek()}
              <Check
                class={cn('ms-auto size-4', activeQuickFilter !== 'week' && 'text-transparent')}
              />
            </DropdownMenu.Item>
            <DropdownMenu.Item onSelect={() => applyQuickFilter('month')}>
              {$LL.transactions.thisMonth()}
              <Check
                class={cn('ms-auto size-4', activeQuickFilter !== 'month' && 'text-transparent')}
              />
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
        <Popover.Root>
          <Popover.Trigger>
            {#snippet child({ props })}
              <Button
                variant={dateFrom || dateTo ? 'default' : 'outline'}
                size="sm"
                class="shrink-0"
                {...props}
              >
                <CalendarRange />
                {#if dateFrom || dateTo}
                  {formatCalendarDate(dateFrom) ?? '…'} – {formatCalendarDate(dateTo) ?? '…'}
                {:else}
                  {$LL.transactions.dateRange()}
                {/if}
              </Button>
            {/snippet}
          </Popover.Trigger>
          <Popover.Content class="w-auto p-0" align="start">
            <div class="flex flex-col sm:flex-row">
              <div class="border-b sm:border-r sm:border-b-0">
                <p class="px-4 pt-3 text-xs font-medium text-muted-foreground">
                  {$LL.transactions.dateFrom()}
                </p>
                <Calendar
                  type="single"
                  locale={calendarLocale}
                  bind:value={
                    () => dateFrom,
                    (value) => {
                      dateFrom = value;
                      publishFilters({ from: value });
                    }
                  }
                  maxValue={dateTo ?? today(getLocalTimeZone())}
                  captionLayout="dropdown"
                />
              </div>
              <div>
                <p class="px-4 pt-3 text-xs font-medium text-muted-foreground">
                  {$LL.transactions.dateTo()}
                </p>
                <Calendar
                  type="single"
                  locale={calendarLocale}
                  bind:value={
                    () => dateTo,
                    (value) => {
                      dateTo = value;
                      publishFilters({ to: value });
                    }
                  }
                  minValue={dateFrom}
                  maxValue={today(getLocalTimeZone())}
                  captionLayout="dropdown"
                />
              </div>
            </div>
            {#if dateFrom || dateTo}
              <div class="border-t p-2">
                <Button
                  size="sm"
                  class="w-full"
                  onclick={() => {
                    dateFrom = undefined;
                    dateTo = undefined;
                    publishFilters({ from: undefined, to: undefined });
                  }}
                >
                  <X />
                  {$LL.transactions.clearFilter()}
                </Button>
              </div>
            {/if}
          </Popover.Content>
        </Popover.Root>
        <Input
          placeholder={$LL.transactions.searchPlaceholder()}
          bind:value={globalFilter}
          class="ml-auto max-w-sm min-w-32 flex-1 shrink-0"
        />
      </div>
    </Card.Header>
    <DataTable
      {table}
      itemLabel={$LL.transactions.itemLabel()}
      empty={$LL.transactions.noResults()}
    >
      {#snippet cell({ cell, row })}
        {@const tx = row.original}
        {#if cell.column.id === 'category'}
          {#if tx.category}
            <div class="flex items-center gap-2">
              <CategoryIcon icon={tx.category.icon} color={tx.category.color} />
              {tx.category.name}
            </div>
          {:else}
            <span class="text-muted-foreground">—</span>
          {/if}
        {:else if cell.column.id === 'amount'}
          <span class="font-medium text-destructive">−{formatAmount(tx.amount)}</span>
        {:else if cell.column.id === 'actions'}
          <div class="flex justify-end gap-1">
            <Button
              variant="secondary"
              size="icon"
              onclick={() => openEdit(tx)}
              aria-label={$LL.transactions.editAria()}
            >
              <Pencil />
            </Button>
            <Button
              variant="destructive"
              size="icon"
              onclick={() => openDelete(tx)}
              aria-label={$LL.transactions.deleteAria()}
            >
              <Trash2 />
            </Button>
          </div>
        {:else}
          <FlexRender content={cell.column.columnDef.cell} context={cell.getContext()} />
        {/if}
      {/snippet}
    </DataTable>
  {/if}
</div>

<TransactionForm bind:open={formOpen} {editingTransaction} {categories} {saveTransaction} />

<TransactionDeleteDialog
  bind:open={deleteDialogOpen}
  transaction={deletingTransaction}
  onConfirm={() => {
    if (deletingTransaction) deleteTransaction(deletingTransaction);
  }}
/>
