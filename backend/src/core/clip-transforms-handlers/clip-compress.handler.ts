import { ChildProcess, spawn } from 'node:child_process';
import {
  ClipTransformProgressPayload,
  CompressTransformParams,
} from '@shared/endpoints/clips-transform.types';

import { CLIPS_COMPRESSED_PATH } from '../../models/consts';
import { buildProgressWithEta } from '../helpers/build-progress-eta';
import { getClipByFilename } from '../../config/database';
import { parseFfmpegTimeToSeconds } from '../../utils/parse-ffmpeg-time';
import { resolveOutputFilePath } from '../helpers/resolve-output-path';

export function compressHandler(
  config: CompressTransformParams,
): [ChildProcess, (data: any) => ClipTransformProgressPayload | undefined] {
  const file = getClipByFilename(config.filename);
  const duration = file?.length;
  const startedAtMs = Date.now();

  const audioBitrateKbps = 128;
  const overheadKbps = 16;

  const targetTotalBitrateKbps = (config.compressTargetSize * 8192) / duration;
  const videoBitrateKbps = Math.max(
    100,
    Math.floor(targetTotalBitrateKbps - audioBitrateKbps - overheadKbps),
  );
  const maxrateKbps = Math.floor(videoBitrateKbps * 1.2);
  const bufsizeKbps = Math.floor(videoBitrateKbps * 2);
  const outputPath = resolveOutputFilePath(CLIPS_COMPRESSED_PATH, config.targetFilename, '.mp4');

  const args = [
    '-y',
    '-i',
    config.path,
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-b:v',
    `${videoBitrateKbps}k`,
    '-maxrate',
    `${maxrateKbps}k`,
    '-bufsize',
    `${bufsizeKbps}k`,
    '-c:a',
    'aac',
    '-b:a',
    `${audioBitrateKbps}k`,
    '-movflags',
    '+faststart',
    outputPath,
  ];

  return [
    spawn('ffmpeg', args),
    (chunk) => {
      const text = chunk.toString();
      const match = text.match(/time=(\d{2}:\d{2}:\d{2}\.\d{2})/);

      if (match) {
        const currentSec = parseFfmpegTimeToSeconds(match[1]);
        return buildProgressWithEta(currentSec, duration, startedAtMs);
      }
    },
  ];
}
