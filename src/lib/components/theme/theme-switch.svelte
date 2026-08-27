<script lang="ts">
  import { onMount } from 'svelte';
  import Monitor from '@lucide/svelte/icons/monitor';
  import Moon from '@lucide/svelte/icons/moon';
  import Sun from '@lucide/svelte/icons/sun';
  import { theme } from './theme.js';
  import { getThemeModeLabel } from './theme-labels.js';
  import { Button } from '$lib/components/ui/button';
  import * as Tooltip from '$lib/components/ui/tooltip';
  import LL from '$lib/i18n/i18n-svelte';

  let { class: className = '' } = $props();
  let mounted = $state(false);

  const currentThemeLabel = $derived(getThemeModeLabel($LL, $theme));

  onMount(() => {
    mounted = true;
  });
</script>

<Tooltip.Root>
  <Tooltip.Trigger onclick={() => theme.toggle()}>
    {#snippet child({ props })}
      <Button variant="ghost" size="icon" class={className} {...props}>
        {#if mounted && $theme === 'dark'}
          <Moon />
        {:else if mounted && $theme === 'light'}
          <Sun />
        {:else}
          <Monitor />
        {/if}
        <span class="sr-only">{$LL.theme.toggle()}</span>
      </Button>
    {/snippet}
  </Tooltip.Trigger>
  <Tooltip.Content side="top">
    {$LL.sidebar.theme()} · {currentThemeLabel}
  </Tooltip.Content>
</Tooltip.Root>
