import express from 'express';
import { checkDbHealth } from '../db/pool.js';
import { getUploadBinary, listUploads } from '../services/uploadStore.js';

export function createPortfolioRouter() {
  const router = express.Router();

  router.get('/api/health', async (_req, res) => {
    try {
      await checkDbHealth();
      return res.json({ status: 'ok', db: 'connected' });
    } catch (err) {
      console.error('Database health check failed:', err.message);
      return res.status(503).json({ status: 'error', db: 'disconnected' });
    }
  });

  router.get('/api/uploads', async (_req, res, next) => {
    try {
      const uploads = await listUploads();
      return res.json({ uploads });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/uploads/:fileName', async (req, res, next) => {
    try {
      const asset = await getUploadBinary(req.params.fileName);
      if (!asset) {
        return res.status(404).send('Image not found');
      }

      res.setHeader('Content-Type', asset.mimeType);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.send(asset.imageData);
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
