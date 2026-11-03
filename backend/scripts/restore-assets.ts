/**
 * Boot-time restore of files that live outside the database. Run BEFORE the server starts:   npm run restore:assets
 *
 * Why: on hosts with a disk that is wiped on every restart/deploy (e.g. Render free), UPLOAD_DIR comes back empty
 * while the database still points at seed/*.webp and the favicon set. This puts the starter pictures and the
 * favicon back from files committed in the repo.
 *
 * Safe to run on every start:
 *   - never touches the database,
 *   - never overwrites a file that already exists,
 *   - logs one line per action.
 * Limits: pictures uploaded through the admin and a favicon changed in the admin cannot be restored (they are not in the
 * repo); the favicon is rebuilt from the original logo icon.
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { paths } from '../src/config/env'; // also loads ENV_FILE / .env and applies the production folder safety checks
import { FAVICON_FILES, generateFaviconSet } from '../src/common/favicon';

const seedAssetsDir = path.join(paths.backendRoot, 'prisma', 'seed-assets');
const seedTarget = path.join(paths.uploadDir, 'seed');
const faviconTarget = path.join(paths.uploadDir, '_favicon');
const FAVICON_SOURCE = 'ACR-Logo-icon.webp'; // same source the content seed uses

const log = (msg: string) => console.log(`[restore:assets] ${msg}`);

function ensureDir(dir: string, label: string) {
  if (fs.existsSync(dir)) return log(`ok      ${label} exists: ${dir}`);
  fs.mkdirSync(dir, { recursive: true });
  log(`created ${label}: ${dir}`);
}

/** Copy a file only when the destination does not exist. */
function copyIfMissing(from: string, to: string, label: string) {
  if (fs.existsSync(to)) return log(`skip    ${label} (already there)`);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to, fs.constants.COPYFILE_EXCL); // EXCL = fail instead of overwrite
  log(`restored ${label}`);
}

async function main() {
  ensureDir(paths.uploadDir, 'UPLOAD_DIR');
  ensureDir(paths.privateDir, 'PRIVATE_DIR');

  // 1. starter pictures: prisma/seed-assets/* -> UPLOAD_DIR/seed/*
  if (!fs.existsSync(seedAssetsDir)) {
    log(`WARNING seed-assets folder not found (${seedAssetsDir}); pictures not restored`);
  } else {
    for (const file of fs.readdirSync(seedAssetsDir)) {
      const from = path.join(seedAssetsDir, file);
      if (fs.statSync(from).isFile()) copyIfMissing(from, path.join(seedTarget, file), `seed/${file}`);
    }
  }

  // 2. favicon set: build it only when some file is missing, and copy in only the missing ones
  const missing = FAVICON_FILES.filter((f) => !fs.existsSync(path.join(faviconTarget, f)));
  if (missing.length === 0) {
    log('skip    _favicon set (already there)');
  } else {
    const source = path.join(seedAssetsDir, FAVICON_SOURCE);
    if (!fs.existsSync(source)) {
      log(`WARNING ${FAVICON_SOURCE} not found; favicon not restored`);
    } else {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'acr-favicon-'));
      try {
        const ok = await generateFaviconSet(fs.readFileSync(source), tmp);
        if (!ok) log('WARNING sharp unavailable; favicon not restored (re-save the favicon in admin settings)');
        else for (const f of missing) copyIfMissing(path.join(tmp, f), path.join(faviconTarget, f), `_favicon/${f}`);
      } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
      }
    }
  }
  log('done');
}

main().catch((err) => {
  // Never block the server from starting just because a picture could not be restored.
  console.error('[restore:assets] FAILED:', err instanceof Error ? err.message : err);
  process.exit(0);
});
