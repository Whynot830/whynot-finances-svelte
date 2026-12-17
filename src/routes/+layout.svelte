<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import * as Tooltip from '#lib/components/ui/tooltip/index.ts';
  import AppAtmosphere from '#lib/components/app-atmosphere.svelte';
  import '../styles/app.css';

  let { children } = $props();
  let webManifestLink = $state('');
  let ReloadPrompt = $state<typeof import('#lib/ReloadPrompt.svelte').default | null>(null);

  const seo = $derived(page.data?.seo ?? { title: 'WhyNot Finances', description: '' });
  const canonicalUrl = $derived(`${page.url.origin}${page.url.pathname}`);

  onMount(async () => {
    const [{ pwaInfo }, reloadPromptMod] = await Promise.all([
      import('virtual:pwa-info'),
      import('#lib/ReloadPrompt.svelte')
    ]);
    if (pwaInfo?.webManifest?.linkTag) {
      webManifestLink = pwaInfo.webManifest.linkTag;
    }
    ReloadPrompt = reloadPromptMod.default;
  });
</script>

<svelte:head>
  {@html `<script>(function(){try{var p=JSON.parse(localStorage.getItem('ui-prefs')||'{}');var r=document.documentElement;r.dataset.uiGlass=p.glass===false?'off':'on';var m=p.motion;if(m==null)m=!window.matchMedia('(prefers-reduced-motion: reduce)').matches;r.dataset.uiMotion=m?'on':'off';}catch(e){document.documentElement.dataset.uiGlass='on';document.documentElement.dataset.uiMotion='on';}})()</script>`}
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

<AppAtmosphere />
<div class="relative z-10">
  <Tooltip.Provider delayDuration={200}>
    {@render children()}
  </Tooltip.Provider>
</div>

{#if ReloadPrompt}
  <ReloadPrompt />
{/if}
