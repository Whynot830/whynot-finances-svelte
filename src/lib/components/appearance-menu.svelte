<script lang="ts">
  import { invalidateAll } from '$app/navigation';
  import { page } from '$app/state';
  import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.ts';
  import { Button } from '#lib/components/ui/button/index.ts';
  import { theme } from '#lib/components/theme/theme.ts';
  import { getThemeModeLabel, THEME_MODE_KEYS } from '#lib/components/theme/theme-labels.ts';
  import type { Locales } from '#lib/i18n/i18n-types.ts';
  import { getLocaleEndonym } from '#lib/i18n/locale-labels.ts';
  import { isLocale, locales } from '#lib/i18n/i18n-util.ts';
  import { loadLocaleAsync } from '#lib/i18n/i18n-util.async.ts';
  import LL, { setLocale } from '#lib/i18n/index.ts';
  import { setFormatLocale } from '#lib/utils/format.ts';
  import { uiPrefs } from '#lib/ui-prefs.svelte.ts';
  import { cn } from '#lib/utils.ts';
  import { IsMobile } from '#lib/hooks/is-mobile.svelte.ts';
  import Settings2 from '@lucide/svelte/icons/settings-2';
  import Sun from '@lucide/svelte/icons/sun';
  import Moon from '@lucide/svelte/icons/moon';
  import Monitor from '@lucide/svelte/icons/monitor';
  import Languages from '@lucide/svelte/icons/languages';
  import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
  import Sparkles from '@lucide/svelte/icons/sparkles';
  import Film from '@lucide/svelte/icons/film';
  import type { Theme } from '#lib/components/theme/theme.ts';

  let { class: className = '' }: { class?: string } = $props();

  const isMobile = new IsMobile();
  let localePending = $state(false);
  let activeSub = $state<'theme' | 'lang' | 'prefs' | null>(null);

  const currentLocale = $derived(page.data.locale as Locales);

  async function onLocaleChange(value: string) {
    if (!value || value === currentLocale || localePending || !isLocale(value)) return;

    localePending = true;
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
      localePending = false;
    }
  }

  function onThemeChange(value: string) {
    if (value === 'light' || value === 'dark' || value === 'system') {
      theme.set(value);
    }
  }
</script>

{#snippet themeIcon(mode: Theme)}
  {#if mode === 'light'}
    <Sun class="size-4 text-muted-foreground" />
  {:else if mode === 'dark'}
    <Moon class="size-4 text-muted-foreground" />
  {:else}
    <Monitor class="size-4 text-muted-foreground" />
  {/if}
{/snippet}

{#snippet themeOptions()}
  <DropdownMenu.RadioGroup value={$theme} onValueChange={onThemeChange}>
    {#each THEME_MODE_KEYS as mode (mode)}
      <DropdownMenu.RadioItem value={mode}>
        <span class="flex items-center gap-2">
          {@render themeIcon(mode)}
          <span>{getThemeModeLabel($LL, mode)}</span>
        </span>
      </DropdownMenu.RadioItem>
    {/each}
  </DropdownMenu.RadioGroup>
{/snippet}

{#snippet localeOptions()}
  <DropdownMenu.RadioGroup value={currentLocale} onValueChange={onLocaleChange}>
    {#each locales as locale (locale)}
      <DropdownMenu.RadioItem value={locale} disabled={localePending}>
        {getLocaleEndonym(locale)}
      </DropdownMenu.RadioItem>
    {/each}
  </DropdownMenu.RadioGroup>
{/snippet}

{#snippet prefsOptions()}
  <DropdownMenu.CheckboxItem
    checked={uiPrefs.glass}
    onCheckedChange={(checked) => uiPrefs.setGlass(checked === true)}
    closeOnSelect={false}
  >
    <span class="flex items-center gap-2">
      <Sparkles class="size-4 text-muted-foreground" />
      <span>{$LL.ui.glass()}</span>
    </span>
  </DropdownMenu.CheckboxItem>
  <DropdownMenu.CheckboxItem
    checked={uiPrefs.motion}
    onCheckedChange={(checked) => uiPrefs.setMotion(checked === true)}
    closeOnSelect={false}
  >
    <span class="flex items-center gap-2">
      <Film class="size-4 text-muted-foreground" />
      <span>{$LL.ui.motion()}</span>
    </span>
  </DropdownMenu.CheckboxItem>
{/snippet}

<DropdownMenu.Root
  onOpenChange={(open) => {
    if (!open) {
      activeSub = null;
    }
  }}
>
  <DropdownMenu.Trigger>
    {#snippet child({ props })}
      <Button
        variant="ghost"
        size="icon"
        class={cn('size-9 shrink-0', className)}
        aria-label={$LL.ui.appearance()}
        {...props}
      >
        <Settings2 />
      </Button>
    {/snippet}
  </DropdownMenu.Trigger>
  <DropdownMenu.Content align="end" class="w-56">
    {#if isMobile.current}
      <DropdownMenu.Group>
        <DropdownMenu.GroupHeading>{$LL.sidebar.theme()}</DropdownMenu.GroupHeading>
        {@render themeOptions()}
      </DropdownMenu.Group>
      <DropdownMenu.Separator />
      <DropdownMenu.Group>
        <DropdownMenu.GroupHeading>{$LL.sidebar.language()}</DropdownMenu.GroupHeading>
        {@render localeOptions()}
      </DropdownMenu.Group>
      <DropdownMenu.Separator />
      <DropdownMenu.Group>
        <DropdownMenu.GroupHeading>{$LL.ui.uiPreferences()}</DropdownMenu.GroupHeading>
        {@render prefsOptions()}
      </DropdownMenu.Group>
    {:else}
      <DropdownMenu.Label>{$LL.ui.appearance()}</DropdownMenu.Label>
      <DropdownMenu.Separator />

      <DropdownMenu.Sub
        open={activeSub === 'theme'}
        onOpenChange={(open) => {
          if (open) activeSub = 'theme';
          else if (activeSub === 'theme') activeSub = null;
        }}
      >
        <DropdownMenu.SubTrigger>
          {@render themeIcon($theme)}
          <span>{$LL.sidebar.theme()}</span>
        </DropdownMenu.SubTrigger>
        <DropdownMenu.SubContent class="w-44">
          {@render themeOptions()}
        </DropdownMenu.SubContent>
      </DropdownMenu.Sub>

      <DropdownMenu.Sub
        open={activeSub === 'lang'}
        onOpenChange={(open) => {
          if (open) activeSub = 'lang';
          else if (activeSub === 'lang') activeSub = null;
        }}
      >
        <DropdownMenu.SubTrigger>
          <Languages class="size-4 text-muted-foreground" />
          <span>{$LL.sidebar.language()}</span>
        </DropdownMenu.SubTrigger>
        <DropdownMenu.SubContent class="w-40">
          {@render localeOptions()}
        </DropdownMenu.SubContent>
      </DropdownMenu.Sub>

      <DropdownMenu.Separator />

      <DropdownMenu.Sub
        open={activeSub === 'prefs'}
        onOpenChange={(open) => {
          if (open) activeSub = 'prefs';
          else if (activeSub === 'prefs') activeSub = null;
        }}
      >
        <DropdownMenu.SubTrigger>
          <SlidersHorizontal class="size-4 text-muted-foreground" />
          <span>{$LL.ui.uiPreferences()}</span>
        </DropdownMenu.SubTrigger>
        <DropdownMenu.SubContent class="w-56">
          {@render prefsOptions()}
        </DropdownMenu.SubContent>
      </DropdownMenu.Sub>
    {/if}
  </DropdownMenu.Content>
</DropdownMenu.Root>
