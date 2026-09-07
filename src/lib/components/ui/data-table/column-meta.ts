import type { Column, RowData } from '@tanstack/table-core';

export type DataTableAlign = 'start' | 'center' | 'end';

export type DataTableColumnMeta = {
  align?: DataTableAlign;
  headerClass?: string;
  cellClass?: string;
};

declare module '@tanstack/table-core' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    align?: DataTableAlign;
    headerClass?: string;
    cellClass?: string;
  }
}

const alignTextClass = {
  start: 'text-left',
  center: 'text-center',
  end: 'text-end'
} as const;

export function getColumnAlign<TData extends RowData>(
  column: Column<TData, unknown>
): DataTableAlign {
  return column.columnDef.meta?.align ?? (column.id === 'actions' ? 'end' : 'start');
}

export function getColumnAlignClass<TData extends RowData>(column: Column<TData, unknown>) {
  return alignTextClass[getColumnAlign(column)];
}
