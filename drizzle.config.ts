import process from 'node:process';
import { defineConfig } from 'drizzle-kit';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');

export default defineConfig({
  schema: './src/lib/server/db/schema.ts',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL },
  verbose: true,
  // Vercel has no TTY; drizzle-kit push otherwise hangs on confirmation prompts.
  strict: !process.env.VERCEL,
  // Ignore leftover tables (e.g. to_del) so CI never tries to DROP them.
  tablesFilter: ['user', 'session', 'account', 'verification', 'categories', 'transactions']
});
