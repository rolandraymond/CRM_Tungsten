import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function mobilePackageMimePlugin(): Plugin {
  const applyHeaders = (reqUrl: string | undefined, setHeader: (name: string, val: string) => void) => {
    const cleanUrl = (reqUrl || '').split('?')[0].toLowerCase();
    if (cleanUrl.endsWith('.apk')) {
      setHeader('Content-Type', 'application/vnd.android.package-archive');
      setHeader('Content-Disposition', 'attachment; filename="Tungsten-CRM-APP.apk"');
      setHeader('X-Content-Type-Options', 'nosniff');
    } else if (cleanUrl.endsWith('.ipa')) {
      setHeader('Content-Type', 'application/octet-stream');
      setHeader('Content-Disposition', 'attachment; filename="Tungsten-CRM-APP.ipa"');
    }
  };

  return {
    name: 'mobile-package-mime',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        applyHeaders(req.url, (k, v) => res.setHeader(k, v));
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        applyHeaders(req.url, (k, v) => res.setHeader(k, v));
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), mobilePackageMimePlugin()],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
        
      },
    },
  },
});