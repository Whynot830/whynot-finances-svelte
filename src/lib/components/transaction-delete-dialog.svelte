<script lang="ts">
  import * as AlertDialog from '#lib/components/ui/alert-dialog/index.ts';
  import Loader2 from '@lucide/svelte/icons/loader-2';
  import { formatAmount } from '#lib/utils/format.ts';
  import type { Transaction } from '#lib/types.ts';
  import { buttonVariants } from './ui/button';
  import LL from '#lib/i18n/index.ts';

  let {
    open = $bindable(false),
    transaction = null,
    onConfirm = () => {},
    onCancel = () => {}
  }: {
    open?: boolean;
    transaction?: Transaction | null;
    onConfirm?: () => void | Promise<void>;
    onCancel?: () => void;
  } = $props();

  let deleting = $state(false);

  const descriptionPart = $derived(transaction?.description ? ` "${transaction.description}"` : '');

  async function handleConfirm() {
    if (!transaction) return;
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
      <AlertDialog.Title>{$LL.transactions.deleteTitle()}</AlertDialog.Title>
      <AlertDialog.Description>
        {#if transaction}
          {$LL.transactions.deleteDescription({
            amount: formatAmount(transaction.amount),
            descriptionPart
          })}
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
