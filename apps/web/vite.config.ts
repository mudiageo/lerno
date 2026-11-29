import adapterAuto from '@sveltejs/adapter-auto';
import adapterCloudflare from '@sveltejs/adapter-cloudflare';
import devtoolsJson from 'vite-plugin-devtools-json';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite-plus';
import { loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // Workspace packages such as @lerno/db read process.env directly, while
  // SvelteKit 3 exposes .env values through $app/env/private instead. Copy the
  // one server-side value those packages need into the Node process. Real host
  // env vars (Vercel/Cloudflare/shell) always win, and nothing is sent to the
  // browser bundle. Loading from both the workspace root and apps/web makes
  // this work whether vp dev is started from either directory.
  const env = {
    ...loadEnv(mode, path.resolve(process.cwd(), 'apps/web'), ''),
    ...loadEnv(mode, process.cwd(), ''),
  };
  if (env.DATABASE_URL && !process.env.DATABASE_URL) {
    process.env.DATABASE_URL = env.DATABASE_URL;
  }

  return {
    plugins: [
      tailwindcss(),
      sveltekit({
        compilerOptions: { experimental: { async: true } },

        // adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
        // If your environment is not supported, or you settled on a specific environment, switch out the adapter.
        // See https://svelte.dev/docs/kit/adapters for more information about adapters.
        adapter: process.env.WORKERS_CI ? adapterCloudflare() : adapterAuto(),
        experimental: { remoteFunctions: true },
      }),
      devtoolsJson(),
    ],
  };
});
