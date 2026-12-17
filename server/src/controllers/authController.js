import { authenticate, profile, registerMember } from '../services/authService.js';
import { clearSession, setSession } from '../utils/token.js';

export async function register(req, res) {
  const config = req.app.locals.config;
  const user = await registerMember(req.body, config.BCRYPT_SALT_ROUNDS);
  if (!user) return res.status(409).json({ error: 'An account with this email already exists.' });
  setSession(res, user, config);
  res.status(201).json({ user: profile(user) });
}

export async function login(req, res) {
  const user = await authenticate(req.body);
  if (!user) return res.status(401).json({ error: 'Invalid email or password.' });
  setSession(res, user, req.app.locals.config);
  res.json({ user: profile(user) });
}

export function me(req, res) {
  res.json({ user: profile(req.user) });
}

export function logout(req, res) {
  clearSession(res, req.app.locals.config);
  res.json({ message: 'Signed out.' });
}
