import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { BACKEND_DIR, FRONTEND_DIR, ROOT_DIR } from '../src/config/env.js';

function collectJsFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      results.push(full);
    }
  }
  return results;
}

function main() {
  const jsDirs = [
    path.join(BACKEND_DIR, 'src'),
    path.join(BACKEND_DIR, 'scripts'),
    path.join(FRONTEND_DIR, 'js'),
  ];

  const files = jsDirs.flatMap((dir) => collectJsFiles(dir));
  for (const file of files) {
    execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  }

  const requiredFiles = [
    path.join(ROOT_DIR, 'neon.ts'),
    path.join(ROOT_DIR, 'render.yaml'),
    path.join(FRONTEND_DIR, 'index.html'),
    path.join(FRONTEND_DIR, 'admin.html'),
    path.join(FRONTEND_DIR, '404.html'),
    path.join(FRONTEND_DIR, 'css', 'style.css'),
    path.join(FRONTEND_DIR, 'js', 'config.js'),
    path.join(FRONTEND_DIR, 'robots.txt'),
    path.join(FRONTEND_DIR, 'sitemap.xml'),
    path.join(FRONTEND_DIR, 'vendor', 'bootstrap', 'css', 'bootstrap.min.css'),
    path.join(FRONTEND_DIR, 'vendor', 'bootstrap', 'js', 'bootstrap.bundle.min.js'),
    path.join(BACKEND_DIR, 'node_modules', 'bootstrap', 'dist', 'css', 'bootstrap.min.css'),
    path.join(BACKEND_DIR, 'node_modules', 'bootstrap', 'dist', 'js', 'bootstrap.bundle.min.js'),
  ];

  for (const required of requiredFiles) {
    if (!fs.existsSync(required)) {
      throw new Error(`Missing required build asset: ${required}`);
    }
  }

  console.log(`Build verification passed: ${files.length} JS files syntax-checked and ${requiredFiles.length} assets verified.`);
}

main();
