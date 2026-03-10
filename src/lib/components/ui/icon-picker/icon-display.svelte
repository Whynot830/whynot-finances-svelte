<script lang="ts">
  import { icons } from '@lucide/svelte';
  import { Box } from '@lucide/svelte';
  import type { Component } from 'svelte';

  interface Props {
    name?: string | null;
    class?: string;
  }

  let { name, class: className = '' }: Props = $props();

  const IconComponent = $derived.by(() => {
    if (name && name in icons) {
      return (icons as Record<string, Component<{ class?: string }>>)[name];
    }
    return Box;
  });
</script>

<IconComponent class={className} />
