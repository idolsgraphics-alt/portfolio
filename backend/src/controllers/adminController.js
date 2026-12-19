import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { createLoginTracker } from '../middleware/loginProtection.js';
import { recordAuditEvent } from '../services/auditService.js';
import {
  findAdminById,
  findAdminByUsername,
  updateAdminCredentials,
} from '../services/adminStore.js';
import { sanitizeAndOptimizeImage } from '../services/imageProcessor.js';
import {
  ALLOWED_TARGETS,
  countUploads,
  createUpload,
  deleteUpload,
  listUploads,
} from '../services/uploadStore.js';
import { ApiError } from '../utils/ApiError.js';

// Dummy bcrypt hash keeps response timing uniform when username is not found
const DUMMY_BCRYPT_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO6g9lE7h8l9hJ6V6k8V8n9p0q1r2s3t4';

export function createAdminController({
  findAdmin = findAdminByUsername,
  findAdminByPk = findAdminById,
  saveAdminCredentials = updateAdminCredentials,
  getUploads = listUploads,
  getUploadCount = countUploads,
  saveUpload = createUpload,
  removeUpload = deleteUpload,
  processImage = sanitizeAndOptimizeImage,
  audit = recordAuditEvent,
  persistAudit = true,
  maxStoredUploads = env.maxStoredUploads,
} = {}) {
  const loginTracker = createLoginTracker();

  return {
    async getSession(req, res, next) {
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
    },

    async login(req, res, next) {
      try {
        const { username, password } = req.validatedBody;
        const ip = req.ip;

        loginTracker.assertNotLocked(ip, username);

        const admin = await findAdmin(username);
        const hashToCheck = admin ? admin.password_hash : DUMMY_BCRYPT_HASH;
        const passwordMatches = await bcrypt.compare(password, hashToCheck);

        if (!admin || !passwordMatches) {
          await loginTracker.recordFailure(ip, username);
          await audit({
            eventType: 'login_failed',
            actor: username,
            ipAddress: ip,
            persist: persistAudit,
          });
          throw ApiError.unauthorized('Incorrect username or password.');
        }

        loginTracker.clearFailures(ip, username);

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
              await audit({
                eventType: 'login_success',
                actor: admin.username,
                ipAddress: ip,
                persist: persistAudit,
              });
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
    },

    async logout(req, res, next) {
      const actor = req.session?.adminUsername || null;
      const ip = req.ip;

      req.session.destroy(async (err) => {
        if (err) {
          return next(err);
        }
        await audit({
          eventType: 'logout',
          actor,
          ipAddress: ip,
          persist: persistAudit,
        });
        res.clearCookie('portfolio.sid');
        return res.json({ ok: true });
      });
    },

    async updateCredentials(req, res, next) {
      try {
        const { currentPassword, newUsername, newPassword } = req.validatedBody;
        const adminId = req.session?.adminId;
        const ip = req.ip;

        const admin = await findAdminByPk(adminId);
        if (!admin) {
          throw ApiError.unauthorized('Session expired. Please sign in again.');
        }

        const currentPasswordValid = await bcrypt.compare(currentPassword, admin.password_hash);
        if (!currentPasswordValid) {
          await audit({
            eventType: 'credentials_update_failed',
            actor: admin.username,
            ipAddress: ip,
            persist: persistAudit,
          });
          throw ApiError.unauthorized('Current password is incorrect.');
        }

        const usernameChanged = Boolean(newUsername && newUsername !== admin.username);
        const passwordChanged = Boolean(newPassword && newPassword.length > 0);

        if (!usernameChanged && !passwordChanged) {
          throw ApiError.badRequest('Enter a new username or a new password to update.');
        }

        const passwordHash = passwordChanged ? await bcrypt.hash(newPassword, 12) : null;
        const updated = await saveAdminCredentials({
          id: admin.id,
          username: usernameChanged ? newUsername : null,
          passwordHash,
        });

        if (!updated) {
          throw ApiError.notFound('Admin account could not be found.');
        }

        req.session.regenerate((regenErr) => {
          if (regenErr) {
            return next(regenErr);
          }
          req.session.adminLoggedIn = true;
          req.session.adminId = updated.id;
          req.session.adminUsername = updated.username;
          req.session.csrfToken = crypto.randomBytes(32).toString('hex');

          return req.session.save(async (saveErr) => {
            if (saveErr) {
              return next(saveErr);
            }
            try {
              await audit({
                eventType: 'credentials_updated',
                actor: updated.username,
                ipAddress: ip,
                metadata: { usernameChanged, passwordChanged },
                persist: persistAudit,
              });

              return res.json({
                message: 'Admin credentials updated.',
                username: updated.username,
                csrfToken: req.session.csrfToken,
              });
            } catch (auditErr) {
              return next(auditErr);
            }
          });
        });
      } catch (err) {
        return next(err);
      }
    },

    async uploadImage(req, res, next) {
      try {
        const { target, alt } = req.validatedBody;

        if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
          throw ApiError.badRequest('Choose an image to upload.');
        }

        const currentCount = await getUploadCount();
        if (currentCount >= maxStoredUploads) {
          throw ApiError.badRequest(
            `Upload limit reached (${maxStoredUploads} images). Remove an existing upload before adding more.`,
          );
        }

        const processed = await processImage(req.file.buffer);
        const upload = await saveUpload({
          target,
          alt,
          mimeType: processed.mimeType,
          ext: processed.ext,
          buffer: processed.buffer,
        });

        await audit({
          eventType: 'upload_created',
          actor: req.session?.adminUsername || null,
          ipAddress: req.ip,
          metadata: {
            fileName: upload.fileName,
            target: upload.target,
            width: processed.width,
            height: processed.height,
          },
          persist: persistAudit,
        });

        return res.status(201).json({
          message: `Image added to ${ALLOWED_TARGETS[target]}.`,
          upload,
        });
      } catch (err) {
        return next(err);
      }
    },

    async deleteImage(req, res, next) {
      try {
        const { fileName } = req.validatedParams;
        const deleted = await removeUpload(fileName);
        if (!deleted) {
          throw ApiError.notFound('That uploaded image could not be found.');
        }

        await audit({
          eventType: 'upload_deleted',
          actor: req.session?.adminUsername || null,
          ipAddress: req.ip,
          metadata: { fileName },
          persist: persistAudit,
        });

        return res.json({ message: 'Image removed.' });
      } catch (err) {
        return next(err);
      }
    },
  };
}
