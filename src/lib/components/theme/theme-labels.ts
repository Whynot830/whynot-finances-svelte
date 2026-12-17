import type { TranslationFunctions } from '#lib/i18n/i18n-types.ts';
import type { Theme } from './theme';

const THEME_MODE_KEYS = ['light', 'dark', 'system'] as const satisfies readonly Theme[];

export function getThemeModeLabel(LL: TranslationFunctions, mode: Theme): string {
  const labels: Record<Theme, () => string> = {
    light: () => LL.theme.light(),
    dark: () => LL.theme.dark(),
    system: () => LL.theme.system()
  };
  return labels[mode]();
}

export { THEME_MODE_KEYS };
