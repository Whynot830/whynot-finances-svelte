import { MediaQuery } from 'svelte/reactivity';
import { breakpoints } from './breakpoints';

/** Default: Tailwind `md` (768). Overlay while `max-width` is below this value. */
export class IsMobile extends MediaQuery {
  constructor(breakpoint: number = breakpoints.md) {
    super(`max-width: ${breakpoint - 1}px`);
  }
}
