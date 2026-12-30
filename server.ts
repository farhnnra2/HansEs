import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { handleTranslatePayload } from './api/translate.ts';
import { handleTtsPayload } from './api/tts.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Server-side API routes (keep secrets out of the browser)
  app.post('/api/translate', async (req, res) => {
    const out = await handleTranslatePayload(req.body || {});
    res.status(out.status).json(out.json);
  });

  app.post('/api/tts', async (req, res) => {
    const out = await handleTtsPayload(req.body || {});
    if (out.status !== 200 || !out.audioBuffer) {
      res.status(out.status).json({ error: out.error || 'Audio error.' });
      return;
    }
    res.setHeader('Content-Type', out.contentType || 'audio/wav');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.status(200).send(out.audioBuffer);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HansEs server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start HansEs server:', err);
  process.exit(1);
});
