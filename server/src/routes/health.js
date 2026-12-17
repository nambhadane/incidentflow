import express from 'express';
import { isDatabaseReady } from '../config/db.js';

const router = express.Router();

// GET /api/health - health check endpoint
router.get('/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ status: 'ok', message: 'IncidentFlow backend is running' });
});

router.get('/ready', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const ready = await isDatabaseReady();
  res.status(ready ? 200 : 503).json({ status: ready ? 'ready' : 'unavailable' });
});

export default router;
