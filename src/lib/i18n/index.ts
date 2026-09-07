import rawLL, { locale, setLocale } from './i18n-svelte';
import { wrapLLStore } from './with-key-fallback';

const LL = wrapLLStore(rawLL);

export { LL, locale, setLocale };
export default LL;
