<script lang="ts">
  import { cn, type WithElementRef } from '#lib/utils.ts';
  import type { HTMLInputAttributes, HTMLInputTypeAttribute } from 'svelte/elements';
  import Calendar from '@lucide/svelte/icons/calendar';

  type InputType = Exclude<HTMLInputTypeAttribute, 'file'>;

  type Props = WithElementRef<
    Omit<HTMLInputAttributes, 'type'> &
      ({ type: 'file'; files?: FileList } | { type?: InputType; files?: undefined })
  >;

  let {
    ref = $bindable(null),
    value = $bindable(),
    type,
    files = $bindable(),
    class: className,
    'data-slot': dataSlot = 'input',
    ...restProps
  }: Props = $props();

  const isDateLike = $derived(
    type === 'date' || type === 'month' || type === 'datetime-local' || type === 'week'
  );

  const inputClass = $derived(
    cn(
      'flex h-8 w-full min-w-0 rounded-sm border border-input px-3 ring-offset-background transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed aria-invalid:border-destructive aria-invalid:ring-destructive/40 bg-background py-1 text-sm dark:bg-input/30',
      isDateLike ? 'pe-8' : 'disabled:opacity-50',
      !isDateLike && className
    )
  );
</script>

{#if type === 'file'}
  <input
    bind:this={ref}
    data-slot={dataSlot}
    class={inputClass}
    type="file"
    bind:files
    bind:value
    {...restProps}
  />
{:else if isDateLike}
  <div class={cn('relative w-full has-disabled:opacity-50', className)}>
    <input
      bind:this={ref}
      data-slot={dataSlot}
      class={inputClass}
      {type}
      bind:value
      {...restProps}
    />
    <Calendar
      class="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      aria-hidden="true"
    />
  </div>
{:else}
  <input bind:this={ref} data-slot={dataSlot} class={inputClass} {type} bind:value {...restProps} />
{/if}

<style>
  input::-webkit-datetime-edit {
    min-width: 0;
    width: 100%;
  }

  input::-webkit-calendar-picker-indicator {
    position: absolute;
    inset: 0;
    width: auto;
    height: auto;
    margin: 0;
    padding: 0;
    cursor: pointer;
    opacity: 0;
  }
</style>
