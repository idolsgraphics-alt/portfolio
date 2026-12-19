import { checkDbHealth } from '../db/pool.js';
import { checkStorageHealth } from '../services/objectStorage.js';
import { countUploads, getUploadBinary, listUploads } from '../services/uploadStore.js';
import { ApiError } from '../utils/ApiError.js';
import { logger } from '../utils/logger.js';

export function createPortfolioController({
  dbHealthCheck = checkDbHealth,
  storageHealthCheck = checkStorageHealth,
  fetchUploads = listUploads,
  fetchTotalUploads = countUploads,
  fetchUploadBinary = getUploadBinary,
} = {}) {
  return {
    getHealth(_req, res) {
      return res.json({ status: 'ok' });
    },

    async getReady(_req, res) {
      const status = { db: 'disconnected', storage: 'disconnected' };
      try {
        await dbHealthCheck();
        status.db = 'connected';
        await storageHealthCheck();
        status.storage = 'connected';
        return res.json({ status: 'ready', ...status });
      } catch (err) {
        logger.error({ err: err.message, status }, 'Readiness check failed');
        return res.status(503).json({ status: 'not_ready', ...status });
      }
    },

    async getUploads(req, res, next) {
      try {
        const { limit, offset } = req.validatedQuery;
        const [uploads, total] = await Promise.all([
          fetchUploads({ limit, offset }),
          fetchTotalUploads(),
        ]);

        return res.json({
          uploads,
          pagination: { limit, offset, total },
        });
      } catch (err) {
        return next(err);
      }
    },

    async serveUploadBinary(req, res, next) {
      try {
        const { fileName } = req.validatedParams;
        const asset = await fetchUploadBinary(fileName);
        if (!asset) {
          throw ApiError.notFound('Image not found.');
        }

        res.setHeader('Content-Type', asset.mimeType);
        res.setHeader('Content-Disposition', 'inline');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        return res.send(asset.imageData);
      } catch (err) {
        return next(err);
      }
    },
  };
}
