import { building } from '$app/env';
import { defineEnvVars } from '@sveltejs/kit/env';

function required(name: string) {
  return (value: string | undefined) => {
    if (!value && !building) throw new Error(`${name} is not set`);
    return value;
  };
}

export const variables = defineEnvVars({
  DATABASE_URL: { schema: required('DATABASE_URL') },
  BETTER_AUTH_SECRET: { schema: required('BETTER_AUTH_SECRET') },
  ORIGIN: {},
  GITHUB_CLIENT_ID: {},
  GITHUB_CLIENT_SECRET: {},
  GOOGLE_CLIENT_ID: {},
  GOOGLE_CLIENT_SECRET: {}
});
