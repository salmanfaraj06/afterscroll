import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// Dev server only: /lab/push/ saves its push subscription to .push/subscription.json so
// `npm run push:send` can use it. Not part of the built site.
const labPushSave = {
  name: 'lab-push-save',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__lab/push-subscription', (req, res) => {
      if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 8192) req.destroy(); });
      req.on('end', () => {
        try {
          const sub = JSON.parse(body);
          if (!/^https:\/\//.test(sub.endpoint)) throw new Error('no endpoint');
          mkdirSync('.push', { recursive: true });
          writeFileSync('.push/subscription.json', JSON.stringify(sub, null, 2));
          res.statusCode = 204; res.end();
        } catch { res.statusCode = 400; res.end(); }
      });
    });
  },
};

// two pages: the app at / and the export guide at /instagram-data-export/
export default defineConfig({
  plugins: [labPushSave],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        guide: resolve(import.meta.dirname, 'instagram-data-export/index.html'),
        ai: resolve(import.meta.dirname, 'ai/index.html'),
        labPush: resolve(import.meta.dirname, 'lab/push/index.html'),
      },
    },
  },
});
