<script lang="ts" generics="TData">
  import type { Cell, Row, Table } from '@tanstack/table-core';
  import type { Snippet } from 'svelte';
  import type { ClassValue } from 'svelte/elements';
  import { flip } from 'svelte/animate';
  import ArrowUpDown from '@lucide/svelte/icons/arrow-up-down';
  import ArrowUp from '@lucide/svelte/icons/arrow-up';
  import ArrowDown from '@lucide/svelte/icons/arrow-down';
  import * as Card from '#lib/components/ui/card/index.ts';
  import { Button } from '#lib/components/ui/button/index.ts';
  import { cn } from '#lib/utils.ts';
  import { listFlipParams, listRowFade } from '#lib/list-motion.ts';
  import { getColumnAlign, getColumnAlignClass } from './column-meta';
  import FlexRender from './flex-render.svelte';
  import TablePagination from './table-pagination.svelte';

  let {
    table,
    itemLabel,
    empty,
    class: className,
    cell
  }: {
    table: Table<TData>;
    itemLabel?: string;
    empty?: string;
    class?: ClassValue;
    cell?: Snippet<[{ cell: Cell<TData, unknown>; row: Row<TData> }]>;
  } = $props();

  const emptyColSpan = $derived(Math.max(table.getVisibleLeafColumns().length, 1));
</script>

<Card.Content class={cn('flex min-h-0 flex-1 flex-col overflow-hidden [&&]:p-0', className)}>
  <div class="relative min-h-0 flex-1 overflow-auto rounded-sm">
    <table class="w-full text-sm">
      <thead class="sticky top-0 z-10 border-b bg-background">
        {#each table.getHeaderGroups() as headerGroup (headerGroup.id)}
          <tr>
            {#each headerGroup.headers as header (header.id)}
              {@const align = getColumnAlign(header.column)}
              <th
                class={cn(
                  'px-3 py-2 font-medium md:px-4 md:py-3',
                  getColumnAlignClass(header.column),
                  header.column.columnDef.meta?.headerClass
                )}
              >
                {#if !header.isPlaceholder}
                  {#if header.column.getCanSort()}
                    <Button
                      variant="ghost"
                      size="xs"
                      class={cn(
                        'flex items-center gap-1 p-0 text-sm hover:text-foreground [&&]:bg-transparent',
                        align === 'center' && 'mx-auto',
                        align === 'end' && 'ml-auto'
                      )}
                      onclick={header.column.getToggleSortingHandler()}
                    >
                      <FlexRender
                        content={header.column.columnDef.header}
                        context={header.getContext()}
                      />
                      {#if header.column.getIsSorted() === 'asc'}
                        <ArrowUp class="size-4 text-foreground" />
                      {:else if header.column.getIsSorted() === 'desc'}
                        <ArrowDown class="size-4 text-foreground" />
                      {:else}
                        <ArrowUpDown class="size-4 opacity-40" />
                      {/if}
                    </Button>
                  {:else}
                    <FlexRender
                      content={header.column.columnDef.header}
                      context={header.getContext()}
                    />
                  {/if}
                {/if}
              </th>
            {/each}
          </tr>
        {/each}
      </thead>
      <tbody>
        {#each table.getRowModel().rows as row (row.id)}
          <tr
            class="transition-colors not-last:border-b hover:bg-muted/30"
            animate:flip={listFlipParams()}
            in:listRowFade
          >
            {#each row.getVisibleCells() as tableCell (tableCell.id)}
              <td
                class={cn(
                  'px-2 py-1 font-medium md:px-3 md:py-2',
                  getColumnAlignClass(tableCell.column),
                  tableCell.column.columnDef.meta?.cellClass
                )}
              >
                {#if cell}
                  {@render cell({ cell: tableCell, row })}
                {:else}
                  <FlexRender
                    content={tableCell.column.columnDef.cell}
                    context={tableCell.getContext()}
                  />
                {/if}
              </td>
            {/each}
          </tr>
        {/each}
        {#if empty && table.getRowModel().rows.length === 0}
          <tr in:listRowFade>
            <td colspan={emptyColSpan} class="px-4 py-8 text-center text-muted-foreground">
              {empty}
            </td>
          </tr>
        {/if}
      </tbody>
    </table>
  </div>
  <Card.Footer class="border-t [&&]:px-2 [&&]:md:px-4">
    <TablePagination {table} {itemLabel} />
  </Card.Footer>
</Card.Content>
