import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { register, login, me, logout } from '../controllers/authController.js';
import { protect, requireDatabase } from '../middleware/authMiddleware.js';
import { loginSchema, registerSchema, validate } from '../validators/authValidator.js';

export function authRoutes() {
  const router = Router();
  router.use(rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many requests. Try again in a minute.' },
  }));
  const attempts = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 15,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many attempts. Try again in 15 minutes.' },
  });

  // Express 4 needs rejected promises forwarded to the error handler.
  const handle = action => (req, res, next) => action(req, res).catch(next);
  router.post('/register', attempts, validate(registerSchema), requireDatabase, handle(register));
  router.post('/login', attempts, validate(loginSchema), requireDatabase, handle(login));
  router.get('/me', requireDatabase, protect, me);
  router.post('/logout', logout);
  return router;
}
