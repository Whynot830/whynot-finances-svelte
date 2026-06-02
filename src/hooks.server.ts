import type { Handle } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';
import { building } from '$app/environment';
import { auth } from '$lib/server/auth';
import { resolveLocale } from '$lib/server/locale';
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
