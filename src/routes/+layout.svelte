<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { setLocale } from '$lib/i18n/i18n-svelte';
  import { setFormatLocale } from '$lib/utils/format';
  import * as Tooltip from '$lib/components/ui/tooltip';

  let { data, children } = $props();

  $effect(() => {
    setLocale(data.locale);
    setFormatLocale(data.locale);
  });
  let webManifestLink = $state('');
  let ReloadPrompt = $state<typeof import('$lib/ReloadPrompt.svelte').default | null>(null);

  const seo = $derived(page.data?.seo ?? { title: 'WhyNot Finances', description: '' });
  const canonicalUrl = $derived(`${page.url.origin}${page.url.pathname}`);

  onMount(async () => {
    const [{ pwaInfo }, reloadPromptMod] = await Promise.all([
      import('virtual:pwa-info'),
      import('$lib/ReloadPrompt.svelte')
    ]);
    if (pwaInfo?.webManifest?.linkTag) {
      webManifestLink = pwaInfo.webManifest.linkTag;
    }
    ReloadPrompt = reloadPromptMod.default;
  });
</script>

<svelte:head>
  <link rel="icon" href="/logo.png" type="image/png" />
  <title>{seo.title}</title>
  <meta name="description" content={seo.description} />
  <meta property="og:type" content="website" />
  <meta property="og:title" content={seo.title} />
  <meta property="og:description" content={seo.description} />
  <meta property="og:url" content={canonicalUrl} />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content={seo.title} />
  <meta name="twitter:description" content={seo.description} />
  {@html webManifestLink}
</svelte:head>

<Tooltip.Provider delayDuration={200}>
  {@render children()}
</Tooltip.Provider>

{#if ReloadPrompt}
  <ReloadPrompt />
{/if}
