<script lang="ts">
  import { icons } from '@lucide/svelte';
  import type { Component } from 'svelte';

  interface Props {
    name: string | null;
    class?: string;
  }

  let { name, class: className = '' }: Props = $props();

  const IconComponent = $derived(
    name && name in icons ? (icons as Record<string, Component<{ class?: string }>>)[name] : null
  );
</script>

{#if IconComponent}
  <IconComponent class={className} />
{/if}
