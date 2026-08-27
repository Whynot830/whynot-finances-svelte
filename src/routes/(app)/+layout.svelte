<script lang="ts">
  import { browser } from '$app/environment';
  import { page } from '$app/state';
  import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
  import * as Sidebar from '$lib/components/ui/sidebar';
  import AppSidebar from '$lib/components/app-sidebar.svelte';
  import { Toaster } from '$lib/components/ui/sonner';
  import { Button } from '$lib/components/ui/button';
  import { openAddExpense, openAddCategory, headerExtras } from '$lib/stores/header-store';
  import Plus from '@lucide/svelte/icons/plus';
  import LL from '$lib/i18n/i18n-svelte';
  import '../../styles/app.css';

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        enabled: browser,
        staleTime: 30 * 60 * 1000
      }
    }
  });

  let { children } = $props();

  const pageTitle = $derived.by(() => {
    switch (page.url.pathname) {
      case '/':
        return $LL.nav.expenses();
      case '/transactions':
        return $LL.nav.transactions();
      case '/categories':
        return $LL.nav.categories();
      case '/analytics':
        return $LL.nav.analytics();
      case '/ui':
        return 'UI';
      default:
        return $LL.nav.finances();
    }
  });
  const isHome = $derived(page.url.pathname === '/');
  const isCategories = $derived(page.url.pathname === '/categories');
</script>

<QueryClientProvider client={queryClient}>
  <Sidebar.Provider class="h-dvh min-h-0 overflow-hidden">
    <AppSidebar />
    <Sidebar.Inset class="min-h-0">
      <Toaster richColors position="top-center" />
      <header class="flex shrink-0 items-center gap-2 border-b px-4 py-3">
        <Sidebar.Trigger class="" />
        <h1 class="text-lg font-semibold">{pageTitle}</h1>
        {#if isHome && $headerExtras.showAddButton}
          <div class="ml-auto">
            <Button size="sm" onclick={() => openAddExpense.set(true)}>
              <Plus />
              <span class="hidden sm:max-md:inline">{$LL.header.add()}</span>
              <span class="hidden md:inline">{$LL.header.addExpense()}</span>
            </Button>
          </div>
        {/if}
        {#if isCategories}
          <div class="ml-auto">
            <Button size="sm" onclick={() => openAddCategory.set(true)}>
              <Plus />
              <span class="hidden sm:max-md:inline">{$LL.header.add()}</span>
              <span class="hidden md:inline">{$LL.header.addCategory()}</span>
            </Button>
          </div>
        {/if}
      </header>
      <main class="min-h-0 flex-1 overflow-auto">
        {@render children()}
      </main>
    </Sidebar.Inset>
  </Sidebar.Provider>
</QueryClientProvider>

<svelte:head>
  <!-- Apply theme before render to prevent flash -->
  {@html `<script>(function(){var t=localStorage.getItem('theme');var d=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');else document.documentElement.classList.remove('dark');})()</script>`}
</svelte:head>
