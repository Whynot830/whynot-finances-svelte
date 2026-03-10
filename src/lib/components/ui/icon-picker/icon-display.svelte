<script lang="ts">
  import Box from '@lucide/svelte/icons/box';
  import { pascalToKebab } from '$lib/utils/icon-utils.js';
  import type { Component } from 'svelte';

  interface Props {
    name?: string | null;
    class?: string;
  }

  let { name, class: className = '' }: Props = $props();

  let IconComponent = $state<Component<{ class?: string }>>(Box);

  $effect(() => {
    const n = name;
    IconComponent = Box;

    if (!n) return;

    const kebab = pascalToKebab(n);
    import(/* @vite-ignore */ `@lucide/svelte/icons/${kebab}.js`)
      .then((m) => {
        if (name === n) IconComponent = m.default;
      })
      .catch(() => {
        if (name === n) IconComponent = Box;
      });
  });
</script>

<IconComponent class={className} />
