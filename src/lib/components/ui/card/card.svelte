<script lang="ts">
  import { cn, type WithElementRef } from '#lib/utils.ts';
  import { tv, type VariantProps } from 'tailwind-variants';
  import type { HTMLAttributes } from 'svelte/elements';

  const cardVariants = tv({
    base: 'flex flex-col gap-3 md:gap-4 rounded-md py-3 md:py-4 text-card-foreground',
    variants: {
      variant: {
        default: 'glass-contain border bg-card/90 shadow-xs',
        glass: 'glass-frosted',
        solid: 'glass-contain border bg-card shadow-xs'
      }
    },
    defaultVariants: {
      variant: 'default'
    }
  });

  type CardVariant = VariantProps<typeof cardVariants>['variant'];

  let {
    ref = $bindable(null),
    class: className,
    children,
    size = 'default',
    variant = 'default',
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    size?: 'default' | 'sm';
    variant?: CardVariant;
  } = $props();
</script>

<div
  bind:this={ref}
  data-slot="card"
  data-size={size}
  data-variant={variant}
  class={cn(cardVariants({ variant }), className)}
  {...restProps}
>
  {@render children?.()}
</div>
