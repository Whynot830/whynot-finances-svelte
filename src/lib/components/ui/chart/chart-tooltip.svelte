<script lang="ts">
  import { cn, type WithElementRef, type WithoutChildren } from '$lib/utils.js';
  import type { HTMLAttributes } from 'svelte/elements';
  import { getPayloadConfigFromPayload, useChart, type TooltipPayload } from './chart-utils.js';
  import { Tooltip as TooltipPrimitive } from 'layerchart';
  import type { Snippet } from 'svelte';

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function defaultFormatter(value: any, _payload: TooltipPayload[]) {
    return `${value}`;
  }

  let {
    ref = $bindable(null),
    class: className,
    hideLabel = false,
    indicator = 'dot',
    hideIndicator = false,
    labelKey,
    label,
    labelFormatter = defaultFormatter,
    labelClassName,
    formatter,
    nameKey,
    color,
    ...restProps
  }: WithoutChildren<WithElementRef<HTMLAttributes<HTMLDivElement>>> & {
    hideLabel?: boolean;
    label?: string;
    indicator?: 'line' | 'dot' | 'dashed';
    nameKey?: string;
    labelKey?: string;
    hideIndicator?: boolean;
    labelClassName?: string;
    labelFormatter?: // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ((value: any, payload: TooltipPayload[]) => string | number | Snippet) | null;
    formatter?: Snippet<
      [
        {
          value: unknown;
          name: string;
          item: TooltipPayload;
          index: number;
          payload: TooltipPayload[];
        }
      ]
    >;
  } = $props();

  const chart = useChart();

  function getFormattedLabel(payload: TooltipPayload[]) {
    if (hideLabel || !payload?.length) return null;

    const [item] = payload;
    const key = labelKey ?? item?.label ?? item?.name ?? 'value';

    const itemConfig = getPayloadConfigFromPayload(chart.config, item, key);

    const value =
      !labelKey && typeof label === 'string'
        ? (chart.config[label as keyof typeof chart.config]?.label ?? label)
        : (itemConfig?.label ?? item.label);

    if (value === undefined) return null;
    if (!labelFormatter) return value;
    return labelFormatter(value, payload);
  }
</script>

{#snippet TooltipLabel(formattedLabel: ReturnType<typeof getFormattedLabel>)}
  {#if formattedLabel}
    <div class={cn('font-medium', labelClassName)}>
      {#if typeof formattedLabel === 'function'}
        {@render formattedLabel()}
      {:else}
        {formattedLabel}
      {/if}
    </div>
  {/if}
{/snippet}

<TooltipPrimitive.Root variant="none">
  {#snippet children({ payload })}
    {@const formattedLabel = getFormattedLabel(payload)}
    {@const nestLabel = payload.length === 1 && indicator !== 'dot'}
    <div
      bind:this={ref}
      class={cn(
        'grid min-w-36 items-start gap-1.5 rounded-lg border border-border/50 bg-popover px-2.5 py-1.5 text-xs shadow-lg',
        className
      )}
      {...restProps}
    >
      {#if !nestLabel}
        {@render TooltipLabel(formattedLabel)}
      {/if}
      <div class="grid gap-1.5">
        {#each payload as item, i (`payload-${i}-${item.key ?? item.name ?? ''}`)}
          {@const key = `${nameKey || item.key || item.name || 'value'}`}
          {@const itemConfig = getPayloadConfigFromPayload(chart.config, item, key)}
          {@const indicatorColor = color || item.payload?.color || item.color}
          <div
            class={cn(
              'flex w-full flex-wrap items-stretch gap-2 [&>svg]:size-2.5 [&>svg]:text-muted-foreground',
              indicator === 'dot' && 'items-center'
            )}
          >
            {#if formatter && item.value !== undefined && item.name}
              {@render formatter({
                value: item.value,
                name: item.name,
                item,
                index: i,
                payload
              })}
            {:else}
              {#if itemConfig?.icon}
                <itemConfig.icon />
              {:else if !hideIndicator}
                <div
                  style="--color-bg: {indicatorColor}; --color-border: {indicatorColor};"
                  class={cn('shrink-0 rounded-[2px] border-(--color-border) bg-(--color-bg)', {
                    'size-2.5': indicator === 'dot',
                    'h-full w-1': indicator === 'line',
                    'w-0 border-[1.5px] border-dashed bg-transparent': indicator === 'dashed',
                    'my-0.5': nestLabel && indicator === 'dashed'
                  })}
                ></div>
              {/if}
              <div
                class={cn(
                  'flex flex-1 shrink-0 justify-between gap-x-4 leading-none',
                  nestLabel ? 'items-end' : 'items-center'
                )}
              >
                <div class="grid min-w-0 gap-1.5">
                  {#if nestLabel}
                    {@render TooltipLabel(formattedLabel)}
                  {/if}
                  <span class="min-w-0 truncate text-muted-foreground">
                    {itemConfig?.label || item.name}
                  </span>
                </div>
                <span class="shrink-0 font-mono font-medium text-foreground tabular-nums">
                  {item.value !== undefined && item.value !== null
                    ? item.value.toLocaleString()
                    : '0'}
                </span>
              </div>
            {/if}
          </div>
        {/each}
      </div>
    </div>
  {/snippet}
</TooltipPrimitive.Root>
