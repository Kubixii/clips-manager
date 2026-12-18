import { ClipTransformProgressPayload } from '@shared/endpoints/clips-transform.types';

export function buildProgressWithEta(
  currentSec: number,
  duration: number | undefined,
  startedAtMs: number,
): ClipTransformProgressPayload {
  if (!duration || duration <= 0) {
    return {
      status: 'processing',
      percent: 0,
      currentSec,
      etaSec: null,
      estimatedFinishAt: null,
    };
  }

  const percent = Math.min(100, Math.round((currentSec / duration) * 100));
  const elapsedSec = (Date.now() - startedAtMs) / 1000;

  if (currentSec <= 0.1 || elapsedSec <= 0.2) {
    return {
      status: 'processing',
      percent,
      currentSec,
      etaSec: null,
      estimatedFinishAt: null,
    };
  }

  const speed = currentSec / elapsedSec;
  const remainingMediaSec = Math.max(0, duration - currentSec);
  const etaSec = Math.max(0, Math.round(remainingMediaSec / speed));
  const estimatedFinishAt = Date.now() + etaSec * 1000;

  return {
    status: 'processing',
    percent,
    currentSec,
    etaSec,
    estimatedFinishAt,
  };
}
