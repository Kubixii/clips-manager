import path from 'node:path';

export function resolveOutputFilePath(
  baseDir: string,
  targetFilename: string,
  fallbackExt = '.mp4',
): string {
  const trimmedName = targetFilename.trim();
  const hasExt = Boolean(path.extname(trimmedName));
  const finalName = hasExt ? trimmedName : `${trimmedName}${fallbackExt}`;
  return path.join(baseDir, finalName);
}
