<script lang="ts">
  import { getLocalTimeZone, today, type DateValue } from '@internationalized/date';
  import { toast } from 'svelte-sonner';
  import { BarChart } from 'layerchart';
  import Check from '@lucide/svelte/icons/check';
  import ChevronsUpDown from '@lucide/svelte/icons/chevrons-up-down';
  import CalendarIcon from '@lucide/svelte/icons/calendar';
  import Plus from '@lucide/svelte/icons/plus';
  import Search from '@lucide/svelte/icons/search';
  import Wallet from '@lucide/svelte/icons/wallet';
  import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
  import { Button, type ButtonSize, type ButtonVariant } from '#lib/components/ui/button/index.ts';
  import { Badge, type BadgeVariant } from '#lib/components/ui/badge/index.ts';
  import { Input } from '#lib/components/ui/input/index.ts';
  import { Textarea } from '#lib/components/ui/textarea/index.ts';
  import { Label } from '#lib/components/ui/label/index.ts';
  import { Checkbox } from '#lib/components/ui/checkbox/index.ts';
  import { Switch } from '#lib/components/ui/switch/index.ts';
  import { Skeleton } from '#lib/components/ui/skeleton/index.ts';
  import { Spinner } from '#lib/components/ui/spinner/index.ts';
  import { Separator } from '#lib/components/ui/separator/index.ts';
  import { Progress } from '#lib/components/ui/progress/index.ts';
  import { Calendar } from '#lib/components/ui/calendar/index.ts';
  import { IconPicker, IconDisplay } from '#lib/components/ui/icon-picker/index.ts';
  import { TablePagination } from '#lib/components/ui/data-table/index.ts';
  import * as Card from '#lib/components/ui/card/index.ts';
  import * as Select from '#lib/components/ui/select/index.ts';
  import * as Command from '#lib/components/ui/command/index.ts';
  import * as Combobox from '#lib/components/ui/combobox/index.ts';
  import * as Dialog from '#lib/components/ui/dialog/index.ts';
  import * as AlertDialog from '#lib/components/ui/alert-dialog/index.ts';
  import * as Popover from '#lib/components/ui/popover/index.ts';
  import * as Tooltip from '#lib/components/ui/tooltip/index.ts';
  import * as Sheet from '#lib/components/ui/sheet/index.ts';
  import * as Drawer from '#lib/components/ui/drawer/index.ts';
  import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.ts';
  import * as Empty from '#lib/components/ui/empty/index.ts';
  import * as Chart from '#lib/components/ui/chart/index.ts';
  import * as Pagination from '#lib/components/ui/pagination/index.ts';
  import * as Avatar from '#lib/components/ui/avatar/index.ts';
  import * as Field from '#lib/components/ui/field/index.ts';
  import * as InputGroup from '#lib/components/ui/input-group/index.ts';
  import * as ButtonGroup from '#lib/components/ui/button-group/index.ts';
  import * as Resizable from '#lib/components/ui/resizable/index.ts';
  import { cn } from '#lib/utils.ts';
  import { locale } from '#lib/i18n/index.ts';
  import { toIntlLocaleTag } from '#lib/i18n/locale-tag.ts';
  import Section from './section.svelte';

  const buttonVariants: ButtonVariant[] = [
    'default',
    'outline',
    'secondary',
    'ghost',
    'destructive',
    'link',
    'glass'
  ];
  const textSizes: ButtonSize[] = ['xs', 'sm', 'default', 'lg'];
  const iconSizes: ButtonSize[] = ['icon-xs', 'icon-sm', 'icon', 'icon-lg'];
  const badgeVariants: BadgeVariant[] = [
    'default',
    'secondary',
    'destructive',
    'outline',
    'ghost',
    'link',
    'glass'
  ];

  const toc = [
    { id: 'glass-experiments', label: 'Glass Frosted' },
    { id: 'concerns', label: 'What to check' },
    { id: 'button', label: 'Button' },
    { id: 'badge', label: 'Badge' },
    { id: 'input', label: 'Input / Textarea' },
    { id: 'select', label: 'Select' },
    { id: 'command', label: 'Command' },
    { id: 'combobox', label: 'Combobox' },
    { id: 'calendar', label: 'Calendar' },
    { id: 'dialog', label: 'Dialog' },
    { id: 'alert-dialog', label: 'Alert Dialog' },
    { id: 'popover', label: 'Popover' },
    { id: 'tooltip', label: 'Tooltip' },
    { id: 'sheet', label: 'Sheet' },
    { id: 'drawer', label: 'Drawer' },
    { id: 'dropdown', label: 'Dropdown' },
    { id: 'card', label: 'Card' },
    { id: 'empty', label: 'Empty' },
    { id: 'chart', label: 'Chart' },
    { id: 'sonner', label: 'Toaster' },
    { id: 'pagination', label: 'Pagination' },
    { id: 'avatar', label: 'Avatar' },
    { id: 'field', label: 'Field' },
    { id: 'input-group', label: 'Input Group' },
    { id: 'button-group', label: 'Button Group' },
    { id: 'toggle', label: 'Checkbox / Switch' },
    { id: 'progress', label: 'Progress' },
    { id: 'misc', label: 'Skeleton / Spinner' },
    { id: 'icon-picker', label: 'Icon Picker' },
    { id: 'resizable', label: 'Resizable' }
  ] as const;

  let inputValue = $state('Hello');
  let textareaValue = $state('A longer note');
  let checked = $state(true);
  let indeterminate = $state(true);
  let switched = $state(true);
  let progress = $state(42);
  let selectWithoutGroup = $state('15');
  let selectWithGroup = $state('15');
  let year = $state('2026');
  let comboOpen = $state(false);
  let selectedCategory = $state<string | null>('food');
  let calendarDate = $state<DateValue>(today(getLocalTimeZone()));
  let calendarOpen = $state(false);
  let commandOpen = $state(false);
  let icon = $state<string | null>('wallet');
  let paginationPage = $state(2);
  let dropdownChecked = $state(true);
  let tablePageIndex = $state(0);
  let tablePageSize = $state(15);

  const filteredCount = 87;
  const mockTable = {
    getRowModel: () => ({
      rows: {
        length: Math.min(tablePageSize, Math.max(0, filteredCount - tablePageIndex * tablePageSize))
      }
    }),
    getFilteredRowModel: () => ({ rows: { length: filteredCount } }),
    getState: () => ({ pagination: { pageSize: tablePageSize, pageIndex: tablePageIndex } }),
    getPageCount: () => Math.ceil(filteredCount / tablePageSize),
    getCanPreviousPage: () => tablePageIndex > 0,
    getCanNextPage: () => tablePageIndex < Math.ceil(filteredCount / tablePageSize) - 1,
    setPageSize: (updater: number | ((old: number) => number)) => {
      tablePageSize = typeof updater === 'function' ? updater(tablePageSize) : updater;
    },
    setPageIndex: (updater: number | ((old: number) => number)) => {
      tablePageIndex = typeof updater === 'function' ? updater(tablePageIndex) : updater;
    },
    firstPage: () => {
      tablePageIndex = 0;
    },
    lastPage: () => {
      tablePageIndex = Math.max(0, Math.ceil(filteredCount / tablePageSize) - 1);
    },
    previousPage: () => {
      tablePageIndex = Math.max(0, tablePageIndex - 1);
    },
    nextPage: () => {
      tablePageIndex += 1;
    }
  };

  const categories = [
    { id: 'food', name: 'Food', color: '#f97316', icon: 'utensils' },
    { id: 'transport', name: 'Transport', color: '#0ea5e9', icon: 'car' },
    { id: 'home', name: 'Home', color: '#8b5cf6', icon: 'house' }
  ];

  const chartData = [
    { month: '2026-01', total: 12400 },
    { month: '2026-02', total: 9800 },
    { month: '2026-03', total: 15120 },
    { month: '2026-04', total: 11040 },
    { month: '2026-05', total: 17600 },
    { month: '2026-06', total: 14300 }
  ];

  const chartConfig = {
    total: { label: 'Expenses', color: 'var(--chart-1)' }
  } satisfies Chart.ChartConfig;

  const selectedCategoryItem = $derived(categories.find((c) => c.id === selectedCategory) ?? null);
