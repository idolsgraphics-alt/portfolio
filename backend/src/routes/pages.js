import path from 'node:path';
import express from 'express';
import { FRONTEND_DIR } from '../config/env.js';

export function createPagesRouter() {
  const router = express.Router();

  router.get('/', (_req, res) => {
    res.sendFile(path.join(FRONTEND_DIR, 'index.html'));
  });

  router.get(['/admin', '/admin.html'], (_req, res) => {
    res.sendFile(path.join(FRONTEND_DIR, 'admin.html'));
  });

  return router;
}
