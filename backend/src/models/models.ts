import { Clip } from '@shared/clips.types';
import { ClipTransformRequest } from '@shared/endpoints/clips-transform.types';
import { JobsResponseType } from '@shared/endpoints/jobs.types';

export interface ClipsDatabaseModel {
  clips: Clip[];
}

export interface Job extends JobsResponseType {
  pid: number | null;
}

export interface JobsDatabaseModel {
  jobs: Job[];
}
