<script lang="ts">
  import { Progress as ProgressPrimitive } from 'bits-ui';
  import { cn, type WithoutChildrenOrChild } from '#lib/utils.ts';

  let {
    ref = $bindable(null),
    class: className,
    max = 100,
    value,
    color,
    indicatorClass,
    ...restProps
  }: WithoutChildrenOrChild<ProgressPrimitive.RootProps> & {
    color?: string;
    indicatorClass?: string;
  } = $props();

  const offset = $derived(100 - (100 * (value ?? 0)) / (max ?? 1));
</script>

<ProgressPrimitive.Root
  bind:ref
  data-slot="progress"
  class={cn(
    'relative flex h-1 w-full items-center overflow-x-hidden rounded-full bg-muted',
    className
  )}
  {value}
  {max}
  {...restProps}
>
  <div
    data-slot="progress-indicator"
    class={cn(
      'cn-progress-indicator size-full flex-1 rounded-full bg-primary transition-transform duration-500 ease-out',
      indicatorClass
    )}
    style:transform="translateX(-{offset}%)"
    style:background-color={color}
  ></div>
</ProgressPrimitive.Root>

<style>
  .cn-progress-indicator {
    @starting-style {
      transform: translateX(-100%);
    }
  }
</style>
