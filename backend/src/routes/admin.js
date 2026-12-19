import express from 'express';
import multer from 'multer';
import { createAdminController } from '../controllers/adminController.js';
import { requireAdmin } from '../middleware/auth.js';
import { verifyCsrf } from '../middleware/csrf.js';
import { loginLimiter } from '../middleware/rateLimit.js';
import { validateRequest } from '../middleware/validate.js';
import {
  fileNameParamSchema,
  loginSchema,
  updateCredentialsSchema,
  uploadBodySchema,
} from '../validation/schemas.js';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
});

export function createAdminRouter(deps = {}) {
  const router = express.Router();
  const controller = createAdminController(deps);

  router.get('/api/admin/session', controller.getSession);
  router.post(
    '/api/admin/login',
    loginLimiter,
    verifyCsrf,
    validateRequest({ body: loginSchema }),
    controller.login,
  );
  router.post('/api/admin/logout', requireAdmin, verifyCsrf, controller.logout);
  router.put(
    '/api/admin/credentials',
    requireAdmin,
    verifyCsrf,
    validateRequest({ body: updateCredentialsSchema }),
    controller.updateCredentials,
  );
  router.post(
    '/api/admin/uploads',
    requireAdmin,
    verifyCsrf,
    uploadMiddleware.single('image'),
    validateRequest({ body: uploadBodySchema }),
    controller.uploadImage,
  );
  router.delete(
    '/api/admin/uploads/:fileName',
    requireAdmin,
    verifyCsrf,
    validateRequest({ params: fileNameParamSchema }),
    controller.deleteImage,
  );

  return router;
}
