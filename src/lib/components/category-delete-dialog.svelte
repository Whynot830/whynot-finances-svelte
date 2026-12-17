<script lang="ts">
  import * as AlertDialog from '#lib/components/ui/alert-dialog/index.ts';
  import Loader2 from '@lucide/svelte/icons/loader-2';
  import type { Category } from '#lib/types.ts';
  import { buttonVariants } from './ui/button';
  import LL from '#lib/i18n/index.ts';

  let {
    open = $bindable(false),
    category = null,
    onConfirm = () => {},
    onCancel = () => {}
  }: {
    open?: boolean;
    category?: Category | null;
    onConfirm?: () => void | Promise<void>;
    onCancel?: () => void;
  } = $props();

  let deleting = $state(false);

  async function handleConfirm() {
    if (!category) return;
    deleting = true;
    try {
      await onConfirm();
    } finally {
      deleting = false;
    }
  }
</script>

<AlertDialog.Root bind:open>
  <AlertDialog.Content>
    <AlertDialog.Header>
      <AlertDialog.Title>{$LL.categories.deleteTitle()}</AlertDialog.Title>
      <AlertDialog.Description>
        {#if category}
          {$LL.categories.deleteDescription({ name: category.name })}
        {/if}
      </AlertDialog.Description>
    </AlertDialog.Header>
    <AlertDialog.Footer>
      <AlertDialog.Cancel onclick={onCancel}>{$LL.common.cancel()}</AlertDialog.Cancel>
      <AlertDialog.Action
        onclick={handleConfirm}
        class={buttonVariants({ variant: 'destructive', size: 'sm' })}
      >
        {#if deleting}
          <Loader2 class="mr-2 animate-spin" />
        {/if}
        {$LL.common.delete()}
      </AlertDialog.Action>
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>
