import crypto from 'node:crypto';

export function ensureCsrfToken(req, _res, next) {
  if (req.session && !req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }
  next();
}

function safeTokenEquals(expected, provided) {
  if (typeof expected !== 'string' || typeof provided !== 'string') {
    return false;
  }
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(provided, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyCsrf(req, res, next) {
  const sessionToken = req.session?.csrfToken;
  const submittedToken = req.get('x-csrf-token') || req.body?.csrfToken;

  if (!safeTokenEquals(sessionToken, submittedToken)) {
    return res.status(403).json({
      error: 'Your form session expired. Reload the page and try again.',
    });
  }
  return next();
}
