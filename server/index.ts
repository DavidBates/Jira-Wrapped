import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express, { type Request as ExpressRequest, type Response as ExpressResponse } from 'express';
import { handleApiRequest, type WorkerEnv } from '../worker/app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3001);
const IS_PROD = process.env.NODE_ENV === 'production';

const app = express();
app.disable('x-powered-by');
app.use(express.raw({ type: '*/*', limit: '128kb' }));

function getWorkerEnv(): WorkerEnv {
  return {
    ATLASSIAN_CLIENT_ID: process.env.ATLASSIAN_CLIENT_ID,
    ATLASSIAN_CLIENT_SECRET: process.env.ATLASSIAN_CLIENT_SECRET,
    ATLASSIAN_REDIRECT_URI: process.env.ATLASSIAN_REDIRECT_URI,
    SESSION_SECRET: process.env.SESSION_SECRET,
    APP_ORIGIN: process.env.APP_ORIGIN,
  };
}

app.all('/api/{*splat}', async (req: ExpressRequest, res: ExpressResponse) => {
  const protocol = req.headers['x-forwarded-proto']?.toString() || req.protocol || 'http';
  const host = req.headers['x-forwarded-host']?.toString() || req.get('host') || `localhost:${PORT}`;
  const fullUrl = `${protocol}://${host}${req.originalUrl}`;

  const headers = new Headers();
  for (const [key, val] of Object.entries(req.headers)) {
    if (typeof val === 'string') headers.set(key, val);
    else if (Array.isArray(val)) headers.set(key, val.join(', '));
  }

  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  const body =
    hasBody && Buffer.isBuffer(req.body) && req.body.length > 0
      ? new Uint8Array(req.body)
      : undefined;

  const webReq = new Request(fullUrl, {
    method: req.method,
    headers,
    body,
  });

  const webRes = await handleApiRequest(webReq, getWorkerEnv());

  res.status(webRes.status);
  const setCookies = webRes.headers.getSetCookie?.() || [];
  webRes.headers.forEach((value, key) => {
    if (key.toLowerCase() !== 'set-cookie') {
      res.setHeader(key, value);
    }
  });
  for (const cookie of setCookies) {
    res.append('Set-Cookie', cookie);
  }

  const buf = Buffer.from(await webRes.arrayBuffer());
  res.send(buf);
});

const distDir = path.resolve(__dirname, '../../dist');
if (IS_PROD && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req: ExpressRequest, res: ExpressResponse) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Jira Wrapped API listening on http://localhost:${PORT}`);
});
