<script lang="ts">
  import { page } from '$app/state';
  import {
    LayoutDashboard,
    Tags,
    BarChart3,
    Receipt,
    CircleDollarSign,
    ChartColumn,
    RussianRuble,
    LayoutGrid
  } from '@lucide/svelte';
  import * as Sidebar from '$lib/components/ui/sidebar';
  import ThemeSwitch from '$lib/components/theme/theme-switch.svelte';

  const sidebar = Sidebar.useSidebar();

  const items = [
    { title: 'Home', url: '/', icon: LayoutGrid },
    { title: 'Transactions', url: '/transactions', icon: RussianRuble },
    { title: 'Categories', url: '/categories', icon: Tags },
    { title: 'Analytics', url: '/analytics', icon: ChartColumn }
  ];
</script>

<Sidebar.Root>
  <Sidebar.Header class="border-b px-4 py-3">
    <div class="flex items-center gap-2">
      <div
        class=" flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground"
      >
        <span class="text-sm font-bold">₽</span>
      </div>

      <p class="ms-1 font-bold">
        Why<span
          style="color: color-mix(in oklab, var(--color-accent) 60%, var(--color-foreground))"
          >Not</span
        >
        Finances
      </p>
    </div>
  </Sidebar.Header>

  <Sidebar.Content>
    <Sidebar.Group>
      <Sidebar.GroupContent>
        <Sidebar.Menu>
          {#each items as item (item.title)}
            <Sidebar.MenuItem>
              <Sidebar.MenuButton isActive={page.url.pathname === item.url}>
                {#snippet child({ props })}
                  <a
                    href={item.url}
                    {...props}
                    onclick={(e) => {
                      if (page.url.pathname === item.url) e.preventDefault();
                      if (sidebar.isMobile) sidebar.setOpenMobile(false);
                    }}
                  >
                    <item.icon />
                    <span>{item.title}</span>
                  </a>
                {/snippet}
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
          {/each}
        </Sidebar.Menu>
      </Sidebar.GroupContent>
    </Sidebar.Group>
  </Sidebar.Content>

  <Sidebar.Footer class="border-t p-3">
    <div class="flex items-center justify-between px-1">
      <span class="text-sm text-muted-foreground">Theme</span>
      <ThemeSwitch />
    </div>
  </Sidebar.Footer>
</Sidebar.Root>
