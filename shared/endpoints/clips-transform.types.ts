export enum ClipTransformType {
  TRIM = "trim",
  COMPRESS = "compress",
}

export type ClipTransformProgressStatus = "processing" | "done" | "error";

export interface ClipTransformProgressPayload {
  status: ClipTransformProgressStatus;
  percent: number;
  currentSec?: number;
  etaSec?: number | null;
  estimatedFinishAt?: number | null;
  message?: string;
  msg?: string;
}

interface BaseTransformParams {
  type: ClipTransformType;
  filename: string;
  targetFilename: string;
}

export interface TrimTransformParams extends BaseTransformParams {
  type: ClipTransformType.TRIM;
  startTime: number;
  endTime: number;
}

export interface CompressTransformParams extends BaseTransformParams {
  type: ClipTransformType.COMPRESS;
  compressTargetSize: number;
}

export type ClipTransformRequest =
  | TrimTransformParams
  | CompressTransformParams;

export interface ClipTransformResponse {
  uuid: string;
  text: string;
}
