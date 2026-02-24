<script lang="ts">
  import { ModeWatcher } from 'mode-watcher';
  import * as Sidebar from '$lib/components/ui/sidebar/index.js';
  import AppSidebar from '$lib/components/app-sidebar.svelte';
  import favicon from '$lib/assets/favicon.svg';
  import '../styles/app.css';

  let { children } = $props();
</script>

<ModeWatcher />
<Sidebar.Provider>
  <AppSidebar />
  <Sidebar.Inset>
    <header class="flex h-16 shrink-0 items-center gap-2 border-b px-4">
      <Sidebar.Trigger class="-ml-1" />
    </header>
    <main class="flex-1">
      {@render children()}
    </main>
  </Sidebar.Inset>
</Sidebar.Provider>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>
