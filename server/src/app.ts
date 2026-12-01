import express from 'express';
import cors from 'cors';
import { toNodeHandler } from 'better-auth/node';
import { clientOrigin } from './config/clientOrigin.js';
import { auth } from './lib/auth.js';
import { projectsRouter } from './routes/projects.js';

export const app = express();

app.use('/api', cors({ origin: clientOrigin, credentials: true }));
app.all('/api/auth/{*path}', toNodeHandler(auth));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/projects', projectsRouter);
