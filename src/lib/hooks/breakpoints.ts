/** Tailwind default min-widths. Overlay/compact UI is `max-width: value - 1`. */
export const breakpoints = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536
} as const;

export type Breakpoint = keyof typeof breakpoints;

/** Persistent floating sidebar starts here; below this it overlays as a sheet. */
export const sidebarFloating = breakpoints.lg;
