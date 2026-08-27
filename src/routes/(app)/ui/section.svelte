<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    id,
    title,
    note,
    concern = false,
    children
  }: {
    id: string;
    title: string;
    note?: string;
    concern?: boolean;
    children: Snippet;
  } = $props();
</script>

<section {id} class="scroll-mt-24 space-y-4 border-b pb-10 last:border-b-0">
  <div class="space-y-1">
    <div class="flex flex-wrap items-center gap-2">
      <h2 class="text-lg font-semibold">{title}</h2>
      {#if concern}
        <span
          class="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive"
        >
          check
        </span>
      {/if}
    </div>
    {#if note}
      <p class="max-w-3xl text-sm text-muted-foreground">{note}</p>
    {/if}
  </div>
  {@render children()}
</section>
