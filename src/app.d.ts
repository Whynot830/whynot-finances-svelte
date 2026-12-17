import type { User, Session } from 'better-auth/minimal';
import type { Locales } from '#lib/i18n/i18n-types.ts';

/// <reference types="vite-plugin-pwa/client" />
/// <reference types="vite-plugin-pwa/info" />

// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
  namespace App {
    interface Locals {
      user?: User;
      session?: Session;
      locale: Locales;
    }

    // interface Error {}
    interface PageData {
      locale: Locales;
    }
    // interface PageState {}
    // interface Platform {}
  }
}

export {};
