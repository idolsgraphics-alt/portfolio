import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import express from 'express';
import { fileTypeFromBuffer } from 'file-type';
import multer from 'multer';
import { requireAdmin } from '../middleware/auth.js';
import { verifyCsrf } from '../middleware/csrf.js';
import { loginLimiter } from '../middleware/rateLimit.js';
import { findAdminByUsername } from '../services/adminStore.js';
import {
  ALLOWED_TARGETS,
  MIME_EXTENSIONS,
  createUpload,
  deleteUpload,
  isValidFileName,
  isValidTarget,
  listUploads,
} from '../services/uploadStore.js';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
// Dummy bcrypt hash used to keep response timing uniform when username is not found
const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO6g9lE7h8l9hJ6V6k8V8n9p0q1r2s3t4';

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
});

export function createAdminRouter({
  findAdmin = findAdminByUsername,
  getUploads = listUploads,
} = {}) {
  const router = express.Router();

  router.get('/api/admin/session', async (req, res, next) => {
    try {
      const authenticated = Boolean(req.session?.adminLoggedIn);
      const uploads = authenticated ? await getUploads() : [];
      return res.json({
        authenticated,
        username: authenticated ? req.session.adminUsername || null : null,
        csrfToken: req.session.csrfToken,
        targets: ALLOWED_TARGETS,
        uploads,
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/api/admin/login', loginLimiter, verifyCsrf, async (req, res, next) => {
    try {
      const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      const admin = username ? await findAdmin(username) : null;
      const hashToCheck = admin ? admin.password_hash : DUMMY_BCRYPT_HASH;
      const passwordMatches = await bcrypt.compare(password, hashToCheck);

      if (!admin || !passwordMatches) {
        return res.status(401).json({ error: 'Incorrect username or password.' });
      }

      req.session.regenerate((regenErr) => {
        if (regenErr) {
          return next(regenErr);
        }
        req.session.adminLoggedIn = true;
        req.session.adminId = admin.id;
        req.session.adminUsername = admin.username;
        req.session.csrfToken = crypto.randomBytes(32).toString('hex');
        return req.session.save(async (saveErr) => {
          if (saveErr) {
            return next(saveErr);
          }
          try {
            const uploads = await getUploads();
            return res.json({
              authenticated: true,
              username: admin.username,
              csrfToken: req.session.csrfToken,
              targets: ALLOWED_TARGETS,
              uploads,
            });
          } catch (listErr) {
            return next(listErr);
          }
        });
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/api/admin/logout', requireAdmin, verifyCsrf, (req, res, next) => {
    req.session.destroy((err) => {
      if (err) {
        return next(err);
      }
      res.clearCookie('portfolio.sid');
      return res.json({ ok: true });
    });
  });

  router.post(
    '/api/admin/uploads',
    requireAdmin,
    verifyCsrf,
    uploadMiddleware.single('image'),
    async (req, res, next) => {
      try {
        const target = typeof req.body?.target === 'string' ? req.body.target : '';
        const alt = typeof req.body?.alt === 'string' ? req.body.alt : '';

        if (!isValidTarget(target)) {
          return res.status(400).json({ error: 'Choose a valid portfolio section.' });
        }

        if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
          return res.status(400).json({ error: 'Choose an image to upload.' });
        }

        const detected = await fileTypeFromBuffer(req.file.buffer);
        const ext = detected ? MIME_EXTENSIONS[detected.mime] : undefined;

        if (!detected || !ext) {
          return res.status(400).json({ error: 'Only JPG, PNG, WEBP, and GIF images are supported.' });
        }

        const upload = await createUpload({
          target,
          alt,
          mimeType: detected.mime,
          ext,
          buffer: req.file.buffer,
        });

        return res.status(201).json({
          message: `Image added to ${ALLOWED_TARGETS[target]}.`,
          upload,
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.delete('/api/admin/uploads/:fileName', requireAdmin, verifyCsrf, async (req, res, next) => {
    try {
      const { fileName } = req.params;
      if (!isValidFileName(fileName)) {
        return res.status(400).json({ error: 'Invalid upload file name.' });
      }

      const deleted = await deleteUpload(fileName);
      if (!deleted) {
        return res.status(404).json({ error: 'That uploaded image could not be found.' });
      }

      return res.json({ message: 'Image removed.' });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
