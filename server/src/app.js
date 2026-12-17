import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import healthRoutes from './routes/health.js';

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use('/api/health', healthRoutes);
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

export default app;
