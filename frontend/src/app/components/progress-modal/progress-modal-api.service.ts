import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { ENDPOINTS } from '../../core/constants/ENDPOINTS';
import { JobsManagerApiService } from '../jobs-manager/jobs-manager-api.service';
import { SseClientService } from '../../core/services/sse-client/sse-client.service';

@Injectable({
  providedIn: 'root',
})
export class ProgressModalApiService {
  private readonly sseClient = inject(SseClientService);
  private readonly jobsManagerApiService = inject(JobsManagerApiService);

  getJobProgress(uuid: string): Observable<any> {
    return this.sseClient.get(ENDPOINTS.GET['/jobs/:uuid'](uuid)).pipe(
      tap((data: any) => {
        if (data.status === 'done') this.jobsManagerApiService.refresh();
      }),
    );
  }
}
