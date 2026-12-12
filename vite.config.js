import { defineConfig } from 'vite';

import { phonePlugin } from './tools/phone-server.js';

const repositoryName = process.env.GITHUB_REPOSITORY?.split('/')[1];
const pagesBase = process.env.GITHUB_ACTIONS === 'true' && repositoryName ? '/' + repositoryName + '/' : '/';

export default defineConfig({
  base: pagesBase,
  plugins: [phonePlugin()],
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**'] }, hmr: false },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
  clearScreen: false,
});
