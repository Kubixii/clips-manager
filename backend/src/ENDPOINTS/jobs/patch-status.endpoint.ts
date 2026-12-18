import {
  JOB_STATUS,
  JobStatusPatchRequest,
  JobsQueryParams,
  JobsResponse,
} from '@shared/endpoints/jobs.types';

import { defineEndpoint } from '../../utils/define-endpoint';
import { execFileSync } from 'node:child_process';
import { getJobsDB } from '../../config/database';

defineEndpoint<void, JobsResponse, JobStatusPatchRequest, JobsQueryParams>({
  method: 'PATCH',
  path: '/jobs/:uuid',
  callback: (req, res) => {
    try {
      const db = getJobsDB();
      db.read();

      if (!db.data || db.data.jobs.length === 0) {
        return res.status(404).json({ jobs: null, text: 'No jobs present' });
      }

      const uuid = req.params?.uuid;
      const nextStatus = req.body?.status as JOB_STATUS | undefined;

      if (!uuid || !nextStatus) {
        return res.status(400).json({ jobs: null, text: 'Missing uuid or status' });
      }

      const existingJob = db.data.jobs.find((item) => item.uuid === uuid);
      if (!existingJob) {
        return res.status(404).json({ jobs: null, text: `Job ${uuid} not found` });
      }

      if (nextStatus === JOB_STATUS.CANCELED) {
        if (
          existingJob.status !== JOB_STATUS.QUEUED &&
          existingJob.status !== JOB_STATUS.IN_PROGRESS
        ) {
          return res.status(409).json({
            jobs: null,
            text: `Cannot cancel job in status ${existingJob.status}`,
          });
        }

        if (
          existingJob.status === JOB_STATUS.IN_PROGRESS &&
          isFfmpegProcessAlive(existingJob.pid)
        ) {
          stopProcessGracefully(existingJob.pid!);
        }
      }

      let updatedJob = null;

      db.update((data) => {
        const job = data.jobs.find((item) => item.uuid === uuid);
        if (job) {
          job.status = nextStatus;
          if (nextStatus === JOB_STATUS.CANCELED) {
            job.pid = null;
          }
          updatedJob = job;
        }
      });

      if (!updatedJob) {
        return res.status(404).json({ jobs: null, text: `Job ${uuid} not found` });
      }

      res.status(200).json({ jobs: [updatedJob], text: 'Job status has been changed' });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ jobs: null, text: message });
    }
  },
});

function stopProcessGracefully(pid: number): void {
  try {
    process.kill(pid, 'SIGTERM');
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code !== 'ESRCH') {
      throw err;
    }
  }
}

function isFfmpegProcessAlive(pid: number | null | undefined): boolean {
  if (!pid || !Number.isInteger(pid) || pid <= 0) {
    return false;
  }

  try {
    process.kill(pid, 0);
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ESRCH') {
      return false;
    }
    if (code !== 'EPERM') {
      return false;
    }
  }

  try {
    const command = execFileSync('ps', ['-p', String(pid), '-o', 'comm='], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();

    return command === 'ffmpeg' || command.endsWith('/ffmpeg');
  } catch {
    return false;
  }
}
