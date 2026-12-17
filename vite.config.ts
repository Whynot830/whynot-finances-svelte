import adapter from '@sveltejs/adapter-auto';
import { withPwa } from '@vite-pwa/sveltekit';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    tailwindcss(),
    withPwa(
      {
        // adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
        // If your environment is not supported, or you settled on a specific environment, switch out the adapter.
        // See https://svelte.dev/docs/kit/adapters for more information about adapters.
        adapter: adapter()
      },
      {
        registerType: 'prompt',
        generateSW: {
          globStrict: false
        },
        manifest: {
          name: 'WhyNot Finances',
          short_name: 'Finances',
          description: 'Personal finance tracker',
          theme_color: '#ececfe',
          background_color: '#ececfe',
          icons: [
            { src: '/logo.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/logo.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
          ]
        }
      }
    )
  ]
});
