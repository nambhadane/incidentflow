import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import healthRoutes from './routes/health.js';
import workspaceRoutes from './routes/workspaceRoutes.js';
import { RequestError } from './utils/http.js';
import { authRoutes } from './routes/authRoutes.js';

export function createApp(config) {
  const clientUrl = config.CLIENT_URL;
  const app = express();
  app.locals.config = config;
  app.use(helmet());
  app.use((req, res, next) => {
    const origin = req.get('Origin');
    const readOnly = ['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    if ((origin || !readOnly) && origin !== clientUrl) {
      return res.status(403).json({ error: 'Origin not allowed.' });
    }
    next();
  });
  app.use(cors({ origin: clientUrl, credentials: true, methods: ['GET', 'POST', 'PATCH', 'DELETE'] }));
  app.use('/api', healthRoutes);
  app.use('/api/auth', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  }, cookieParser(), express.json({ limit: '8kb' }), authRoutes());

  app.use('/api', workspaceRoutes);
  app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
  app.use((error, req, res, _next) => {
    if (error instanceof RequestError) return res.status(error.status).json({ error: error.message });
    if (error.code === 11000) return res.status(409).json({ error: 'A record with that identifier already exists.' });
    if (error.name === 'VersionError') return res.status(409).json({ error: 'Record changed. Refresh and retry.' });
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ error: 'Invalid request fields.' });
    }
    if (error.status === 413) return res.status(413).json({ error: 'Request too large.' });
    if (error.status === 400) return res.status(400).json({ error: 'Invalid request.' });
    if (error.name?.startsWith('Mongo')) {
      return res.status(503).json({ error: 'Database unavailable.' });
    }
    res.status(500).json({ error: 'Request failed.' });
  });
  return app;
}
