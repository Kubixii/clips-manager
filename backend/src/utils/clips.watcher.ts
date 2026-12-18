import { CLIPS_BASE_PATH, CLIPS_COMPRESSED_PATH, CLIPS_TRIMMED_PATH } from '../models/consts';
import { CLIP_TYPES, Clip } from '@shared/clips.types';

import { PassThrough } from 'node:stream';
import chokidar from 'chokidar';
import { createHash } from 'node:crypto';
import ffmpeg from 'fluent-ffmpeg';
import fs from 'node:fs';
import { getClipsDB } from '../config/database';
import path from 'path';

const VIDEO_EXTENSIONS = new Set(['.mp4', '.mov', '.mkv', '.webm', '.avi', '.m4v']);
const APP_TIME_ZONE = 'Europe/Warsaw';

const DIR_TO_RELATIVE_PATH = new Map<string, string>([
  [path.resolve(CLIPS_BASE_PATH), '/clips'],
  [path.resolve(CLIPS_TRIMMED_PATH), '/clips/trimmed'],
  [path.resolve(CLIPS_COMPRESSED_PATH), '/clips/compressed'],
]);

const DIR_TO_CLIP_TYPE = new Map<string, CLIP_TYPES>([
  [path.resolve(CLIPS_BASE_PATH), CLIP_TYPES.ORIGINAL],
  [path.resolve(CLIPS_TRIMMED_PATH), CLIP_TYPES.TRIM],
  [path.resolve(CLIPS_COMPRESSED_PATH), CLIP_TYPES.COMPRESS],
]);

function normalizeFilePath(filePath: string): string {
  return path.resolve(filePath).replaceAll('\\', '/');
}

function formatDateInTimeZone(ms: number, timeZone: string = APP_TIME_ZONE): string {
  const formatted = new Intl.DateTimeFormat('sv-SE', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(ms));

  return formatted.replace(' ', 'T');
}

function isSupportedVideoFile(fileName: string): boolean {
  if (fileName.startsWith('.')) return false;
  const ext = path.extname(fileName).toLowerCase();
  return VIDEO_EXTENSIONS.has(ext);
}

function renderSyncProgress(current: number, total: number, added: number, currentFile?: string) {
  const percent = total > 0 ? Math.round((current / total) * 100) : 100;
  const barWidth = 20;
  const filled = Math.round((percent / 100) * barWidth);
  const bar = `${'█'.repeat(filled)}${'░'.repeat(barWidth - filled)}`;
  const suffix = currentFile ? ` (${currentFile})` : '';
  const line = `[Sync] [${bar}] ${percent}% (${current}/${total}, dodano: ${added})${suffix}`;

  if (process.stdout.isTTY) {
    process.stdout.write(`\r${line}\x1b[K`);
  } else {
    console.log(line);
  }
}

async function waitForStableFileSize(
  filePath: string,
  requiredStableChecks = 3,
  intervalMs = 500,
  maxWaitMs = 30000,
): Promise<number> {
  const deadline = Date.now() + maxWaitMs;
  let lastSize = -1;
  let stableCount = 0;

  while (Date.now() < deadline) {
    if (!fs.existsSync(filePath)) {
      throw new Error(`File disappeared while waiting for stable size: ${filePath}`);
    }

    const stat = await fs.promises.stat(filePath);
    const currentSize = stat.size;

    if (currentSize > 0 && currentSize === lastSize) {
      stableCount += 1;
      if (stableCount >= requiredStableChecks) {
        return currentSize;
      }
    } else {
      lastSize = currentSize;
      stableCount = 0;
    }

    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }

  throw new Error(`Timed out waiting for stable file size: ${filePath}`);
}

