<script lang="ts">
  import * as FormPrimitive from 'formsnap';
  import { cn, type WithoutChild } from '#lib/utils.ts';

  let {
    ref = $bindable(null),
    class: className,
    errorClasses,
    children: childrenProp,
    ...restProps
  }: WithoutChild<FormPrimitive.FieldErrorsProps> & {
    errorClasses?: string | undefined | null;
  } = $props();
</script>

<FormPrimitive.FieldErrors bind:ref {...restProps}>
  {#snippet child({ props, errors, errorProps })}
    {#if errors.length > 0}
      <div {...props} class={cn('text-sm font-medium text-destructive', className)}>
        {#if childrenProp}
          {@render childrenProp({ errors, errorProps })}
        {:else}
          {#each errors as error (error)}
            <div {...errorProps} class={cn(errorClasses)}>{error}</div>
          {/each}
        {/if}
      </div>
    {/if}
  {/snippet}
</FormPrimitive.FieldErrors>
