import multer from 'multer';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Endpoint not found.' });
  }
  return res.status(404).send('Not found');
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Images must be smaller than 10 MB.' });
    }
    return res.status(400).json({ error: 'The image could not be uploaded. Please try again.' });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }

  console.error('Unhandled error:', err);
  return res.status(500).json({
    error: env.isProd ? 'Internal server error.' : err.message || 'Internal server error.',
  });
}
