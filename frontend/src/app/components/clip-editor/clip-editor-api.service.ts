import {
  ClipTransformRequest,
  ClipTransformResponse,
} from '@shared/endpoints/clips-transform.types';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { Clip } from '@shared/clips.types';
import { ClipResponse } from '@shared/endpoints/clips.types';
import { ENDPOINTS } from '../../core/constants/ENDPOINTS';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class ClipEditorApiService {
  private http = inject(HttpClient);

  getClipData(hash: string): Observable<Clip> {
    return this.http
      .get<ClipResponse>(ENDPOINTS.GET['/clips/:hash'](hash))
      .pipe(map(({ clip }) => clip));
  }

  queueChanges(hash: string, data: ClipTransformRequest): Observable<ClipTransformResponse> {
    return this.http.post<ClipTransformResponse>(ENDPOINTS.POST['/clips/:hash'](hash), data);
  }
}
