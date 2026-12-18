import { CLIP_TYPES, Clip } from "../clips.types";

export interface ClipsListTypeParams {
  type: CLIP_TYPES;
}

export interface ClipsListResponse {
  clips: Clip[];
}

export interface ClipResponse {
  text: string;
  clip: Clip;
}

export interface ClipRequestPathParams {
  hash: string;
}
