import express from 'express';

const router = express.Router();

// GET /api/health - health check endpoint
router.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'IncidentFlow backend is running' });
});

export default router;
