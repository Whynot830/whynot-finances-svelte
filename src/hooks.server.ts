import { sequence, type Handle } from '@sveltejs/kit/hooks';
import { building } from '$app/env';
import { auth } from '#lib/server/auth.ts';
import { resolveLocale } from '#lib/server/locale.ts';
import { svelteKitHandler } from 'better-auth/svelte-kit';

const handleLocale: Handle = async ({ event, resolve }) => {
  event.locals.locale = resolveLocale(event);

  return resolve(event, {
    transformPageChunk: ({ html }) => html.replace('%lang%', event.locals.locale)
  });
};

const handleBetterAuth: Handle = async ({ event, resolve }) => {
  const session = await auth.api.getSession({ headers: event.request.headers });

  if (session) {
    event.locals.session = session.session;
    event.locals.user = session.user;
  }

  return svelteKitHandler({ event, resolve, auth, building });
};

export const handle = sequence(handleLocale, handleBetterAuth);
