import path from 'node:path';

const DATABASE_BASE_PATH = path.join(process.cwd(), 'database');

export const DATABASE_CLIPS_PATH = path.join(DATABASE_BASE_PATH, 'database.json');
export const DATABASE_JOBS_PATH = path.join(DATABASE_BASE_PATH, 'jobs.json');

const CLIPS_BASE_PATHNAME = 'clips';
export const CLIPS_BASE_PATH = path.join(process.cwd(), CLIPS_BASE_PATHNAME);
export const CLIPS_BASE_PATH_EXTERNAL = `/${CLIPS_BASE_PATHNAME}`;

export const CLIPS_TRIMMED_PATH = path.join(CLIPS_BASE_PATH, 'trimmed');

export const CLIPS_COMPRESSED_PATH = path.join(CLIPS_BASE_PATH, 'compressed');

const JOBS_LOGS_PATH = path.join(DATABASE_BASE_PATH, 'jobs');

export const JOB_PATH = (uuid: string) => path.join(JOBS_LOGS_PATH, `job.${uuid}.log`);
