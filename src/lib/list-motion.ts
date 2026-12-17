import { cubicOut } from 'svelte/easing';
import type { TransitionConfig } from 'svelte/transition';
import { uiPrefs } from '#lib/ui-prefs.svelte.ts';

export function listFlip(distance: number) {
  if (!uiPrefs.motion) return 0;
  return Math.min(420, 90 + Math.sqrt(Math.abs(distance)) * 14);
}

export function listFade() {
  return { duration: uiPrefs.motion ? 160 : 0, easing: cubicOut };
}

export function listFlipParams() {
  return { duration: listFlip, easing: cubicOut };
}

/** Fade that also hits table cells — `opacity` on `<tr>` alone is often a no-op. */
export function listRowFade(node: Element): TransitionConfig {
  const { duration, easing } = listFade();
  const targets =
    node instanceof HTMLTableRowElement ? [node, ...node.cells] : [node as HTMLElement];

  return {
    duration,
    easing,
    tick(t) {
      const opacity = String(t);
      for (const el of targets) {
        el.style.opacity = opacity;
      }
    }
  };
}
