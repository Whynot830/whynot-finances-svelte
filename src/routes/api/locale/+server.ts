import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { isLocale } from '$lib/i18n/i18n-util';
import { LOCALE_COOKIE } from '$lib/server/locale';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export const POST: RequestHandler = async ({ request, cookies }) => {
  const body = (await request.json()) as { locale?: string };
  const locale = body.locale;

  if (!locale || !isLocale(locale)) {
    return json({ error: 'Invalid locale' }, { status: 400 });
  }

  cookies.set(LOCALE_COOKIE, locale, {
    path: '/',
    maxAge: ONE_YEAR_SECONDS,
    sameSite: 'lax',
    httpOnly: false
  });

  return json({ locale });
};
