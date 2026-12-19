import { getPool } from '../db/pool.js';
import { logger } from '../utils/logger.js';

export async function recordAuditEvent({ eventType, actor = null, ipAddress = null, metadata = {}, persist = true }) {
  logger.info({ eventType, actor, ipAddress, metadata }, 'security_audit_event');

  if (!persist) {
    return;
  }

  try {
    const pool = getPool();
    await pool.query(
      `INSERT INTO audit_logs (event_type, actor, ip_address, metadata) VALUES ($1, $2, $3, $4)`,
      [eventType, actor, ipAddress, JSON.stringify(metadata)],
    );
  } catch (err) {
    logger.warn({ err: err.message, eventType }, 'Failed to persist audit event to database');
  }
}
