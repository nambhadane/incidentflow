import User from '../models/User.js';
import { cookieName, verifySession } from '../utils/token.js';
import { isDatabaseReady } from '../config/db.js';

export async function requireDatabase(req, res, next) {
  if (!(await isDatabaseReady())) return res.status(503).json({ error: 'Database unavailable.' });
  next();
}

export async function protect(req, res, next) {
  const reject = () => res.status(401).json({ error: 'Please sign in.' });
  let id;
  try {
    id = verifySession(req.cookies[cookieName], req.app.locals.config);
  } catch {
    return reject();
  }
  try {
    req.user = await User.findOne({ _id: id, isActive: true });
    if (!req.user) return reject();
    next();
  } catch (error) {
    next(error);
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Please sign in.' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Access denied.' });
    next();
  };
}
