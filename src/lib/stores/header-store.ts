import { writable } from 'svelte/store';

export type HeaderExtras = {
  showAddButton: boolean;
};

export const headerExtras = writable<HeaderExtras>({
  showAddButton: false
});

export const openAddExpense = writable(false);
export const openAddCategory = writable(false);
