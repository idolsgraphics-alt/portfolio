import express from 'express';
import { createPortfolioController } from '../controllers/portfolioController.js';
import { validateRequest } from '../middleware/validate.js';
import { fileNameParamSchema, paginationQuerySchema } from '../validation/schemas.js';

export function createPortfolioRouter(deps = {}) {
  const router = express.Router();
  const controller = createPortfolioController(deps);

  router.get('/api/health', controller.getHealth);
  router.get('/api/ready', controller.getReady);
  router.get('/api/uploads', validateRequest({ query: paginationQuerySchema }), controller.getUploads);
  router.get('/uploads/:fileName', validateRequest({ params: fileNameParamSchema }), controller.serveUploadBinary);

  return router;
}
