<script lang="ts">
  import { categoriesApi, type CreateCategoryInput } from '#lib/api/index.ts';
  import { createDeleteCategoryHandler } from '#lib/actions/categories.ts';
  import { PRESET_COLORS } from '#lib/constants/colors.ts';
  import { Button } from '#lib/components/ui/button/index.ts';
  import { Badge } from '#lib/components/ui/badge/index.ts';
  import { Input } from '#lib/components/ui/input/index.ts';
  import * as Form from '#lib/components/ui/form/index.ts';
  import * as Dialog from '#lib/components/ui/dialog/index.ts';
  import * as Empty from '#lib/components/ui/empty/index.ts';
  import { IconPicker } from '#lib/components/ui/icon-picker/index.ts';
  import CategoryIcon from '#lib/components/category-icon.svelte';
  import { createSvelteTable, DataTable, FlexRender } from '#lib/components/ui/data-table/index.ts';
  import {
    createColumnHelper,
    getCoreRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    type SortingState
  } from '@tanstack/table-core';
  import Plus from '@lucide/svelte/icons/plus';
  import Pencil from '@lucide/svelte/icons/pencil';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import Tags from '@lucide/svelte/icons/tags';
  import Loader2 from '@lucide/svelte/icons/loader-2';
  import { readableColor } from '#lib/utils.ts';
  import { toast } from 'svelte-sonner';
  import { superForm } from 'sveltekit-superforms';
  import { defaults } from 'sveltekit-superforms';
  import { zod4, zod4Client } from 'sveltekit-superforms/adapters';
  import { categorySchema, type CategoryFormData } from '#lib/schemas/category.ts';
  import { Skeleton } from '#lib/components/ui/skeleton/index.ts';
  import { beforeNavigate } from '$app/navigation';
  import { openAddCategory } from '#lib/stores/header-store.ts';
  import type { Category } from '#lib/types.ts';
  import CategoryDeleteDialog from '#lib/components/category-delete-dialog.svelte';
  import LL from '#lib/i18n/index.ts';

  const categoriesQuery = categoriesApi.queries.useCategoriesList();
  const createCategoryMutation = categoriesApi.mutations.useCreateCategory();
  const updateCategoryMutation = categoriesApi.mutations.useUpdateCategory();
  const deleteCategoryMutation = categoriesApi.mutations.useDeleteCategory();

  const categories = $derived(categoriesQuery.data ?? []);
  const loading = $derived(categoriesQuery.isPending);
  let saving = $state(false);

  let dialogOpen = $state(false);
  let deleteDialogOpen = $state(false);
  let editingCategory = $state<Category | null>(null);
  let deletingCategory = $state<Category | null>(null);

  let sorting = $state<SortingState>([]);
  let pagination = $state({ pageIndex: 0, pageSize: 15 });

  function getInitialData(cat: Category | null) {
    if (cat) return { name: cat.name, icon: cat.icon, color: cat.color };
    return { name: '', icon: null as string | null, color: '#6b7280' };
  }

  const form = superForm(defaults(getInitialData(null), zod4(categorySchema)), {
    SPA: true,
    validators: zod4Client(categorySchema)
  });
  const { form: formData, enhance, validateForm } = form;

  function openCreate() {
    editingCategory = null;
    form.reset({ data: getInitialData(null) });
    dialogOpen = true;
  }

  function openEdit(cat: Category) {
    editingCategory = cat;
    form.reset({ data: getInitialData(cat) });
    dialogOpen = true;
  }

  function openDelete(cat: Category) {
    deletingCategory = cat;
    deleteDialogOpen = true;
  }

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    const result = await validateForm({ update: true });
    if (!result.valid) return;

    const formValues = $formData as CategoryFormData;
    const duplicate = categories.find(
      (c) =>
        c.name.toLowerCase() === formValues.name.trim().toLowerCase() &&
        c.id !== editingCategory?.id
    );
    if (duplicate) {
      toast.error($LL.categories.duplicateName());
      return;
    }

    saving = true;
    try {
      const payload: CreateCategoryInput = {
        name: formValues.name.trim(),
        icon: formValues.icon,
        color: formValues.color
      };

      if (editingCategory) {
        await updateCategoryMutation.mutateAsync({ ...payload, id: editingCategory.id });
      } else {
        await createCategoryMutation.mutateAsync(payload);
      }
      toast.success(
        editingCategory ? $LL.categories.toastUpdated() : $LL.categories.toastCreated()
      );
      dialogOpen = false;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : $LL.common.failedToSave());
    } finally {
      saving = false;
    }
  }

  const deleteCategory = createDeleteCategoryHandler(deleteCategoryMutation, {
    onSuccess: () => {
      deleteDialogOpen = false;
      deletingCategory = null;
    }
  });

  const colHelper = createColumnHelper<Category>();
  const columns = $derived.by(() => [
    colHelper.accessor('name', { header: $LL.categories.colName() }),
    colHelper.accessor((row) => row, {
      id: 'icon',
      header: $LL.categories.colIcon(),
      enableSorting: false,
      meta: { align: 'center' },
      cell: (info) => {
        const cat = info.getValue();
        return { icon: cat.icon, color: cat.color };
      }
    }),
    colHelper.accessor('color', { header: $LL.categories.colColor() }),
    colHelper.display({ id: 'actions', header: '', enableSorting: false, cell: () => null })
  ]);

  const table = createSvelteTable({
    get data() {
      return categories;
    },
    get columns() {
      return columns;
    },
    state: {
      get sorting() {
        return sorting;
      },
      get pagination() {
        return pagination;
      }
    },
    onSortingChange: (updater) => {
      sorting = typeof updater === 'function' ? updater(sorting) : updater;
    },
    onPaginationChange: (updater) => {
      pagination = typeof updater === 'function' ? updater(pagination) : pagination;
    },
    getRowId: (row) => String(row.id),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel()
  });

  $effect(() => {
    if ($openAddCategory) {
      openCreate();
      openAddCategory.set(false);
    }
  });

  beforeNavigate(({ from, shallow, type }) => {
    if (shallow && type === 'goto') return;

    if (from?.url.pathname === '/categories') {
      openAddCategory.set(false);
    }
  });
