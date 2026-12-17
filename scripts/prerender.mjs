import { createElement, StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const vite = await createServer({
  configFile: false,
  root,
  plugins: [react()],
  resolve: {
    alias: { '@': path.join(root, 'src') },
  },
  server: { middlewareMode: true },
  appType: 'custom',
});

try {
  const { default: App } = await vite.ssrLoadModule('/src/App.tsx');
  const markup = renderToString(createElement(StrictMode, null, createElement(App)));
  const outputPath = path.join(root, 'dist', 'index.html');
  const html = await readFile(outputPath, 'utf8');
  const rootPlaceholder = '<div id="root"></div>';

  if (!html.includes(rootPlaceholder)) {
    throw new Error('Production HTML is missing the empty React root.');
  }

  await writeFile(outputPath, html.replace(rootPlaceholder, `<div id="root">${markup}</div>`));
} finally {
  await vite.close();
}
