<script lang="ts">
  import { cn, type WithElementRef, type WithoutChildren } from '#lib/utils.ts';
  import { tv, type VariantProps } from 'tailwind-variants';
  import type { HTMLAttributes } from 'svelte/elements';

  const skeletonVariants = tv({
    base: 'animate-pulse rounded-md',
    variants: {
      variant: {
        default: 'bg-muted',
        glass: 'glass-frosted'
      }
    },
    defaultVariants: {
      variant: 'default'
    }
  });

  type SkeletonVariant = VariantProps<typeof skeletonVariants>['variant'];

  let {
    ref = $bindable(null),
    class: className,
    variant = 'default',
    ...restProps
  }: WithoutChildren<WithElementRef<HTMLAttributes<HTMLDivElement>>> & {
    variant?: SkeletonVariant;
  } = $props();
</script>

<div
  bind:this={ref}
  data-slot="skeleton"
  data-variant={variant}
  class={cn(skeletonVariants({ variant }), className)}
  {...restProps}
></div>
