<script lang="ts">
  import * as AlertDialog from '$lib/components/ui/alert-dialog';
  import { Button } from '$lib/components/ui/button';
  import { Loader2 } from '@lucide/svelte';
  import { formatAmount } from '$lib/utils/format';
  import type { Transaction } from '$lib/types';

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
      <AlertDialog.Title>Delete transaction?</AlertDialog.Title>
      <AlertDialog.Description>
        {#if transaction}
          The expense of {formatAmount(transaction.amount)}
          {transaction.description ? ` "${transaction.description}"` : ''}
          will be permanently deleted. This action cannot be undone.
        {/if}
      </AlertDialog.Description>
    </AlertDialog.Header>
    <AlertDialog.Footer>
      <AlertDialog.Cancel onclick={onCancel}>Cancel</AlertDialog.Cancel>
      <AlertDialog.Action
        onclick={handleConfirm}
        class="text-destructive-foreground bg-destructive hover:bg-destructive/90"
      >
        {#if deleting}
          <Loader2 class="mr-2 animate-spin" />
        {/if}
        Delete
      </AlertDialog.Action>
    </AlertDialog.Footer>
  </AlertDialog.Content>
</AlertDialog.Root>
