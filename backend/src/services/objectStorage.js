import { Files } from 'files-sdk';
import { neon } from 'files-sdk/neon';
import { env } from '../config/env.js';

let filesClient = null;

export function getObjectStorage() {
  if (!filesClient) {
    filesClient = new Files({
      adapter: neon({
        bucket: env.neonStorageBucket,
        endpoint: env.awsEndpointUrlS3 || undefined,
        region: env.awsRegion || undefined,
        accessKeyId: env.awsAccessKeyId || undefined,
        secretAccessKey: env.awsSecretAccessKey || undefined,
      }),
    });
  }
  return filesClient;
}

export async function putObject({ key, buffer, contentType }) {
  const files = getObjectStorage();
  return files.upload(key, buffer, {
    contentType,
    cacheControl: 'public, max-age=31536000, immutable',
  });
}

export async function getObjectBuffer(key) {
  const files = getObjectStorage();
  const stored = await files.download(key);
  const arrayBuffer = await stored.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    contentType: stored.contentType,
  };
}

export async function removeObject(key) {
  const files = getObjectStorage();
  await files.delete(key);
}

export async function checkStorageHealth() {
  const files = getObjectStorage();
  await files.list({ limit: 1 });
}
