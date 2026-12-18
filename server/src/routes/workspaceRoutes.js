import express from 'express';
import cookieParser from 'cookie-parser';
import { authorize, protect, requireDatabase } from '../middleware/authMiddleware.js';
import * as services from '../controllers/serviceController.js';
import * as incidents from '../controllers/incidentController.js';
import { summary } from '../controllers/dashboardController.js';
import { validateId } from '../validators/workspaceValidator.js';
import { handle } from '../utils/http.js';

const router = express.Router();
const admin = authorize('admin');
const session = [cookieParser(), requireDatabase, protect, express.json({ limit: '128kb' })];

router.use(['/dashboard', '/users', '/services', '/incidents'], ...session, (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
router.param('id', validateId);
router.get('/dashboard/summary', handle(summary));
router.get('/users', handle(services.listUsers));
router.get('/services', handle(services.listServices));
router.get('/services/:id', handle(services.getService));
router.post('/services', admin, handle(services.createService));
router.patch('/services/:id', admin, handle(services.updateService));

router.get('/incidents', handle(incidents.list));
router.post('/incidents', handle(incidents.create));
router.get('/incidents/:id', handle(incidents.detail));
router.patch('/incidents/:id', handle(incidents.edit));
router.delete('/incidents/:id', admin, handle(incidents.remove));
router.patch('/incidents/:id/status', handle(incidents.status));
router.patch('/incidents/:id/assign', handle(incidents.assign));
router.post('/incidents/:id/comments', handle(incidents.addComment));
router.get('/incidents/:id/activity', handle(incidents.activity));

export default router;