</script>

<div class="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-6 lg:flex-row">
  <nav class="hidden w-48 shrink-0 lg:block">
    <div class="sticky top-4 space-y-1">
      <p class="px-2 pb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        UI kit
      </p>
      {#each toc as item (item.id)}
        <a
          href="#{item.id}"
          class="block rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          {item.label}
        </a>
      {/each}
    </div>
  </nav>

  <div class="min-w-0 flex-1 space-y-10">
    <header class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div class="space-y-2">
        <h1 class="text-2xl font-semibold">Component gallery</h1>
        <p class="max-w-2xl text-sm text-muted-foreground">
          All shadcn-svelte pieces used in the app, plus the spots that likely changed after the
          update. Switch theme in the sidebar, then click through overlays and toasts.
        </p>
      </div>
    </header>

    <Section
      id="glass-experiments"
      title="Эксперименты с glass-frosted"
      note="Монохромные градиенты, передающие едва заметную переливку стекла. Сравните 4 варианта бликов и светотени."
    >
      <div class="grid gap-4 sm:grid-cols-2">
        <!-- Variant 1: Ambient + Diagonal Wave (текущий glass-frosted) -->
        <div
          class="relative glass-frosted flex flex-col justify-between overflow-hidden rounded-2xl p-6"
        >
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <Badge variant="outline" class="font-mono text-xs">.glass-frosted</Badge>
              <span class="text-xs text-muted-foreground">Default (Ambient + Wave)</span>
            </div>
            <div>
              <h3 class="text-base font-semibold">Рассеянный свет + волна</h3>
              <p class="text-xs text-muted-foreground">
                Верхний мягкий радиальный отблеск (15% 0%) + диагональная интерференция под 135° с
                микро-фаской.
              </p>
            </div>
            <div class="flex items-baseline gap-2 pt-2">
              <span class="text-2xl font-bold tracking-tight">32 450 ₽</span>
              <span class="text-xs font-medium text-emerald-400">+8.4%</span>
            </div>
          </div>
          <div class="mt-6 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
            <Button size="sm" variant="outline">Действие</Button>
            <Button size="sm" variant="ghost">Детали</Button>
            <span class="ml-auto font-mono text-xs text-muted-foreground">blur-md • rim-1px</span>
          </div>
        </div>

        <!-- Variant 2: Pure Prism Wave (.glass-frosted-prism) -->
        <div
          class="glass-frosted-prism relative flex flex-col justify-between overflow-hidden rounded-2xl p-6"
        >
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <Badge variant="outline" class="font-mono text-xs">.glass-frosted-prism</Badge>
              <span class="text-xs text-muted-foreground">Prism Sheen</span>
            </div>
            <div>
              <h3 class="text-base font-semibold">Призматический диагональный перелив</h3>
              <p class="text-xs text-muted-foreground">
                Чистый диагональный градиент 135° с волнообразным изменением альфы (8% → 1.8% → 6.5%
                → 1.2% → 4.5%).
              </p>
            </div>
            <div class="flex items-baseline gap-2 pt-2">
              <span class="text-2xl font-bold tracking-tight">18 900 ₽</span>
              <span class="text-xs font-medium text-muted-foreground">Транзакции</span>
            </div>
          </div>
          <div class="mt-6 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
            <Button size="sm" variant="outline">Действие</Button>
            <Button size="sm" variant="ghost">Детали</Button>
            <span class="ml-auto font-mono text-xs text-muted-foreground">wave-135°</span>
          </div>
        </div>

        <!-- Variant 3: Silk Veil (.glass-frosted-silk) -->
        <div
          class="glass-frosted-silk relative flex flex-col justify-between overflow-hidden rounded-2xl p-6"
        >
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <Badge variant="outline" class="font-mono text-xs">.glass-frosted-silk</Badge>
              <span class="text-xs text-muted-foreground">Subtle Silk</span>
            </div>
            <div>
              <h3 class="text-base font-semibold">Шелковистая вуаль</h3>
              <p class="text-xs text-muted-foreground">
                Ультра-деликатный градиент под 120° с минимальным контрастом и деликатным свечением
                верхнего ребра.
              </p>
            </div>
            <div class="flex items-baseline gap-2 pt-2">
              <span class="text-2xl font-bold tracking-tight">124 500 ₽</span>
              <span class="text-xs font-medium text-muted-foreground">Накопления</span>
            </div>
          </div>
          <div class="mt-6 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
            <Button size="sm" variant="outline">Действие</Button>
            <Button size="sm" variant="ghost">Детали</Button>
            <span class="ml-auto font-mono text-xs text-muted-foreground">smooth-120°</span>
          </div>
        </div>

        <!-- Variant 4: Living Sheen (.glass-frosted-dynamic) -->
        <div
          class="glass-frosted-dynamic relative flex flex-col justify-between overflow-hidden rounded-2xl p-6"
        >
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <Badge variant="outline" class="font-mono text-xs">.glass-frosted-dynamic</Badge>
              <span class="text-xs text-muted-foreground">Animated Drift</span>
            </div>
            <div>
              <h3 class="text-base font-semibold">Живой дрейф света</h3>
              <p class="text-xs text-muted-foreground">
                Плавная микро-анимация (18s): световой блик едва заметно скользит по стеклу,
                создавая ощущение реальной оптики.
              </p>
            </div>
            <div class="flex items-baseline gap-2 pt-2">
              <span class="text-2xl font-bold tracking-tight">9 840 ₽</span>
              <span class="text-xs font-medium text-indigo-400">Инвестиции</span>
            </div>
          </div>
          <div class="mt-6 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
            <Button size="sm" variant="outline">Действие</Button>
            <Button size="sm" variant="ghost">Детали</Button>
            <span class="ml-auto font-mono text-xs text-muted-foreground">18s drift</span>
          </div>
        </div>
      </div>
    </Section>

    <Section
      id="concerns"
      title="What to check first"
      concern
      note="These are the regressions from the shadcn update, not a full visual QA list."
    >
      <ul class="grid gap-2 text-sm sm:grid-cols-2">
        <li class="rounded-lg border bg-card p-3">
          <a href="#sonner" class="font-medium hover:underline">Toaster vs theme</a>
          <p class="text-muted-foreground">
            Toggle dark/light/system, then fire toasts. Colored toasts follow our theme store.
          </p>
        </li>
        <li class="rounded-lg border bg-card p-3">
          <a href="#combobox" class="font-medium hover:underline">Command.Item checks</a>
          <p class="text-muted-foreground">
            Check should appear only on the selected item, aligned to the right.
          </p>
        </li>
        <li class="rounded-lg border bg-card p-3">
          <a href="#select" class="font-medium hover:underline">Select padding</a>
          <p class="text-muted-foreground">
            Without Group vs with Group. Viewport should keep p-1 either way.
          </p>
        </li>
        <li class="rounded-lg border bg-card p-3">
          <a href="#chart" class="font-medium hover:underline">Chart tooltip</a>
          <p class="text-muted-foreground">
            Hover the area. Analytics still reads payload[0].payload.month.
          </p>
        </li>
        <li class="rounded-lg border bg-card p-3">
          <a href="#alert-dialog" class="font-medium hover:underline">Alert width</a>
          <p class="text-muted-foreground">Default is sm:max-w-lg, rounded-lg, p-6.</p>
        </li>
        <li class="rounded-lg border bg-card p-3">
          <a href="#dialog" class="font-medium hover:underline">Dialog footer bar</a>
          <p class="text-muted-foreground">Footer is a simple button row, no muted bar.</p>
        </li>
        <li class="rounded-lg border bg-card p-3">
          <a href="#card" class="font-medium hover:underline">Card overflow + footer</a>
          <p class="text-muted-foreground">Root is rounded-xl with py-6. Footer is a simple row.</p>
        </li>
        <li class="rounded-lg border bg-card p-3">
          <a href="#button" class="font-medium hover:underline">Button density</a>
          <p class="text-muted-foreground">
            Default is h-9 rounded-md. Destructive is a tint, not a solid fill. icon is size-9.
          </p>
        </li>
        <li class="rounded-lg border bg-card p-3">
          <a href="#tooltip" class="font-medium hover:underline">Tooltip delay</a>
          <p class="text-muted-foreground">
            Sidebar.Provider wraps the app with delayDuration=0, so these appear immediately.
          </p>
        </li>
        <li class="rounded-lg border bg-card p-3">
          <a href="#calendar" class="font-medium hover:underline">Calendar hover</a>
          <p class="text-muted-foreground">
            Selected day uses hover:text-foreground on a primary background.
          </p>
        </li>
        <li class="rounded-lg border bg-card p-3">
          <a href="#sheet" class="font-medium hover:underline">Sheet close</a>
          <p class="text-muted-foreground">
            Mobile sidebar hides close with CSS on a direct button child. Compare default vs
            showCloseButton=false.
          </p>
        </li>
        <li class="rounded-lg border bg-card p-3">
          <span class="font-medium">Sidebar width</span>
          <p class="text-muted-foreground">Live sidebar is 19rem.</p>
        </li>
      </ul>
    </Section>

    <Section
      id="button"
      title="Button"
      concern
      note="Every variant × size, including the 'glass' frosted variant."
    >
      <div class="space-y-4">
        {#each buttonVariants as variant (variant)}
          <div class="space-y-2">
            <p class="text-xs text-muted-foreground">{variant}</p>
            <div class="flex flex-wrap items-center gap-2">
              {#each textSizes as size (size)}
                <Button {variant} {size}>{size}</Button>
              {/each}
              {#each iconSizes as size (size)}
                <Button {variant} {size} aria-label={size}><Plus /></Button>
              {/each}
              <Button {variant} disabled>disabled</Button>
            </div>
          </div>
        {/each}
        <div class="flex flex-wrap gap-2">
          <Button href="/ui">as link</Button>
          <Button variant="outline" href="/ui">outline link</Button>
          <Button variant="glass" href="/ui">glass link</Button>
        </div>
      </div>
    </Section>

    <Section id="badge" title="Badge" note="New ghost/link variants. Destructive is a tint.">
      <div class="flex flex-wrap items-center gap-2">
        {#each badgeVariants as variant (variant)}
          <Badge {variant}>{variant}</Badge>
        {/each}
        <Badge href="/ui">as link</Badge>
      </div>
    </Section>

    <Section id="input" title="Input / Textarea" note="Default height is h-8. Invalid ring too.">
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="space-y-2">
          <Label for="ui-input">Default</Label>
          <Input id="ui-input" bind:value={inputValue} placeholder="Type here" />
        </div>
        <div class="space-y-2">
          <Label for="ui-input-invalid">Invalid</Label>
          <Input id="ui-input-invalid" aria-invalid="true" value="oops" />
        </div>
        <div class="space-y-2">
          <Label for="ui-input-disabled">Disabled</Label>
          <Input id="ui-input-disabled" disabled value="can't edit" />
        </div>
        <div class="space-y-2">
          <Label for="ui-file">File</Label>
          <Input id="ui-file" type="file" />
        </div>
        <div class="space-y-2 sm:col-span-2">
          <Label for="ui-textarea">Textarea</Label>
          <Textarea id="ui-textarea" bind:value={textareaValue} />
        </div>
      </div>
    </Section>

    <Section
      id="select"
      title="Select"
      concern
      note="Left: how the app uses it (no Group). Right: with Group, where padding now lives."
    >
      <div class="grid gap-6 sm:grid-cols-2">
        <div class="space-y-2">
          <p class="text-xs text-muted-foreground">Without Select.Group</p>
          <Select.Root type="single" bind:value={selectWithoutGroup}>
            <Select.Trigger class="w-40" size="sm">{selectWithoutGroup}</Select.Trigger>
            <Select.Content>
              {#each [10, 15, 25, 50] as size (size)}
                <Select.Item value={String(size)} label={String(size)}>{size}</Select.Item>
              {/each}
            </Select.Content>
          </Select.Root>
        </div>
        <div class="space-y-2">
          <p class="text-xs text-muted-foreground">With Select.Group</p>
          <Select.Root type="single" bind:value={selectWithGroup}>
            <Select.Trigger class="w-40" size="sm">{selectWithGroup}</Select.Trigger>
            <Select.Content>
              <Select.Group>
                <Select.Label>Page size</Select.Label>
                {#each [10, 15, 25, 50] as size (size)}
                  <Select.Item value={String(size)} label={String(size)}>{size}</Select.Item>
                {/each}
              </Select.Group>
            </Select.Content>
          </Select.Root>
        </div>
        <div class="space-y-2">
          <p class="text-xs text-muted-foreground">Default trigger size</p>
          <Select.Root type="single" bind:value={year}>
            <Select.Trigger class="w-28">{year}</Select.Trigger>
            <Select.Content>
              <Select.Group>
                {#each ['2024', '2025', '2026'] as y (y)}
                  <Select.Item value={y} label={y}>{y}</Select.Item>
                {/each}
              </Select.Group>
            </Select.Content>
          </Select.Root>
        </div>
      </div>
    </Section>

    <Section
      id="command"
      title="Command"
      concern
      note="New items always append a CheckIcon (opacity-0 unless data-checked). Search icon moved into InputGroup."
    >
      <div class="grid gap-4 md:grid-cols-2">
        <Command.Root class="rounded-xl border">
          <Command.Input placeholder="Search…" />
          <Command.List>
            <Command.Empty>No results</Command.Empty>
            <Command.Group heading="Suggestions">
              <Command.Item value="calendar">Calendar</Command.Item>
              <Command.Item value="search">
                Search
                <Command.Shortcut>⌘K</Command.Shortcut>
              </Command.Item>
              <Command.Item value="disabled" disabled>Disabled</Command.Item>
            </Command.Group>
          </Command.List>
        </Command.Root>
        <div class="space-y-2">
          <Button variant="outline" onclick={() => (commandOpen = true)}>
            Open Command.Dialog
          </Button>
          <Command.Dialog bind:open={commandOpen}>
            <Command.Input placeholder="Type a command…" />
            <Command.List>
              <Command.Empty>Nothing found</Command.Empty>
              <Command.Group heading="Pages">
                <Command.Item value="home">Home</Command.Item>
                <Command.Item value="transactions">Transactions</Command.Item>
              </Command.Group>
            </Command.List>
          </Command.Dialog>
          <p class="text-xs text-muted-foreground">
            Dialog header is visually hidden. Close button is off by default.
          </p>
        </div>
      </div>
    </Section>

    <Section
      id="combobox"
      title="Combobox"
      concern
      note="Left copies the app (own Check + justify-between). Right is Command.Item without a built-in check."
    >
      <div class="grid gap-4 md:grid-cols-2">
        <Combobox.Root bind:open={comboOpen}>
          <Combobox.Trigger>
            {#snippet children({ props })}
              <Button variant="outline" class="w-full justify-between" {...props}>
                {#if selectedCategoryItem}
                  <span class="flex items-center gap-2">
                    <span style="color: {selectedCategoryItem.color}">
                      <IconDisplay name={selectedCategoryItem.icon} class="text-inherit" />
                    </span>
                    {selectedCategoryItem.name}
                  </span>
                {:else}
                  <span class="text-muted-foreground">Pick a category</span>
                {/if}
                <ChevronsUpDown class="opacity-50" />
              </Button>
            {/snippet}
          </Combobox.Trigger>
          <Combobox.Content class="w-[var(--bits-popover-anchor-width)] p-0">
            <Command.Root>
              <Command.Input placeholder="Search categories" />
              <Command.List>
                <Command.Empty>No categories</Command.Empty>
                <Command.Group>
                  {#each categories as cat (cat.id)}
                    <Command.Item
                      value={cat.name}
                      onSelect={() => {
                        selectedCategory = cat.id;
                        comboOpen = false;
                      }}
                      class="flex items-center justify-between"
                    >
                      <span class="flex items-center gap-2">
                        <span style="color: {cat.color}">
                          <IconDisplay name={cat.icon} class="text-inherit" />
                        </span>
                        {cat.name}
                      </span>
                      <Check
                        class={cn(
                          'size-4 shrink-0',
                          selectedCategory !== cat.id && 'text-transparent'
                        )}
                      />
                    </Command.Item>
                  {/each}
                </Command.Group>
              </Command.List>
            </Command.Root>
          </Combobox.Content>
        </Combobox.Root>

        <Command.Root class="rounded-xl border">
          <Command.Input placeholder="Built-in check only" />
          <Command.List>
            <Command.Group>
              {#each categories as cat (cat.id)}
                <Command.Item
                  value={cat.name}
                  data-checked={selectedCategory === cat.id ? 'true' : undefined}
                >
                  {cat.name}
                </Command.Item>
              {/each}
            </Command.Group>
          </Command.List>
        </Command.Root>
      </div>
    </Section>

    <Section
      id="calendar"
      title="Calendar"
      concern
      note="Select a day, then hover it. Caption dropdowns + popover origin animation."
    >
      <div class="flex flex-wrap gap-6">
        <Calendar
          type="single"
          locale={toIntlLocaleTag($locale)}
          bind:value={calendarDate}
          captionLayout="dropdown"
          class="rounded-xl border"
        />
        <Popover.Root bind:open={calendarOpen}>
          <Popover.Trigger>
            {#snippet child({ props })}
              <Button variant="outline" class="justify-start" {...props}>
                <CalendarIcon />
                {calendarDate.toString()}
              </Button>
            {/snippet}
          </Popover.Trigger>
          <Popover.Content class="w-auto p-0" align="start">
            <Calendar
              type="single"
              locale={toIntlLocaleTag($locale)}
              bind:value={calendarDate}
              captionLayout="dropdown"
            />
          </Popover.Content>
        </Popover.Root>
      </div>
    </Section>

    <Section
      id="dialog"
      title="Dialog"
      concern
      note="Default content is sm:max-w-sm. Forms override with sm:max-w-md. Footer is now a muted bar."
    >
      <div class="flex flex-wrap gap-2">
        <Dialog.Root>
          <Dialog.Trigger>
            {#snippet child({ props })}
              <Button variant="outline" {...props}>Default width</Button>
            {/snippet}
          </Dialog.Trigger>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Default dialog</Dialog.Title>
              <Dialog.Description>
                This uses the new sm:max-w-sm and a close X in the corner.
              </Dialog.Description>
            </Dialog.Header>
            <Input placeholder="Amount" />
            <Dialog.Footer>
              <Button variant="outline">Cancel</Button>
              <Button>Save</Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Root>

        <Dialog.Root>
          <Dialog.Trigger>
            {#snippet child({ props })}
              <Button variant="outline" {...props}>Form width (sm:max-w-md)</Button>
            {/snippet}
          </Dialog.Trigger>
          <Dialog.Content class="sm:max-w-md">
            <Dialog.Header>
              <Dialog.Title>Add expense</Dialog.Title>
              <Dialog.Description>Same override as transaction-form.</Dialog.Description>
            </Dialog.Header>
            <div class="space-y-2">
              <Input placeholder="Amount" />
              <Textarea placeholder="Description" />
            </div>
            <Dialog.Footer class="gap-2">
              <Button variant="outline">Cancel</Button>
              <Button>Save</Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Root>

        <Dialog.Root>
          <Dialog.Trigger>
            {#snippet child({ props })}
              <Button variant="outline" {...props}>Footer Close button</Button>
            {/snippet}
          </Dialog.Trigger>
          <Dialog.Content showCloseButton={false}>
            <Dialog.Header>
              <Dialog.Title>Footer showCloseButton</Dialog.Title>
              <Dialog.Description>Adds an English “Close” in the footer.</Dialog.Description>
            </Dialog.Header>
            <Dialog.Footer showCloseButton>
              <Button>Save</Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Root>
      </div>
    </Section>

    <Section
      id="alert-dialog"
      title="Alert Dialog"
      concern
      note="Default size is max-w-xs / sm:max-w-sm. Action/Cancel defaults changed. Header is centered."
    >
      <div class="flex flex-wrap gap-2">
        <AlertDialog.Root>
          <AlertDialog.Trigger>
            {#snippet child({ props })}
              <Button variant="outline" {...props}>Default</Button>
            {/snippet}
          </AlertDialog.Trigger>
          <AlertDialog.Content>
            <AlertDialog.Header>
              <AlertDialog.Title>Delete transaction?</AlertDialog.Title>
              <AlertDialog.Description>
                This will permanently delete 1 250,00 ₽ "Weekly groceries at the market".
              </AlertDialog.Description>
            </AlertDialog.Header>
            <AlertDialog.Footer>
              <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
              <AlertDialog.Action>Delete</AlertDialog.Action>
            </AlertDialog.Footer>
          </AlertDialog.Content>
        </AlertDialog.Root>

        <AlertDialog.Root>
          <AlertDialog.Trigger>
            {#snippet child({ props })}
              <Button variant="outline" {...props}>size=sm + Media</Button>
            {/snippet}
          </AlertDialog.Trigger>
          <AlertDialog.Content size="sm">
            <AlertDialog.Header>
              <AlertDialog.Media>
                <TriangleAlert />
              </AlertDialog.Media>
              <AlertDialog.Title>Sign out</AlertDialog.Title>
              <AlertDialog.Description>
                You will need to log in again to see your expenses.
              </AlertDialog.Description>
            </AlertDialog.Header>
            <AlertDialog.Footer>
              <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
              <AlertDialog.Action>Sign out</AlertDialog.Action>
            </AlertDialog.Footer>
          </AlertDialog.Content>
        </AlertDialog.Root>

        <AlertDialog.Root>
          <AlertDialog.Trigger>
            {#snippet child({ props })}
              <Button variant="destructive" {...props}>App delete styling</Button>
            {/snippet}
          </AlertDialog.Trigger>
          <AlertDialog.Content>
            <AlertDialog.Header>
              <AlertDialog.Title>Delete category “Food”?</AlertDialog.Title>
              <AlertDialog.Description>
                Transactions in this category will become uncategorized.
              </AlertDialog.Description>
            </AlertDialog.Header>
            <AlertDialog.Footer>
              <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
              <AlertDialog.Action class="gap-2">
                <Spinner />
                Deleting…
              </AlertDialog.Action>
            </AlertDialog.Footer>
          </AlertDialog.Content>
        </AlertDialog.Root>
      </div>
    </Section>

    <Section
      id="popover"
      title="Popover"
      note="New default is p-2.5 + flex-col gap. Origin CSS var may not match bits-ui."
    >
      <Popover.Root>
        <Popover.Trigger>
          {#snippet child({ props })}
            <Button variant="outline" {...props}>Open popover</Button>
          {/snippet}
        </Popover.Trigger>
        <Popover.Content>
          <Popover.Header>
            <Popover.Title>Popover title</Popover.Title>
            <Popover.Description>Default padding and ring, no old border.</Popover.Description>
          </Popover.Header>
          <Button size="sm">Action</Button>
        </Popover.Content>
      </Popover.Root>
    </Section>

    <Section
      id="tooltip"
      title="Tooltip"
      concern
      note="Should appear instantly because Sidebar.Provider sets delayDuration=0 for the whole app."
    >
      <div class="flex flex-wrap gap-3">
        <Tooltip.Root>
          <Tooltip.Trigger>
            {#snippet child({ props })}
              <Button variant="outline" {...props}>Hover me</Button>
            {/snippet}
          </Tooltip.Trigger>
          <Tooltip.Content>Instant? Root layout wanted 200ms.</Tooltip.Content>
        </Tooltip.Root>
        <Tooltip.Root>
          <Tooltip.Trigger>
            {#snippet child({ props })}
              <Button variant="ghost" size="icon" {...props}><Plus /></Button>
            {/snippet}
          </Tooltip.Trigger>
          <Tooltip.Content side="bottom">Icon tooltip</Tooltip.Content>
        </Tooltip.Root>
      </div>
    </Section>

    <Section
      id="sheet"
      title="Sheet"
      concern
      note="Default now always renders a close Button. Sidebar currently hides it with CSS."
    >
      <div class="flex flex-wrap gap-2">
        <Sheet.Root>
          <Sheet.Trigger>
            {#snippet child({ props })}
              <Button variant="outline" {...props}>Default (close on)</Button>
            {/snippet}
          </Sheet.Trigger>
          <Sheet.Content>
            <Sheet.Header>
              <Sheet.Title>Sheet</Sheet.Title>
              <Sheet.Description>Close X should be visible (top-right).</Sheet.Description>
            </Sheet.Header>
            <p class="text-sm">Side default is right.</p>
          </Sheet.Content>
        </Sheet.Root>
        <Sheet.Root>
          <Sheet.Trigger>
            {#snippet child({ props })}
              <Button variant="outline" {...props}>showCloseButton=false</Button>
            {/snippet}
          </Sheet.Trigger>
          <Sheet.Content side="left" showCloseButton={false}>
            <Sheet.Header>
              <Sheet.Title>Like mobile sidebar</Sheet.Title>
              <Sheet.Description>No close control unless CSS hides it.</Sheet.Description>
            </Sheet.Header>
          </Sheet.Content>
        </Sheet.Root>
      </div>
    </Section>

    <Section
      id="drawer"
      title="Drawer"
      note="Used by mobile combobox. Overlay is now more transparent."
    >
      <Drawer.Root>
        <Drawer.Trigger>
          {#snippet child({ props })}
            <Button variant="outline" {...props}>Open drawer</Button>
          {/snippet}
        </Drawer.Trigger>
        <Drawer.Content>
          <Drawer.Header>
            <Drawer.Title>Mobile combobox surface</Drawer.Title>
            <Drawer.Description>Handle is thinner (h-1).</Drawer.Description>
          </Drawer.Header>
          <div class="p-4">
            <Input placeholder="Search" />
          </div>
        </Drawer.Content>
      </Drawer.Root>
    </Section>

    <Section id="dropdown" title="Dropdown menu">
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          {#snippet child({ props })}
            <Button variant="outline" {...props}>Open menu</Button>
          {/snippet}
        </DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Group>
            <DropdownMenu.Label>Account</DropdownMenu.Label>
            <DropdownMenu.Item>
              Profile
              <DropdownMenu.Shortcut>⇧⌘P</DropdownMenu.Shortcut>
            </DropdownMenu.Item>
            <DropdownMenu.CheckboxItem bind:checked={dropdownChecked}>
              Show sidebar
            </DropdownMenu.CheckboxItem>
          </DropdownMenu.Group>
          <DropdownMenu.Separator />
          <DropdownMenu.Item variant="destructive">Delete</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    </Section>

    <Section
      id="card"
      title="Card"
      concern
      note="Footer always has border-t + muted fill. Root overflow-hidden can clip overflowing children."
    >
      <div class="grid gap-4 md:grid-cols-2">
        <Card.Root>
          <Card.Header>
            <Card.Title>Default card</Card.Title>
            <Card.Description>New --card-spacing and ring instead of shadow.</Card.Description>
            <Card.Action>
              <Button size="sm" variant="outline">Action</Button>
            </Card.Action>
          </Card.Header>
          <Card.Content>Body uses px-(--card-spacing).</Card.Content>
          <Card.Footer>
            <Button size="sm" variant="outline">Cancel</Button>
            <Button size="sm" class="ms-auto">Save</Button>
          </Card.Footer>
        </Card.Root>
        <Card.Root size="sm">
          <Card.Header>
            <Card.Title>size=sm</Card.Title>
            <Card.Description>Tighter spacing.</Card.Description>
          </Card.Header>
          <Card.Content>Used nowhere in the app yet.</Card.Content>
        </Card.Root>
        <Card.Root>
          <Card.Header>
            <Card.Title>overflow-hidden</Card.Title>
            <Card.Description>The badge is position:absolute and should clip.</Card.Description>
          </Card.Header>
          <Card.Content class="relative h-20">
            <Badge class="absolute -top-3 -right-3">clipped?</Badge>
            <p class="text-sm">If you see this badge fully, overflow is not clipping.</p>
          </Card.Content>
        </Card.Root>
      </div>
    </Section>

    <Section id="empty" title="Empty">
      <Empty.Root class="border-2 border-dashed">
        <Empty.Media variant="icon">
          <Wallet />
        </Empty.Media>
        <Empty.Header>
          <Empty.Title>No transactions yet</Empty.Title>
          <Empty.Description>Add the first expense to see it here.</Empty.Description>
        </Empty.Header>
        <Empty.Content>
          <Button size="sm"><Plus />Add expense</Button>
        </Empty.Content>
      </Empty.Root>
    </Section>

    <Section
      id="chart"
      title="Chart tooltip"
      concern
      note="Left: default tooltip. Right: analytics formatter that still reads payload[0].payload.month."
    >
      <div class="grid gap-6 md:grid-cols-2">
        <Chart.Container config={chartConfig} class="min-h-56 w-full">
          <BarChart
            data={chartData}
            x="month"
            axis="x"
            series={[{ key: 'total', label: 'Expenses', color: 'var(--chart-1)' }]}
          >
            {#snippet tooltip()}
              <Chart.Tooltip />
            {/snippet}
          </BarChart>
        </Chart.Container>
        <Chart.Container config={chartConfig} class="min-h-56 w-full">
          <BarChart
            data={chartData}
            x="month"
            axis="x"
            series={[{ key: 'total', label: 'Expenses', color: 'var(--chart-1)' }]}
          >
            {#snippet tooltip()}
              <Chart.Tooltip
                labelKey="month"
                labelFormatter={(value, payload) => {
                  const first = payload?.[0] as
                    { payload?: { month?: unknown; payload?: { month?: unknown } } } | undefined;
                  const month = first?.payload?.month ?? first?.payload?.payload?.month ?? value;
                  return month != null ? String(month) : '';
                }}
              />
            {/snippet}
          </BarChart>
        </Chart.Container>
      </div>
    </Section>

    <Section
      id="sonner"
      title="Toaster"
      concern
      note="Switch theme in the sidebar, then click these. If toast chrome stays light in dark mode, mode-watcher is the bug."
    >
      <div class="flex flex-wrap gap-2">
        <Button size="sm" onclick={() => toast('Default toast')}>Default</Button>
        <Button size="sm" onclick={() => toast.success('Saved')}>Success</Button>
        <Button size="sm" onclick={() => toast.error('Failed to delete')}>Error</Button>
        <Button size="sm" onclick={() => toast.info('FYI')}>Info</Button>
        <Button size="sm" onclick={() => toast.warning('Careful')}>Warning</Button>
        <Button size="sm" onclick={() => toast.loading('Signing out…', { duration: 4000 })}>
          Loading
        </Button>
      </div>
    </Section>

    <Section
      id="pagination"
      title="Pagination"
      note="New Previous/Next vs table pagination we actually use."
    >
      <Pagination.Root count={100} perPage={10} bind:page={paginationPage}>
        {#snippet children({ pages, currentPage })}
          <Pagination.Content>
            <Pagination.Item>
              <Pagination.Previous />
            </Pagination.Item>
            {#each pages as p (p.key)}
              <Pagination.Item>
                {#if p.type === 'ellipsis'}
                  <Pagination.Ellipsis />
                {:else}
                  <Pagination.Link page={p} isActive={currentPage === p.value}>
                    {p.value}
                  </Pagination.Link>
                {/if}
              </Pagination.Item>
            {/each}
            <Pagination.Item>
              <Pagination.Next />
            </Pagination.Item>
          </Pagination.Content>
        {/snippet}
      </Pagination.Root>
      <Card.Root>
        <Card.Header>
          <Card.Title class="text-base">TablePagination</Card.Title>
          <Card.Description>
            Select inside this one has no Group — same as the app.
          </Card.Description>
        </Card.Header>
        <Card.Content class="[&&]:p-0">
          <TablePagination table={mockTable} itemLabel="rows" />
        </Card.Content>
      </Card.Root>
    </Section>

    <Section id="avatar" title="Avatar" note="New Group / Badge / sizes.">
      <div class="flex flex-wrap items-center gap-6">
        {#each ['sm', 'default', 'lg'] as size (size)}
          <Avatar.Root size={size as 'sm' | 'default' | 'lg'}>
            <Avatar.Fallback>WN</Avatar.Fallback>
            <Avatar.Badge />
          </Avatar.Root>
        {/each}
        <Avatar.Group>
          <Avatar.Root>
            <Avatar.Fallback>A</Avatar.Fallback>
          </Avatar.Root>
          <Avatar.Root>
            <Avatar.Fallback>B</Avatar.Fallback>
          </Avatar.Root>
          <Avatar.Root>
            <Avatar.Fallback>C</Avatar.Fallback>
          </Avatar.Root>
          <Avatar.GroupCount>+3</Avatar.GroupCount>
        </Avatar.Group>
      </div>
    </Section>

    <Section id="field" title="Field">
      <Field.Group>
        <Field.Field>
          <Field.Label>Amount</Field.Label>
          <Field.Content>
            <Input placeholder="0.00" />
            <Field.Description>In kopecks or major units — just a layout check.</Field.Description>
          </Field.Content>
        </Field.Field>
        <Field.Separator />
        <Field.Field orientation="horizontal">
          <Field.Label>Notifications</Field.Label>
          <Switch bind:checked={switched} />
        </Field.Field>
        <Field.Field>
          <Field.Label>Broken field</Field.Label>
          <Input aria-invalid="true" value="" />
          <Field.Error errors={[{ message: 'Required' }, { message: 'Must be a number' }]} />
        </Field.Field>
      </Field.Group>
    </Section>

    <Section
      id="input-group"
      title="Input Group"
      note="Command search now uses this. Addon default is inline-start."
    >
      <div class="grid gap-3 sm:grid-cols-2">
        <InputGroup.Root>
          <InputGroup.Addon>
            <Search />
          </InputGroup.Addon>
          <InputGroup.Input placeholder="Search" />
        </InputGroup.Root>
        <InputGroup.Root>
          <InputGroup.Input placeholder="Amount" />
          <InputGroup.Addon align="inline-end">
            <InputGroup.Text>₽</InputGroup.Text>
          </InputGroup.Addon>
        </InputGroup.Root>
        <InputGroup.Root>
          <InputGroup.Input placeholder="With button" />
          <InputGroup.Addon align="inline-end">
            <InputGroup.Button size="icon-xs"><Plus /></InputGroup.Button>
          </InputGroup.Addon>
        </InputGroup.Root>
      </div>
    </Section>

    <Section id="button-group" title="Button Group">
      <ButtonGroup.Root>
        <Button variant="outline">Left</Button>
        <Button variant="outline">Middle</Button>
        <Button variant="outline">Right</Button>
      </ButtonGroup.Root>
    </Section>

    <Section
      id="toggle"
      title="Checkbox / Switch"
      note="Switch has size sm/default. Thumb still uses data-checked."
    >
      <div class="flex flex-wrap items-center gap-6">
        <label class="flex items-center gap-2 text-sm">
          <Checkbox bind:checked />
          Checked
        </label>
        <label class="flex items-center gap-2 text-sm">
          <Checkbox bind:indeterminate />
          Indeterminate
        </label>
        <label class="flex items-center gap-2 text-sm">
          <Checkbox disabled checked />
          Disabled
        </label>
        <label class="flex items-center gap-2 text-sm">
          <Switch bind:checked={switched} />
          default
        </label>
        <label class="flex items-center gap-2 text-sm">
          <Switch size="sm" bind:checked={switched} />
          sm
        </label>
      </div>
    </Section>

    <Section id="progress" title="Progress" note="Track is now h-1 / bg-muted.">
      <Progress value={progress} class="w-full" />
      <div class="flex gap-2">
        <Button size="xs" variant="outline" onclick={() => (progress = Math.max(0, progress - 10))}>
          -10
        </Button>
        <Button
          size="xs"
          variant="outline"
          onclick={() => (progress = Math.min(100, progress + 10))}
        >
          +10
        </Button>
      </div>
    </Section>

    <Section id="misc" title="Skeleton / Spinner / Separator">
      <div class="flex flex-wrap items-center gap-4">
        <Skeleton variant="glass" class="h-8 w-40" />
        <Skeleton variant="glass" class="h-8 w-40" />
        <Skeleton variant="glass" class="size-8 rounded-full" />
        <Spinner />
        <Spinner class="size-6" />
      </div>
      <Separator />
      <p class="text-sm text-muted-foreground">Content below a separator.</p>
    </Section>

    <Section id="icon-picker" title="Icon Picker">
      <div class="flex items-center gap-3">
        <IconPicker bind:value={icon} />
        <span class="flex items-center gap-2 text-sm text-muted-foreground">
          <IconDisplay name={icon ?? undefined} />
          {icon ?? 'none'}
        </span>
      </div>
    </Section>

    <Section id="resizable" title="Resizable">
      <Resizable.PaneGroup direction="horizontal" class="min-h-40 rounded-xl border">
        <Resizable.Pane defaultSize={50} class="p-4 text-sm">Left</Resizable.Pane>
        <Resizable.Handle withHandle />
        <Resizable.Pane defaultSize={50} class="p-4 text-sm">Right</Resizable.Pane>
      </Resizable.PaneGroup>
    </Section>
  </div>
</div>
