<script lang="ts">
  import { invalidateAll } from '$app/navigation';
  import { page } from '$app/state';
  import * as Select from '#lib/components/ui/select/index.ts';
  import * as Tooltip from '#lib/components/ui/tooltip/index.ts';
  import type { Locales } from '#lib/i18n/i18n-types.ts';
  import { getLocaleEndonym } from '#lib/i18n/locale-labels.ts';
  import { isLocale, locales } from '#lib/i18n/i18n-util.ts';
  import { loadLocaleAsync } from '#lib/i18n/i18n-util.async.ts';
  import LL, { setLocale } from '#lib/i18n/index.ts';
  import { setFormatLocale } from '#lib/utils/format.ts';
  import { buttonVariants } from '#lib/components/ui/button/index.ts';
  import { Spinner } from '#lib/components/ui/spinner/index.ts';
  import Languages from '@lucide/svelte/icons/languages';
  import { cn } from '#lib/utils.ts';

  let {
    variant = 'default',
    class: className = ''
  }: {
    variant?: 'default' | 'icon';
    class?: string;
  } = $props();

  let pending = $state(false);

  const currentLocale = $derived(page.data.locale as Locales);
  const currentLabel = $derived(getLocaleEndonym(currentLocale));

  async function onLocaleChange(value: string) {
    if (!value || value === currentLocale || pending || !isLocale(value)) return;

    pending = true;
    try {
      const res = await fetch('/api/locale', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locale: value })
      });
      if (!res.ok) return;

      await loadLocaleAsync(value);
      setLocale(value);
      setFormatLocale(value);
      await invalidateAll();
    } finally {
      pending = false;
    }
  }

  const iconTriggerClass = $derived(
    cn(
      buttonVariants({ variant: 'ghost', size: 'icon' }),
      'size-9 shrink-0 border-0 dark:bg-transparent hover:bg-muted dark:hover:bg-muted/50 shadow-none',
      "[&>svg:last-child]:hidden [&_svg:not([class*='stroke-'])]:stroke-foreground",
      className
    )
  );

  const defaultTriggerClass = $derived(cn('h-8 w-full', className));
</script>

{#if variant === 'icon'}
  <Tooltip.Root>
    <Select.Root
      type="single"
      value={currentLocale}
      onValueChange={onLocaleChange}
      disabled={pending}
    >
      <Tooltip.Trigger>
        {#snippet child({ props })}
          <Select.Trigger {...props} class={iconTriggerClass} disabled={pending}>
            {#if pending}
              <Spinner />
            {:else}
              <Languages />
            {/if}
            <span class="sr-only">{currentLabel}</span>
          </Select.Trigger>
        {/snippet}
      </Tooltip.Trigger>
      <Select.Content>
        {#each locales as locale (locale)}
          {@const label = getLocaleEndonym(locale)}
          <Select.Item value={locale} {label}>{label}</Select.Item>
        {/each}
      </Select.Content>
    </Select.Root>
    <Tooltip.Content side="top">
      {$LL.sidebar.language()} • {currentLabel}
    </Tooltip.Content>
  </Tooltip.Root>
{:else}
  <Select.Root
    type="single"
    value={currentLocale}
    onValueChange={onLocaleChange}
    disabled={pending}
  >
    <Select.Trigger class={defaultTriggerClass} aria-label={$LL.sidebar.language()}>
      <span class="truncate">{currentLabel}</span>
    </Select.Trigger>
    <Select.Content>
      {#each locales as locale (locale)}
        {@const label = getLocaleEndonym(locale)}
        <Select.Item value={locale} {label}>{label}</Select.Item>
      {/each}
    </Select.Content>
  </Select.Root>
{/if}
