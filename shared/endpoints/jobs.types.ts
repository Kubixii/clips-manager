import { ClipTransformRequest } from "@shared/endpoints/clips-transform.types";

export interface JobsPathParams {
  uuid: string;
}

export enum JOB_STATUS {
  QUEUED = "queued",
  IN_PROGRESS = "in_progress",
  FINISHED = "finished",
  CANCELED = "canceled",
}

export interface JobsResponseType {
  status: JOB_STATUS;
  uuid: string;
  data: ClipTransformRequest;
}

export interface JobsResponse {
  jobs: JobsResponseType[];
  text?: string;
}

export interface JobsQueryParams {
  status: JOB_STATUS;
}

export interface JobStatusPatchRequest {
  status: JOB_STATUS;
}
