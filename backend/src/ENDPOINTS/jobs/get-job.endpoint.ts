import { ChildProcess, spawn } from 'node:child_process';
import {
  ClipTransformProgressPayload,
  ClipTransformType,
} from '@shared/endpoints/clips-transform.types';
import { JOB_STATUS, JobsPathParams } from '@shared/endpoints/jobs.types';
import { createReadStream, createWriteStream, existsSync, readFileSync, watch } from 'node:fs';
import { getClipByFilename, getJob, getJobsDB } from '../../config/database';

import { JOB_PATH } from '../../models/consts';
import { Job } from '../../models/models';
import { Response } from 'express';
import chokidar from 'chokidar';
import { compressHandler } from '../../core/clip-transforms-handlers/clip-compress.handler';
import { defineEndpoint } from '../../utils/define-endpoint';
import { readline } from 'node:readline';
import { trimHandler } from '../../core/clip-transforms-handlers/clip-trim.handler';

type TransformFn = (
  data: unknown,
) => [ChildProcess, (chunk: Buffer) => ClipTransformProgressPayload | unknown];

function writeSse(res: Response, payload: unknown, eventName?: string) {
  if (res.writableEnded) return;
  if (eventName) res.write(`event: ${eventName}\n`);
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

defineEndpoint<JobsPathParams>({
  method: 'GET',
  path: '/jobs/:uuid',
  callback: (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let cleanup: (() => void) | undefined;

    req.on('close', () => {
      cleanup?.();
    });

    try {
      const uuid = req.params?.uuid;
      if (!uuid) throw new Error('Required parameter uuid not provided');

      const job: Job = getJob(uuid);
      if (!job) throw new Error(`No job with uuid: ${uuid}`);

      cleanup = handleJobStream(job, res);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      writeSse(res, { message }, 'error');
      res.end();
    }
  },
});

function handleJobStream(job: Job, res: Response): (() => void) | undefined {
  switch (job.status) {
    case JOB_STATUS.QUEUED:
      return runAndStreamTransform(job, res);
    case JOB_STATUS.IN_PROGRESS:
      return resumeProgress(job, res);
    case JOB_STATUS.FINISHED:
      return rejectFinished(job, res);
    default:
      throw new Error(`Unsupported job status: ${job.status}`);
  }
}

function transformHandlerSelector(type: ClipTransformType): TransformFn | null {
  switch (type) {
    case ClipTransformType.TRIM:
      return trimHandler;
    case ClipTransformType.COMPRESS:
      return compressHandler;
    default:
      return null;
  }
}

function runAndStreamTransform(job: Job, res: Response): () => void {
  const file = getClipByFilename(job.data.filename);
  if (!file) throw new Error('no such file');

  const handler = transformHandlerSelector(job.data.type);
  if (!handler) throw new Error(`No handler for type: ${job.data.type}`);

  const logStream = createWriteStream(JOB_PATH(job.uuid), {
    flags: 'a',
    encoding: 'utf8',
  });

  const emit = (payload: ClipTransformProgressPayload, eventName?: string) => {
    logStream.write(JSON.stringify(payload) + '\n');
    writeSse(res, payload, eventName);
  };

  const [transform, transformDataFn] = handler({
    ...job.data,
    path: file.path,
  });

  getJobsDB().update((data) => {
    data.jobs = data.jobs.map((_job) => {
      return _job.uuid === job.uuid
        ? { ..._job, pid: transform.pid, status: JOB_STATUS.IN_PROGRESS }
        : _job;
    });
  });

  transform.stderr?.on('data', (chunk: Buffer) => {
    const parsed = transformDataFn(chunk) as ClipTransformProgressPayload | undefined;
    if (parsed) emit(parsed);
  });

  transform.on('close', (code) => {
    if (code === 0) {
      getJobsDB().update((data) => {
        data.jobs = data.jobs.map((_job) => {
          return _job.uuid === job.uuid ? { ..._job, status: JOB_STATUS.FINISHED } : _job;
        });
      });
      emit({ status: 'done', percent: 100, etaSec: 0, estimatedFinishAt: Date.now() });
    } else {
      emit(
        {
          status: 'error',
          percent: 0,
          etaSec: null,
          estimatedFinishAt: null,
          message: `FFmpeg zakończył kodem ${code}`,
        },
        'error',
      );
    }
    logStream.end();
    res.end();
  });

  return () => {
    console.log(`Client disconnected, continuing job with uuid: ${job.uuid}`);
  };
}

function resumeProgress(job: Job, res: Response): () => void {
  const path = JOB_PATH(job.uuid);
  let sentLines = 0;
  let initialized = false;
  let watcher: chokidar.FSWatcher | null = null;

  const cleanup = () => {
    watcher?.close();
  };

  const emitItem = (line: string) => {
    const item = JSON.parse(line) as ClipTransformProgressPayload;
    console.log(line);

    if (item?.status === 'error') {
      writeSse(res, item, 'error');
      cleanup();
      res.end();
      return true;
    }

    writeSse(res, item);

    if (item?.status === 'done') {
      cleanup();
      res.end();
      return true;
    }

    return false;
  };

  const flush = () => {
    if (!existsSync(path)) return;
    const lines = readFileSync(path, 'utf-8').split(/\r?\n/).filter(Boolean);
    if (lines.length === 0) return;

    if (!initialized) {
      initialized = true;
      sentLines = lines.length;
      emitItem(lines[lines.length - 1]);
      return;
    }

    const pendingLines = lines.slice(sentLines);
    sentLines = lines.length;

    for (const line of pendingLines) {
      if (emitItem(line)) return;
    }
  };

  flush();

  watcher = chokidar.watch(path, {
    ignoreInitial: true,
    usePolling: true,
    interval: 500,
  });

  watcher.on('add', flush).on('change', flush);

  return cleanup;
}

function rejectFinished(job: Job, res: Response): () => void {
  const payload: ClipTransformProgressPayload = {
    status: 'done',
    percent: 100,
    etaSec: 0,
    estimatedFinishAt: null,
    msg: 'Job was already finished',
  };
  writeSse(res, payload);
  res.end();
  return () => {};
}
