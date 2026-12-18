import { Component, Signal, computed, inject, signal } from '@angular/core';

import { CancelJobModalComponent } from '../cancel-job-modal/cancel-job-modal.component';
import { JobsManagerApiService } from './jobs-manager-api.service';
import { JobsResponseType } from '@shared/endpoints/jobs.types';
import { PortalService } from '../../core/components/portal/portal.service';
import { ProgressModalComponent } from '../progress-modal/progress-modal.component';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'cm-jobs-manager',
  imports: [],
  templateUrl: './jobs-manager.component.html',
  styleUrl: './jobs-manager.component.scss',
})
export class JobsManagerComponent {
  private readonly jobsManagerApiService = inject(JobsManagerApiService);
  private readonly portalService = inject(PortalService);
  readonly dropdownOpened = signal<boolean>(false);

  readonly jobs: Signal<JobsResponseType[]> = toSignal(
    this.jobsManagerApiService.getQueuedAndRunning(),
    {
      initialValue: [],
    },
  );

  readonly jobsAmount = computed(() => this.jobs().length);

  toggleDropdown(): void {
    this.dropdownOpened.update((value) => !value);
  }

  openJobDetails(job: JobsResponseType): void {
    this.dropdownOpened.set(false);
    this.portalService.open({
      content: ProgressModalComponent,
      context: { job },
    });
  }

  cancelJob(job: JobsResponseType): void {
    this.portalService.open({
      content: CancelJobModalComponent,
      context: { job },
    });
  }
}
