<script lang="ts">
  import { browser } from '$app/env';
  import { page } from '$app/state';
  import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
  import * as Sidebar from '#lib/components/ui/sidebar/index.ts';
  import AppSidebar from '#lib/components/app-sidebar.svelte';
  import { Toaster } from '#lib/components/ui/sonner/index.ts';
  import { Button } from '#lib/components/ui/button/index.ts';
  import { openAddExpense, openAddCategory, headerExtras } from '#lib/stores/header-store.ts';
  import Plus from '@lucide/svelte/icons/plus';
  import LL from '#lib/i18n/index.ts';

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
      case '/lab/analytics':
        return $LL.lab.analyticsNav();
      case '/ui':
        return 'UI';
      default:
        return $LL.nav.finances();
    }
  });
  const isHome = $derived(page.url.pathname === '/');
  const isTransactions = $derived(page.url.pathname === '/transactions');
  const isCategories = $derived(page.url.pathname === '/categories');
  const showAddExpense = $derived((isHome && $headerExtras.showAddButton) || isTransactions);
</script>

<QueryClientProvider client={queryClient}>
  <Sidebar.Provider class="relative z-10 h-dvh min-h-0 overflow-hidden">
    <AppSidebar />
    <Toaster richColors position="top-center" />
    <Sidebar.Inset class="min-h-0 overflow-hidden sm:gap-3 sm:p-3">
      <header
        class="glass-frosted flex shrink-0 items-center gap-2 overflow-hidden p-2 sm:rounded-lg [&&]:max-sm:border-0 [&&]:max-sm:border-b"
      >
        <Sidebar.Trigger />
        <h1 class="text-lg font-semibold">{pageTitle}</h1>
        {#if showAddExpense}
          <div class="ml-auto">
            <Button onclick={() => openAddExpense.set(true)}>
              <Plus />
              <span class="hidden sm:max-md:inline">{$LL.header.add()}</span>
              <span class="hidden md:inline">{$LL.header.addExpense()}</span>
            </Button>
          </div>
        {/if}
        {#if isCategories}
          <div class="ml-auto">
            <Button onclick={() => openAddCategory.set(true)}>
              <Plus />
              <span class="hidden sm:max-md:inline">{$LL.header.add()}</span>
              <span class="hidden md:inline">{$LL.header.addCategory()}</span>
            </Button>
          </div>
        {/if}
      </header>
      <main
        class="glass-frosted flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg [&&]:max-sm:rounded-none [&&]:max-sm:border-0"
      >
        <div class="flex-1 overflow-auto">
          {@render children()}
        </div>
      </main>
    </Sidebar.Inset>
  </Sidebar.Provider>
</QueryClientProvider>

<svelte:head>
  <!-- Apply theme before render to prevent flash -->
  {@html `<script>(function(){var t=localStorage.getItem('theme');var d=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');else document.documentElement.classList.remove('dark');})()</script>`}
</svelte:head>
