import { CLIPS_LIST_FILTER, CLIPS_LIST_FILTER_TYPE } from './clips-list.types';
import { CLIP_TYPES, Clip } from '@shared/clips.types';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { ClipsListResponse } from '@shared/endpoints/clips.types';
import { ENDPOINTS } from '../../core/constants/ENDPOINTS';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class ClipsListService {
  private readonly http = inject(HttpClient);

  getClips(type: CLIPS_LIST_FILTER_TYPE): Observable<Clip[]> {
    const params: Record<string, string> = type === CLIPS_LIST_FILTER.ALL ? {} : { type };

    return this.http
      .get<ClipsListResponse>(ENDPOINTS['GET']['/clips'], { params })
      .pipe(map(({ clips }) => clips));
  }
}