export async function syncExistingClips(): Promise<void> {
  const dirs = [CLIPS_BASE_PATH, CLIPS_TRIMMED_PATH, CLIPS_COMPRESSED_PATH];
  const db = getClipsDB();
  await db.read();

  const existingClips = db.data.clips ?? [];
  const existingPaths = new Set(existingClips.map((c) => normalizeFilePath(c.path)));
  const existingHashes = new Set(existingClips.map((c) => c.hash));
  const candidateFiles: { fullPath: string; fileName: string }[] = [];

  for (const dirPath of dirs) {
    if (!fs.existsSync(dirPath)) {
      console.error(`[Sync Error] Path ${dirPath} DOES NOT exist in container!`);
      continue;
    }

    const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });
    for (const dirent of entries) {
      if (!dirent.isFile()) continue;
      if (!isSupportedVideoFile(dirent.name)) continue;

      const fullPath = path.join(dirPath, dirent.name);
      const normalizedPath = normalizeFilePath(fullPath);

      if (existingPaths.has(normalizedPath)) {
        continue;
      }

      candidateFiles.push({ fullPath, fileName: dirent.name });
    }
  }

  console.log(`[Sync] Plików do obróbki: ${candidateFiles.length}`);

  const newEntries: Clip[] = [];
  let processed = 0;

  for (const { fullPath, fileName } of candidateFiles) {
    const normalizedPath = normalizeFilePath(fullPath);
    processed += 1;
    renderSyncProgress(processed - 1, candidateFiles.length, newEntries.length, fileName);

    try {
      await waitForFileUnlocked(fullPath);
      await waitForStableFileSize(fullPath);
      const clip = await buildClipEntry(fullPath);

      if (!existingHashes.has(clip.hash)) {
        newEntries.push(clip);
        existingPaths.add(normalizedPath);
        existingHashes.add(clip.hash);
      }
    } catch (err) {
      if (process.stdout.isTTY) process.stdout.write('\n');
      console.error(`[Sync Error] Failed to index ${fileName}:`, err);
    }

    renderSyncProgress(processed, candidateFiles.length, newEntries.length, fileName);
  }

  if (process.stdout.isTTY && candidateFiles.length > 0) {
    process.stdout.write('\n');
  }

  if (newEntries.length > 0) {
    await db.update(({ clips }: { clips: Clip[] }) => {
      clips.push(...newEntries);
    });
  }

  console.log(`[Sync] Initial scan complete. Added ${newEntries.length} clip(s).`);
}

export function startClipsWatcher() {
  for (const dirPath of [CLIPS_BASE_PATH, CLIPS_TRIMMED_PATH, CLIPS_COMPRESSED_PATH]) {
    if (!fs.existsSync(dirPath)) {
      console.error(`[Watcher Error] Path ${dirPath} DOES NOT exist in container!`);
    }
  }

  const watcher = chokidar.watch([CLIPS_BASE_PATH, CLIPS_TRIMMED_PATH, CLIPS_COMPRESSED_PATH], {
    ignored: /(^|[\/\\])\../,
    persistent: true,
    ignoreInitial: true,
    usePolling: true,
    interval: 500,
    binaryInterval: 1000,
    depth: 0,
    awaitWriteFinish: {
      stabilityThreshold: 2000,
      pollInterval: 100,
    },
  });

  watcher.on('add', async (filePath) => {
    const fileName = path.basename(filePath);
    if (!isSupportedVideoFile(fileName)) return;

    console.log(`[Watcher] New file added: ${fileName}`, filePath);

    try {
      await waitForFileUnlocked(filePath);
      await waitForStableFileSize(filePath);
      await createDatabaseEntry(filePath);
    } catch (err) {
      console.error(`[Watcher Error] Failed to process ${fileName}:`, err);
    }
  });

  watcher.on('unlink', async (filePath) => {
    const fileName = path.basename(filePath);
    console.log(`[Watcher] File removed: ${fileName}`);

    try {
      await removeClipEntry(filePath);
    } catch (err) {
      console.error(`[Watcher Error] Failed to process ${fileName}:`, err);
    }
  });

  watcher.on('error', (error) => {
    console.error(`[Watcher Error] ${error}`);
  });

  console.log(`[Watcher] Watching directory`);
  return watcher;
}

