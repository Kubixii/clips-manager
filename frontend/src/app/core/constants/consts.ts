import { CLIP_TYPES } from '@shared/clips.types';

export enum ROUTE_PARAMETERS {
  TYPE = 'type',
}

export enum ROUTES {
  EMPTY = '',
  EDITOR = 'editor',
  LIST = `list/:${ROUTE_PARAMETERS.TYPE}`,
  DEFAULT_LIST_REDIRECT = `/list/${CLIP_TYPES.ORIGINAL}`,
}

export enum QUERY_PARAMS {
  CLIP = 'clip',
}
