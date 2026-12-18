import { ChildProcess, spawn } from 'node:child_process';
import {
  ClipTransformProgressPayload,
  TrimTransformParams,
} from '@shared/endpoints/clips-transform.types';

import { CLIPS_TRIMMED_PATH } from '../../models/consts';
import { buildProgressWithEta } from '../helpers/build-progress-eta';
import { parseFfmpegTimeToSeconds } from '../../utils/parse-ffmpeg-time';
import path from 'node:path';
import { resolveOutputFilePath } from '../helpers/resolve-output-path';

export function trimHandler(
  config: TrimTransformParams,
): [ChildProcess, (data: any) => ClipTransformProgressPayload | undefined] {
  const duration = config.endTime - config.startTime;
  const startedAtMs = Date.now();
  const inputExt = path.extname(config.path) || '.mp4';
  const outputPath = resolveOutputFilePath(CLIPS_TRIMMED_PATH, config.targetFilename, inputExt);

  const args = [
    '-y',
    '-ss',
    String(config.startTime),
    '-i',
    config.path,
    '-t',
    String(duration),
    '-c',
    'copy',
    '-map',
    '0',
    '-map_metadata',
    '0',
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