async function waitForFileUnlocked(filePath: string, retries = 15, delayMs = 500): Promise<void> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const handle = await fs.promises.open(filePath, 'r');
      await handle.close();
      return;
    } catch (err: any) {
      const isLocked = err?.code === 'EBUSY' || err?.code === 'EPERM';
      if (!isLocked || attempt === retries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

async function buildClipEntry(filePath: string): Promise<Clip> {
  const stat = fs.statSync(filePath);
  const fileName = path.basename(filePath);
  const hash = await getFileHash(filePath);
  const length = await getVideoDuration(filePath);
  const thumbnail = await createThumbnailWithRetry(filePath, length);
  const relativePath = getRelativeDirPath(filePath);

  const createdMs = stat.birthtimeMs > 0 ? stat.birthtimeMs : stat.mtimeMs;
  const normalizedPath = normalizeFilePath(filePath);

  return {
    type: selectClipType(filePath),
    hash,
    filename: fileName,
    length,
    filesize: stat.size,
    thumbnail,
    created_at: formatDateInTimeZone(createdMs),
    timestamp: Math.floor(createdMs),
    path: normalizedPath,
    relativePath,
  };
}

async function createDatabaseEntry(filePath: string): Promise<void> {
  const entry = await buildClipEntry(filePath);
  const db = getClipsDB();

  await db.update(({ clips }: { clips: Clip[] }) => {
    const alreadyExists = clips.some(
      (c) => normalizeFilePath(c.path) === entry.path || c.hash === entry.hash,
    );
    if (!alreadyExists) {
      clips.push(entry);
    }
  });
}

async function getFileHash(filePath: string): Promise<string> {
  const hash = createHash('sha256');
  const stream = fs.createReadStream(filePath);

  for await (const chunk of stream) {
    hash.update(chunk);
  }

  return hash.digest('hex');
}

function getVideoDuration(filePath: string): Promise<number> {
  return new Promise((resolve) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err) {
        resolve(0);
        return;
      }
      const duration = metadata?.format?.duration;
      resolve(typeof duration === 'number' && Number.isFinite(duration) ? duration : 0);
    });
  });
}

async function createThumbnailWithRetry(
  videoPath: string,
  durationSec: number,
  attempts = 3,
  retryDelayMs = 400,
): Promise<string> {
  const seekSec = durationSec > 0 ? Math.min(1, Math.max(0, durationSec * 0.25)) : 0;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    const thumb = await createThumbnailBase64(videoPath, seekSec);
    if (thumb) {
      return thumb;
    }

    if (attempt < attempts) {
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    }
  }

  return '';
}

function createThumbnailBase64(videoPath: string, seekSec: number = 1): Promise<string> {
  console.log('[Thumb] Starting for:', videoPath, `at ${seekSec}s`);
  return new Promise<string>((resolve) => {
    const chunks: Buffer[] = [];
    const outputStream = new PassThrough();

    outputStream.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
    });

    outputStream.on('end', () => {
      if (chunks.length === 0) {
        resolve('');
        return;
      }
      const base64 = Buffer.concat(chunks).toString('base64');
      resolve(`data:image/jpeg;base64,${base64}`);
    });

    outputStream.on('error', (err) => {
      console.error('[Thumbnail Stream Error]', err);
      resolve('');
    });

    ffmpeg(videoPath)
      .seekInput(seekSec)
      .frames(1)
      .size('320x?')
      .format('image2')
      .videoCodec('mjpeg')
      .on('error', (err) => {
        console.error('[Thumbnail FFmpeg Error]', err);
        outputStream.destroy();
        resolve('');
      })
      .pipe(outputStream, { end: true });
  });
}

function getRelativeDirPath(filePath: string): string {
  const dir = path.resolve(path.dirname(filePath));
  const mapped = DIR_TO_RELATIVE_PATH.get(dir);

  if (!mapped) {
    throw new Error(`No relativePath mapping for directory: ${dir}`);
  }

  return mapped;
}

function selectClipType(filePath: string): CLIP_TYPES {
  const dir = path.resolve(path.dirname(filePath));
  const mappedType = DIR_TO_CLIP_TYPE.get(dir);

  if (mappedType) {
    return mappedType;
  }

  if (filePath.includes(CLIP_TYPES.TRIM)) return CLIP_TYPES.TRIM;
  if (filePath.includes(CLIP_TYPES.COMPRESS)) return CLIP_TYPES.COMPRESS;
  return CLIP_TYPES.ORIGINAL;
}

async function removeClipEntry(filepath: string): Promise<void> {
  const db = getClipsDB();
  const normalizedPath = normalizeFilePath(filepath);

  await db.update((data: { clips: Clip[] }) => {
    data.clips = data.clips.filter((clip) => normalizeFilePath(clip.path) !== normalizedPath);
  });
}
