export enum CLIP_TYPES {
  ORIGINAL = "original",
  TRIM = "trim",
  COMPRESS = "compress",
}

export interface Clip {
  type: CLIP_TYPES;
  hash: string;
  filename: string;
  length: number;
  filesize: number;
  thumbnail: string;
  created_at: string;
  timestamp: number;
  relativePath: string;
  path: string;
}
