import { CLIP_TYPES } from '@shared/clips.types';

export interface ClipsListTab {
  type: CLIPS_LIST_FILTER_TYPE;
  label: string;
}

export const CLIPS_LIST_FILTER = {
  ...CLIP_TYPES,
  ALL: 'all',
} as const;

export type CLIPS_LIST_FILTER_TYPE = Lowercase<keyof typeof CLIPS_LIST_FILTER>;
