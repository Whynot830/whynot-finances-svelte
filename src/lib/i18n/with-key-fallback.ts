import { derived, type Readable } from 'svelte/store';
import type { TranslationFunctions } from './i18n-types';

function withKeyFallback(value: unknown, path: string): unknown {
  const apply = (...args: unknown[]) => {
    if (typeof value === 'function') {
      const result = value(...args);
      if (result !== '' && result != null) return result;
    }
    return path;
  };

  return new Proxy(apply, {
    apply(_target, _thisArg, args) {
      return apply(...args);
    },
    get(_target, prop) {
      if (prop === 'length') return 0;
      if (typeof prop === 'symbol') return undefined;
      if (prop === 'then') return undefined;

      const nextValue =
        value != null && (typeof value === 'object' || typeof value === 'function')
          ? (value as Record<PropertyKey, unknown>)[prop]
          : undefined;
      const nextPath = path ? `${path}.${String(prop)}` : String(prop);
      return withKeyFallback(nextValue, nextPath);
    }
  });
}

export function wrapLLStore(rawLL: Readable<TranslationFunctions>): Readable<TranslationFunctions> {
  return derived(rawLL, ($raw) => withKeyFallback($raw, '') as TranslationFunctions);
}
