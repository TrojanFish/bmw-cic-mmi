import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const webDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(webDir, '..');
const builtinZipNames = [
  'cic_install-2026.12.16.zip',
  'cic_install-2026.12.16-nosvs.zip',
];

function serveBuiltinZipPlugin(): Plugin {
  const middleware = (
    req: { url?: string },
    res: { setHeader: (k: string, v: string) => void; end: (b: Buffer) => void },
    next: () => void,
  ) => {
    const pathname = req.url?.split('?')[0];
    const matched = builtinZipNames.find((name) => pathname === `/${name}`);
    if (matched) {
      const fullPath = path.resolve(repoRoot, matched);
      if (fs.existsSync(fullPath)) {
        res.setHeader('Content-Type', 'application/zip');
        res.end(fs.readFileSync(fullPath));
        return;
      }
    }
    next();
  };

  return {
    name: 'serve-builtin-cic-zip',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
    generateBundle() {
      for (const name of builtinZipNames) {
        const fullPath = path.resolve(repoRoot, name);
        if (fs.existsSync(fullPath)) {
          this.emitFile({
            type: 'asset',
            fileName: name,
            source: fs.readFileSync(fullPath),
          });
        }
      }
    },
  };
}

export default defineConfig({
  root: webDir,
  plugins: [react(), tailwindcss(), serveBuiltinZipPlugin()],
  build: {
    outDir: path.resolve(webDir, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) {
            return 'vendor';
          }
          if (id.includes('node_modules/jszip')) {
            return 'jszip';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'icons';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: false,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
  },
});
