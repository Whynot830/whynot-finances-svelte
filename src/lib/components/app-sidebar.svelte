<script lang="ts">
  import { dev } from '$app/environment';
  import { page } from '$app/state';
  import { enhance } from '$app/forms';
  import Tags from '@lucide/svelte/icons/tags';
  import ChartColumn from '@lucide/svelte/icons/chart-column';
  import LayoutGrid from '@lucide/svelte/icons/layout-grid';
  import LogOut from '@lucide/svelte/icons/log-out';
  import DollarSign from '@lucide/svelte/icons/dollar-sign';
  import Component from '@lucide/svelte/icons/component';
  import * as Sidebar from '$lib/components/ui/sidebar';
  import * as Tooltip from '$lib/components/ui/tooltip';
  import * as AlertDialog from '$lib/components/ui/alert-dialog';
  import ThemeSwitch from '$lib/components/theme/theme-switch.svelte';
  import LocaleSwitcher from '$lib/components/locale-switcher.svelte';
  import LL from '$lib/i18n/i18n-svelte';
  import { Spinner } from '$lib/components/ui/spinner';
  import { buttonVariants } from './ui/button';
  import { cn } from '$lib/utils';

  const sidebar = Sidebar.useSidebar();
  let logoutDialogOpen = $state(false);
  let logoutForm = $state<HTMLFormElement | undefined>(undefined);
  let logoutPending = $state(false);

  function setLogoutDialogOpen(open: boolean) {
    if (!open && logoutPending) return;
    logoutDialogOpen = open;
  }

  const items = $derived([
    { title: $LL.nav.home(), url: '/', icon: LayoutGrid },
    { title: $LL.nav.transactions(), url: '/transactions', icon: DollarSign },
    { title: $LL.nav.categories(), url: '/categories', icon: Tags },
    { title: $LL.nav.analytics(), url: '/analytics', icon: ChartColumn },
    ...(dev ? [{ title: 'UI', url: '/ui', icon: Component }] : [])
  ]);

  const user = $derived(page.data.user);
</script>

<Sidebar.Root>
  <Sidebar.Header class="border-b px-4 py-3">
    <div class="flex items-center gap-2">
      <div
        class="flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground"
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

      <div class="flex flex-1 items-center justify-end">
        <LocaleSwitcher variant="icon" />
        <ThemeSwitch class="shrink-0" />
      </div>
    </div>
  </Sidebar.Header>

  <Sidebar.Content>
    <Sidebar.Group>
      <Sidebar.GroupContent>
        <Sidebar.Menu class="gap-1">
          {#each items as item (item.url)}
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

  <Sidebar.Footer class="gap-3 border-t px-3 py-3">
    {#if user}
      <div class="flex min-w-0 items-center gap-2">
        {#if user.image}
          <img src={user.image} alt={user.name} class="size-8 shrink-0 rounded-full object-cover" />
        {:else}
          <div
            class="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium text-muted-foreground"
          >
            {user.name?.charAt(0)?.toUpperCase() ?? '?'}
          </div>
        {/if}

        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-medium">{user.name}</p>
          <p class="truncate text-xs text-muted-foreground">{user.email}</p>
        </div>

        <form
          method="post"
          action="/logout"
          class="shrink-0"
          use:enhance={() => {
            logoutPending = true;
            return async ({ update }) => {
              await update();
              logoutPending = false;
            };
          }}
          bind:this={logoutForm}
        >
          <Tooltip.Root>
            <Tooltip.Trigger
              type="button"
              class={cn(buttonVariants({ variant: 'ghost', size: 'icon' }), 'size-9')}
              disabled={logoutPending}
              onclick={() => setLogoutDialogOpen(true)}
            >
              <LogOut />
            </Tooltip.Trigger>
            <Tooltip.Content side="top">{$LL.sidebar.signOut()}</Tooltip.Content>
          </Tooltip.Root>
        </form>
      </div>
    {/if}

    <AlertDialog.Root open={logoutDialogOpen} onOpenChange={(v) => setLogoutDialogOpen(v)}>
      <AlertDialog.Content
        interactOutsideBehavior={logoutPending ? 'ignore' : 'close'}
        escapeKeydownBehavior={logoutPending ? 'ignore' : 'close'}
      >
        <AlertDialog.Header>
          <AlertDialog.Title>{$LL.sidebar.signOutTitle()}</AlertDialog.Title>
          <AlertDialog.Description>
            {$LL.sidebar.signOutDescription()}
          </AlertDialog.Description>
        </AlertDialog.Header>
        <AlertDialog.Footer>
          <AlertDialog.Cancel disabled={logoutPending}>{$LL.sidebar.cancel()}</AlertDialog.Cancel>
          <AlertDialog.Action
            class="gap-2"
            disabled={logoutPending}
            onclick={() => logoutForm?.requestSubmit()}
          >
            {#if logoutPending}
              <Spinner />
              {$LL.sidebar.signingOut()}
            {:else}
              {$LL.sidebar.signOut()}
            {/if}
          </AlertDialog.Action>
        </AlertDialog.Footer>
      </AlertDialog.Content>
    </AlertDialog.Root>
  </Sidebar.Footer>
</Sidebar.Root>
