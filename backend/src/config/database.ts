import { ClipsDatabaseModel, JobsDatabaseModel } from '../models/models';
import { DATABASE_CLIPS_PATH, DATABASE_JOBS_PATH } from '../models/consts';

import { Clip } from '@shared/clips.types';
import { JSONFileSyncPreset } from 'lowdb/node';
import { LowSync } from 'lowdb';

let clipsDbInstance: any = null;
let jobsDbInstance: any = null;

export function getClipsDB(): LowSync<ClipsDatabaseModel> {
  if (!clipsDbInstance) {
    clipsDbInstance = JSONFileSyncPreset(DATABASE_CLIPS_PATH, { clips: [] });
  }
  return clipsDbInstance;
}

export function getClip(hash: string): Clip | null {
  return getClipsDB().data.clips.find((clip) => clip.hash === hash) || null;
}

export function getClipByFilename(filename: string): Clip | null {
  return getClipsDB().data.clips.find((clip) => clip.filename === filename) || null;
}

export function getJobsDB(): LowSync<JobsDatabaseModel> {
  if (!jobsDbInstance) {
    jobsDbInstance = JSONFileSyncPreset(DATABASE_JOBS_PATH, { jobs: [] });
  }
  return jobsDbInstance;
}

export function getJob(uuid: string): Job | null {
  return getJobsDB().data.jobs.find((job) => job.uuid === uuid) || null;
}