</script>

<div class="flex h-full flex-col gap-1.5 overflow-hidden p-3 md:gap-2.5 md:p-4">
  {#if loading}
    <Skeleton class="flex-1" variant="glass" />
  {:else if categories.length === 0}
    <Empty.Root class="border-2 border-dashed">
      <Empty.Media variant="icon">
        <Tags />
      </Empty.Media>
      <Empty.Header>
        <Empty.Title>{$LL.categories.emptyTitle()}</Empty.Title>
        <Empty.Description>{$LL.categories.emptyDescription()}</Empty.Description>
      </Empty.Header>
      <Empty.Content>
        <Button onclick={openCreate}>
          <Plus />
          {$LL.categories.addCategory()}
        </Button>
      </Empty.Content>
    </Empty.Root>
  {:else}
    <DataTable {table} itemLabel={$LL.categories.itemLabel()}>
      {#snippet cell({ cell, row })}
        {@const cat = row.original}
        {#if cell.column.id === 'name'}
          {cat.name}
        {:else if cell.column.id === 'icon'}
          <div class="flex justify-center">
            <CategoryIcon icon={cat.icon} color={cat.color} size="lg" />
          </div>
        {:else if cell.column.id === 'color'}
          <div class="flex items-center gap-2">
            <div class="size-4 shrink-0 rounded-full" style="background-color: {cat.color}"></div>
            <span class="font-mono text-sm font-medium text-muted-foreground">{cat.color}</span>
          </div>
        {:else if cell.column.id === 'actions'}
          <div class="flex justify-end gap-1">
            <Button
              variant="secondary"
              size="icon"
              onclick={() => openEdit(cat)}
              aria-label={$LL.categories.editAria()}
            >
              <Pencil />
            </Button>
            <Button
              variant="destructive"
              size="icon"
              onclick={() => openDelete(cat)}
              aria-label={$LL.categories.deleteAria()}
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

<Dialog.Root bind:open={dialogOpen}>
  <Dialog.Content class="sm:max-w-md">
    <Dialog.Header>
      <Dialog.Title>
        {editingCategory ? $LL.categories.editTitle() : $LL.categories.newTitle()}
      </Dialog.Title>
      <Dialog.Description>
        {editingCategory ? $LL.categories.editDescription() : $LL.categories.newDescription()}
      </Dialog.Description>
    </Dialog.Header>

    <form method="POST" use:enhance class="space-y-4" onsubmit={handleSubmit}>
      <Form.Field {form} name="name">
        {#snippet children({ constraints, errors, tainted, value })}
          <Form.Control>
            {#snippet children({ props })}
              <Form.Label>{$LL.categories.nameLabel()}</Form.Label>
              <Input
                {...props}
                bind:value={$formData.name}
                placeholder={$LL.categories.namePlaceholder()}
              />
            {/snippet}
          </Form.Control>
          <Form.FieldErrors />
        {/snippet}
      </Form.Field>

      <Form.Field {form} name="icon">
        {#snippet children({ constraints, errors, tainted, value })}
          <Form.Control>
            {#snippet children({ props })}
              <Form.Label>{$LL.categories.iconLabel()}</Form.Label>
              <div class="flex-1" {...props}>
                <IconPicker
                  bind:value={$formData.icon as string | null}
                  placeholder={$LL.categories.selectIcon()}
                  searchPlaceholder={$LL.categories.searchIcons()}
                />
              </div>
            {/snippet}
          </Form.Control>
          <Form.FieldErrors />
        {/snippet}
      </Form.Field>

      <Form.Field {form} name="color">
        {#snippet children({ constraints, errors, tainted, value })}
          <Form.Control>
            {#snippet children({ props })}
              <Form.Label>{$LL.categories.colorLabel()}</Form.Label>
              <div class="flex flex-wrap items-center gap-2" {...props}>
                {#each PRESET_COLORS as color}
                  <button
                    type="button"
                    aria-label={$LL.common.selectColor({ color })}
                    class="size-7 rounded-full border-2 transition-transform hover:scale-110"
                    style="background-color: {color}; border-color: {$formData.color === color
                      ? color
                      : 'transparent'}"
                    onclick={() => ($formData.color = color)}
                  ></button>
                {/each}
                <div class="flex items-center gap-2">
                  <div
                    class="relative size-7 shrink-0 cursor-pointer overflow-hidden rounded-full transition-transform hover:scale-110"
                  >
                    <div
                      class="absolute inset-0 rounded-full"
                      style="background-color: {$formData.color}"
                    ></div>
                    <input
                      type="color"
                      bind:value={$formData.color}
                      class="absolute inset-0 size-full cursor-pointer opacity-0"
                    />
                  </div>
                  <span class="font-mono text-sm text-muted-foreground">{$formData.color}</span>
                </div>
              </div>
            {/snippet}
          </Form.Control>
          <Form.FieldErrors />
        {/snippet}
      </Form.Field>

      <div class="rounded-lg border bg-muted/30 p-3">
        <p class="mb-2 text-sm text-muted-foreground">{$LL.common.preview()}</p>
        <div class="flex items-center gap-2">
          <CategoryIcon icon={$formData.icon} color={$formData.color} />
          <Badge
            style="background-color: {$formData.color}; color: {readableColor($formData.color)};
              border: none"
          >
            {$formData.name || $LL.categories.previewName()}
          </Badge>
        </div>
      </div>

      <Dialog.Footer class="gap-2">
        <Button type="button" variant="outline" onclick={() => (dialogOpen = false)}
          >{$LL.common.cancel()}</Button
        >

        <Button type="submit" disabled={saving}>
          {#if saving}
            <Loader2 class="animate-spin" />
          {/if}
          {editingCategory ? $LL.common.save() : $LL.common.create()}
        </Button>
      </Dialog.Footer>
    </form>
  </Dialog.Content>
</Dialog.Root>

<CategoryDeleteDialog
  bind:open={deleteDialogOpen}
  category={deletingCategory}
  onConfirm={() => {
    if (deletingCategory) deleteCategory(deletingCategory);
  }}
  onCancel={() => (deletingCategory = null)}
/>
