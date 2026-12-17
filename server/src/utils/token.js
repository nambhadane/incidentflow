import jwt from 'jsonwebtoken';

const lifetimeSeconds = 60 * 60 * 8;
const algorithm = 'HS256';
export const cookieName = 'incidentflow_session';

function cookieOptions(config) {
  return {
    httpOnly: true,
    secure: config.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  };
}

export function setSession(res, user, config) {
  const token = jwt.sign({}, config.JWT_SECRET, {
    subject: user.id, algorithm, expiresIn: lifetimeSeconds,
  });
  res.cookie(cookieName, token, { ...cookieOptions(config), maxAge: lifetimeSeconds * 1000 });
}

export function clearSession(res, config) {
  res.clearCookie(cookieName, cookieOptions(config));
}

export function verifySession(token, config) {
  const claims = jwt.verify(token, config.JWT_SECRET, { algorithms: [algorithm] });
  if (!claims.exp || !/^[a-f0-9]{24}$/.test(claims.sub)) throw new Error('Invalid session');
  return claims.sub;
}
