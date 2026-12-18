import { Injectable, inject } from '@angular/core';
import { JOB_STATUS, JobsResponse } from '@shared/endpoints/jobs.types';

import { ENDPOINTS } from '../../core/constants/ENDPOINTS';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class CancelJobModalApiService {
  private readonly http = inject(HttpClient);

  cancelJob(uuid: string): Observable<JobsResponse> {
    return this.http.patch<JobsResponse>(ENDPOINTS.PATCH['/jobs/:uuid'](uuid), {
      status: JOB_STATUS.CANCELED,
    });
  }
}
