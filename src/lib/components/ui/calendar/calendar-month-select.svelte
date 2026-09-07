<script lang="ts">
  import { Calendar as CalendarPrimitive } from 'bits-ui';
  import * as Select from '$lib/components/ui/select';
  import { cn, type WithoutChildrenOrChild } from '$lib/utils';

  let {
    ref = $bindable(null),
    class: className,
    value,
    onchange,
    onValueChange,
    ...restProps
  }: WithoutChildrenOrChild<CalendarPrimitive.MonthSelectProps> & {
    onValueChange?: (value: number) => void;
  } = $props();

  function applyChange(next: string | undefined, bitsOnChange?: (event: Event) => void) {
    if (next == null) return;
    const parsed = Number.parseInt(next, 10);
    if (Number.isNaN(parsed)) return;

    if (onValueChange) {
      onValueChange(parsed);
      return;
    }

    const event = {
      target: { value: next },
      currentTarget: { value: next }
    } as unknown as Event;
    (onchange ?? bitsOnChange)?.(event);
  }
</script>

<CalendarPrimitive.MonthSelect bind:ref {...restProps}>
  {#snippet child({ props, monthItems, selectedMonthItem })}
    {@const selected = value ?? selectedMonthItem.value}
    <Select.Root
      type="single"
      value={String(selected)}
      onValueChange={(next) => applyChange(next, props.onchange)}
      disabled={props.disabled}
    >
      <Select.Trigger
        size="sm"
        class={cn(
          'min-w-(--cell-size) gap-1 px-2 pe-1 font-medium shadow-xs dark:bg-transparent dark:hover:bg-input/50',
          className
        )}
        aria-label={typeof props['aria-label'] === 'string'
          ? props['aria-label']
          : 'Select a month'}
      >
        {monthItems.find((item) => item.value === selected)?.label || selectedMonthItem.label}
      </Select.Trigger>
      <Select.Content align="center">
        {#each monthItems as monthItem (monthItem.value)}
          <Select.Item value={String(monthItem.value)} label={monthItem.label}>
            {monthItem.label}
          </Select.Item>
        {/each}
      </Select.Content>
    </Select.Root>
  {/snippet}
</CalendarPrimitive.MonthSelect>
