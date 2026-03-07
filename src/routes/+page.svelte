<script lang="ts">
  import * as Card from '$lib/components/ui/card/index.js';
  import { Button } from '$lib/components/ui/button/index.js';
  import { Badge } from '$lib/components/ui/badge/index.js';
  import { Input } from '$lib/components/ui/input/index.js';
  import { Checkbox } from '$lib/components/ui/checkbox/index.js';
  import { Switch } from '$lib/components/ui/switch/index.js';
  import { Label } from '$lib/components/ui/label/index.js';
  import { Textarea } from '$lib/components/ui/textarea/index.js';
  import * as Popover from '$lib/components/ui/popover/index.js';
  import * as Empty from '$lib/components/ui/empty/index.js';
  import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
  import * as AlertDialog from '$lib/components/ui/alert-dialog/index.js';
  import * as Dialog from '$lib/components/ui/dialog/index.js';
  import * as Sheet from '$lib/components/ui/sheet/index.js';
  import * as Select from '$lib/components/ui/select/index.js';
  import * as InputGroup from '$lib/components/ui/input-group/index.js';
  import * as Combobox from '$lib/components/ui/combobox/index.js';
  import * as Command from '$lib/components/ui/command/index.js';
  import { IconPicker, IconDisplay } from '$lib/components/ui/icon-picker/index.js';
  import ThemeSwitch from '$lib/components/theme/theme-switch.svelte';
  import ExampleChart from '$lib/components/example-chart.svelte';
  import {
    Plus,
    Wallet,
    User,
    LogOut,
    Mail,
    UserPlus,
    Check,
    ChevronsUpDown
  } from '@lucide/svelte';
  import Calendar from '$lib/components/ui/calendar/calendar.svelte';
  import { cn } from '$lib/utils.js';

  let checked = $state(true);
  let switchChecked = $state(true);

  const fruits = [
    { value: 'apple', label: 'Apple' },
    { value: 'banana', label: 'Banana' },
    { value: 'blueberry', label: 'Blueberry' },
    { value: 'grapes', label: 'Grapes' },
    { value: 'pineapple', label: 'Pineapple' }
  ];

  // Combobox state
  let comboboxOpen = $state(false);
  let selectedFruit = $state('');

  // Icon picker state
  let selectedIcon = $state<string | null>(null);

  const selectedFruitLabel = $derived(fruits.find((f) => f.value === selectedFruit)?.label);

  // Database test state
  let testing = $state(false);
  let result = $state<{
    success: boolean;
    message: string;
    data?: { currentTime?: string; pgVersion?: string };
    error?: string;
  } | null>(null);

  async function testDatabase() {
    testing = true;
    result = null;
    try {
      const response = await fetch('/api/db/test');
      result = await response.json();
    } catch (error) {
      result = {
        success: false,
        message: 'Failed to connect to API',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    } finally {
      testing = false;
    }
  }
</script>

<div class="container mx-auto space-y-12 p-8">
  <header class="flex items-center justify-between space-y-2">
    <div class="flex items-center gap-4">
      <div>
        <h1 class="text-4xl font-bold tracking-tight">UI Components Showcase</h1>
        <p class="text-lg text-muted-foreground">
          A collection of components and their variants to evaluate the theme and colors.
        </p>
      </div>
    </div>
    <ThemeSwitch />
  </header>

  <!-- Overlays Section -->
  <section class="space-y-6">
    <h2 class="border-b pb-2 text-2xl font-semibold">Overlays (Dialogs, Sheets, Alerts)</h2>
    <div class="flex flex-wrap gap-4">
      <!-- Dialog -->
      <Dialog.Root>
        <Dialog.Trigger>
          {#snippet child({ props })}
            <Button variant="outline" {...props}>Open Dialog</Button>
          {/snippet}
        </Dialog.Trigger>
        <Dialog.Content class="sm:max-w-[425px]">
          <Dialog.Header>
            <Dialog.Title>Edit profile</Dialog.Title>
            <Dialog.Description>
              Make changes to your profile here. Click save when you're done.
            </Dialog.Description>
          </Dialog.Header>
          <div class="grid gap-4 py-4">
            <div class="grid grid-cols-4 items-center gap-4">
              <Label for="name" class="text-right">Name</Label>
              <Input id="name" value="Pedro Duarte" class="col-span-3" />
            </div>
            <div class="grid grid-cols-4 items-center gap-4">
              <Label for="username" class="text-right">Username</Label>
              <Input id="username" value="@peduarte" class="col-span-3" />
            </div>
          </div>
          <Dialog.Footer>
            <Button type="submit">Save changes</Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Root>

      <!-- Alert Dialog -->
      <AlertDialog.Root>
        <AlertDialog.Trigger>
          {#snippet child({ props })}
            <Button variant="destructive" {...props}>Open Alert</Button>
          {/snippet}
        </AlertDialog.Trigger>
        <AlertDialog.Content>
          <AlertDialog.Header>
            <AlertDialog.Title>Are you absolutely sure?</AlertDialog.Title>
            <AlertDialog.Description>
              This action cannot be undone. This will permanently delete your account and remove
              your data from our servers.
            </AlertDialog.Description>
          </AlertDialog.Header>
          <AlertDialog.Footer>
            <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
            <AlertDialog.Action>Continue</AlertDialog.Action>
          </AlertDialog.Footer>
        </AlertDialog.Content>
      </AlertDialog.Root>

      <!-- Sheet -->
      <Sheet.Root>
        <Sheet.Trigger>
          {#snippet child({ props })}
            <Button variant="outline" {...props}>Open Sheet</Button>
          {/snippet}
        </Sheet.Trigger>
        <Sheet.Content side="right">
          <Sheet.Header>
            <Sheet.Title>Edit profile</Sheet.Title>
            <Sheet.Description>
              Make changes to your profile here. Click save when you're done.
            </Sheet.Description>
          </Sheet.Header>
          <div class="grid gap-4 py-4">
            <div class="grid grid-cols-4 items-center gap-4">
              <Label for="name" class="text-right">Name</Label>
              <Input id="name" value="Pedro Duarte" class="col-span-3" />
            </div>
          </div>
          <Sheet.Footer>
            <Sheet.Close>
              {#snippet child({ props })}
                <Button type="submit" {...props}>Save changes</Button>
              {/snippet}
            </Sheet.Close>
          </Sheet.Footer>
        </Sheet.Content>
      </Sheet.Root>
    </div>
  </section>

  <section>
    <Calendar
      type="single"
      //   bind:value
      fixedWeeks
      class="rounded-md border shadow-sm"
      captionLayout="dropdown"
    />
  </section>

  <section class="space-y-6">
    <h2 class="border-b pb-2 text-2xl font-semibold">Buttons</h2>
    <div class="flex flex-wrap gap-4">
      <div class="space-y-2">
        <p class="text-sm font-medium">Variants</p>
        <div class="flex flex-wrap gap-2">
          <Badge variant="default">Default</Badge>
          <Badge variant="secondary">Secondary</Badge>
          <Badge variant="outline">Outline</Badge>
          <Badge variant="destructive">Destructive</Badge>
        </div>
      </div>
    </div>
  </section>

  <!-- Advanced Form Controls -->
  <section class="space-y-6">
    <h2 class="border-b pb-2 text-2xl font-semibold">Advanced Form Controls</h2>
    <div class="grid grid-cols-1 gap-8 md:grid-cols-2">
      <div class="space-y-4">
        <!-- Checkbox -->

        <div class="grid w-full max-w-sm items-center gap-1.5">
          <Label>Checkbox</Label>
          <Checkbox />
        </div>
        <!-- Select -->
        <div class="grid w-full max-w-sm items-center gap-1.5">
          <Label>Select Fruit</Label>
          <Select.Root type="single" name="favoriteFruit">
            <Select.Trigger class="w-[180px]">Select a fruit</Select.Trigger>
            <Select.Content>
              <Select.Group>
                <Select.GroupHeading>Fruits</Select.GroupHeading>
                {#each fruits as fruit}
                  <Select.Item value={fruit.value} label={fruit.label}>
                    {fruit.label}
                  </Select.Item>
                {/each}
              </Select.Group>
            </Select.Content>
          </Select.Root>
        </div>

        <!-- Icon Picker (default trigger) -->
        <div class="grid w-full max-w-sm items-center gap-1.5">
          <Label>Icon Picker (default)</Label>
          <IconPicker
            bind:value={selectedIcon}
            placeholder="Select an icon"
            searchPlaceholder="Search for an icon..."
          />
          {#if selectedIcon}
            <p class="text-xs text-muted-foreground">Selected: {selectedIcon}</p>
          {/if}
        </div>

        <!-- Icon Picker (custom trigger) -->
        <div class="grid w-full max-w-sm items-center gap-1.5">
          <Label>Icon Picker (custom trigger)</Label>
          <IconPicker bind:value={selectedIcon}>
            {#snippet trigger({ props })}
              <Button {...props} variant="outline">
                {#if selectedIcon}
                  <IconDisplay name={selectedIcon} class="mr-2 size-4" />
                {/if}
                {selectedIcon ?? 'Select Icon'}
              </Button>
            {/snippet}
          </IconPicker>
        </div>

        <!-- Combobox -->
        <div class="grid w-full max-w-sm items-center gap-1.5">
          <Label>Combobox (Responsive)</Label>
          <Combobox.Root bind:open={comboboxOpen}>
            <Combobox.Trigger>
              {#snippet children({ props }: { props: any })}
                <Button
                  {...props}
                  variant="outline"
                  class=" justify-between"
                  role="combobox"
                  aria-expanded={comboboxOpen}
                >
                  {selectedFruitLabel || 'Select a fruit...'}
                  <ChevronsUpDown class="ml-2 size-4 shrink-0 opacity-50" />
                </Button>
              {/snippet}
            </Combobox.Trigger>
            <Combobox.Content class="">
              <Command.Root>
                <Command.Input placeholder="Search fruit..." />
                <Command.List>
                  <Command.Empty>No fruit found.</Command.Empty>
                  <Command.Group>
                    {#each fruits as fruit (fruit.value)}
                      <Command.Item
                        value={fruit.value}
                        onSelect={() => {
                          selectedFruit = fruit.value;
                          comboboxOpen = false;
                        }}
                      >
                        <Check
                          class={cn(
                            'mr-2 size-4',
                            selectedFruit !== fruit.value && 'text-transparent'
                          )}
                        />
                        {fruit.label}
                      </Command.Item>
                    {/each}
                  </Command.Group>
                </Command.List>
              </Command.Root>
            </Combobox.Content>
          </Combobox.Root>
        </div>

        <!-- Textarea -->
        <div class="grid w-full max-w-sm items-center gap-1.5">
          <Label for="message">Message</Label>
          <Textarea placeholder="Type your message here." id="message" />
        </div>
      </div>

      <div class="space-y-4">
        <!-- Input Groups -->
        <div class="grid w-full max-w-sm items-center gap-1.5">
          <Label>Input Groups</Label>
          <InputGroup.Root>
            <InputGroup.Addon>https://</InputGroup.Addon>
            <InputGroup.Input placeholder="example.com" />
          </InputGroup.Root>

          <InputGroup.Root class="mt-2">
            <InputGroup.Input placeholder="Search..." />
            <InputGroup.Button variant="secondary">Search</InputGroup.Button>
          </InputGroup.Root>
        </div>
      </div>
    </div>
  </section>

  <!-- Buttons Section -->
  <section class="space-y-6">
    <h2 class="border-b pb-2 text-2xl font-semibold">Buttons</h2>
    <div class="flex flex-wrap gap-4">
      <div class="space-y-2">
        <p class="text-sm font-medium">Variants</p>
        <div class="flex flex-wrap gap-2">
          <Button variant="default">Default</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button variant="link">Link</Button>
        </div>
      </div>
      <div class="space-y-2">
        <p class="text-sm font-medium">Sizes</p>
        <div class="flex items-end gap-2">
          <Button size="sm">Small</Button>
          <Button size="default">Default</Button>
          <Button size="lg">Large</Button>
        </div>
      </div>
    </div>
  </section>

  <!-- Cards Section -->
  <section class="space-y-6">
    <h2 class="border-b pb-2 text-2xl font-semibold">Cards & Popover & Dropdown</h2>
    <div class="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      <Card.Root>
        <Card.Header>
          <Card.Title>Default Card</Card.Title>
          <Card.Description>This is a standard card with a header and description.</Card.Description
          >
        </Card.Header>
        <Card.Content>
          <p class="text-sm">
            The content area of the card can contain any elements, like text or other components.
          </p>
        </Card.Content>
        <Card.Footer class="flex justify-between">
          <Popover.Root>
            <Popover.Trigger>
              {#snippet child({ props })}
                <Button variant="outline" {...props}>Open Popover</Button>
              {/snippet}
            </Popover.Trigger>
            <Popover.Content class="w-80">
              <div class="grid gap-4">
                <div class="space-y-2">
                  <h4 class="leading-none font-medium">Dimensions</h4>
                  <p class="text-sm text-muted-foreground">Set the dimensions for the layer.</p>
                </div>
                <div class="grid gap-2">
                  <div class="grid grid-cols-3 items-center gap-4">
                    <Label for="width">Width</Label>
                    <Input id="width" value="100%" class="col-span-2 h-8" />
                  </div>
                </div>
              </div>
            </Popover.Content>
          </Popover.Root>
          <Button>Deploy</Button>
        </Card.Footer>
      </Card.Root>

      <Card.Root>
        <Card.Header>
          <Card.Title>Dropdown Menu</Card.Title>
          <Card.Description>A complex dropdown with groups and submenus.</Card.Description>
        </Card.Header>
        <Card.Content class="flex justify-center py-10">
          <DropdownMenu.Root>
            <DropdownMenu.Trigger>
              {#snippet child({ props })}
                <Button variant="outline" {...props}>Open Menu</Button>
              {/snippet}
            </DropdownMenu.Trigger>
            <DropdownMenu.Content class="w-56">
              <DropdownMenu.Label>My Account</DropdownMenu.Label>
              <DropdownMenu.Separator />
              <DropdownMenu.Group>
                <DropdownMenu.Item>
                  <User class="mr-2 size-4" />
                  <span>Profile</span>
                  <DropdownMenu.Shortcut>⇧⌘P</DropdownMenu.Shortcut>
                </DropdownMenu.Item>
                <DropdownMenu.Sub>
                  <DropdownMenu.SubTrigger>
                    <UserPlus class="mr-2 size-4" />
                    <span>Invite users</span>
                  </DropdownMenu.SubTrigger>
                  <DropdownMenu.SubContent>
                    <DropdownMenu.Item>
                      <Mail class="mr-2 size-4" />
                      <span>Email</span>
                    </DropdownMenu.Item>
                  </DropdownMenu.SubContent>
                </DropdownMenu.Sub>
              </DropdownMenu.Group>
              <DropdownMenu.Separator />
              <DropdownMenu.Item>
                <LogOut class="mr-2 size-4" />
                <span>Log out</span>
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        </Card.Content>
      </Card.Root>

      <Card.Root>
        <Card.Header>
          <Card.Title>Account Settings</Card.Title>
          <Card.Description>Manage your account preferences and security.</Card.Description>
        </Card.Header>
        <Card.Content class="space-y-4">
          <div class="space-y-1">
            <Label for="username">Username</Label>
            <Input id="username" value="johndoe" />
          </div>
          <div class="flex items-center justify-between space-x-2">
            <Label for="notifications" class="flex flex-col space-y-1">
              <span>Notifications</span>
              <span class="font-normal text-muted-foreground">Receive email alerts.</span>
            </Label>
            <Switch id="notifications" checked />
          </div>
        </Card.Content>
        <Card.Footer>
          <Button class="w-full">Save Changes</Button>
        </Card.Footer>
      </Card.Root>
    </div>
  </section>

  <!-- Empty State Section -->
  <section class="space-y-6">
    <h2 class="border-b pb-2 text-2xl font-semibold">Empty State</h2>
    <Empty.Root class="border-2">
      <Empty.Media variant="icon">
        <Wallet />
      </Empty.Media>
      <Empty.Header>
        <Empty.Title>No transactions found</Empty.Title>
        <Empty.Description>
          You haven't added any transactions yet. Start by adding your first income or expense.
        </Empty.Description>
      </Empty.Header>
      <Empty.Content>
        <Button>
          <Plus class="mr-2 size-4" />
          Add Transaction
        </Button>
      </Empty.Content>
    </Empty.Root>
  </section>

  <!-- Charts Section -->
  <section class="space-y-6">
    <h2 class="border-b pb-2 text-2xl font-semibold">Charts (LayerChart)</h2>
    <ExampleChart />
  </section>
</div>
