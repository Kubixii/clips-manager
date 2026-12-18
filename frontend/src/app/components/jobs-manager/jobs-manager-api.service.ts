import { Injectable, inject } from '@angular/core';
import { JOB_STATUS, JobsResponse, JobsResponseType } from '@shared/endpoints/jobs.types';
import { NavigationEnd, Router } from '@angular/router';
import { Observable, Subject, filter, forkJoin, map, merge, startWith, switchMap, tap } from 'rxjs';

import { ENDPOINTS } from '../../core/constants/ENDPOINTS';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class JobsManagerApiService {
  private http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly refresh$ = new Subject<void>();

  private readonly trigger$ = merge(
    this.refresh$,
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
    ),
  );

  getQueuedAndRunning(): Observable<JobsResponseType[]> {
    return this.trigger$.pipe(
      startWith(void 0),
      switchMap(() =>
        forkJoin([
          this.http.get<JobsResponse>(ENDPOINTS.GET['/jobs'], {
            params: { status: JOB_STATUS.QUEUED },
          }),
          this.http.get<JobsResponse>(ENDPOINTS.GET['/jobs'], {
            params: { status: JOB_STATUS.IN_PROGRESS },
          }),
        ]).pipe(map(([queued, inProgress]) => [...queued.jobs, ...inProgress.jobs])),
      ),
    );
  }

  refresh(): void {
    this.refresh$.next();
  }
}
