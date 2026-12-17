<script lang="ts">
  import { animate } from 'motion';
  import { uiPrefs } from '#lib/ui-prefs.svelte.ts';
  import { cn } from '#lib/utils.ts';

  let {
    to,
    from = 0,
    delay = 0,
    duration = 0.5,
    class: className = '',
    format = (value: number) => String(Math.round(value))
  }: {
    to: number;
    from?: number;
    delay?: number;
    duration?: number;
    class?: string;
    format?: (value: number) => string;
  } = $props();

  let spanEl = $state<HTMLSpanElement>();
  let last: number | null = null;

  $effect(() => {
    const target = to;
    const startFrom = from;
    const formatter = format;
    const el = spanEl;
    if (!el) return;

    if (!uiPrefs.motion) {
      last = target;
      el.textContent = formatter(target);
      return;
    }

    const startValue = last ?? startFrom;
    let stopFn: (() => void) | undefined;
    const startTimeout = setTimeout(() => {
      const controls = animate(startValue, target, {
        type: 'spring',
        damping: 20 + 40 * (1 / duration),
        stiffness: 100 * (1 / duration),
        onUpdate: (latest: number) => {
          last = latest;
          el.textContent = formatter(latest);
        }
      });
      stopFn = () => controls.stop();
    }, delay * 1000);

    return () => {
      clearTimeout(startTimeout);
      stopFn?.();
    };
  });
</script>

<span bind:this={spanEl} class={cn('tabular-nums', className)}>
  {format(uiPrefs.motion ? from : to)}
</span>
