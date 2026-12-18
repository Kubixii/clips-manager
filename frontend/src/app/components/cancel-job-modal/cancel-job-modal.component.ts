import { Component, inject } from '@angular/core';
import {
  MODAL_CONTEXT,
  MODAL_INSTANCE,
  PortalInstance,
} from '../../core/components/portal/portal-context.provider';

import { CancelJobModalApiService } from './cancel-job-modal-api.service';
import { CancelJobModalContext } from './cancel-job-modal.types';
import { JobsManagerApiService } from '../jobs-manager/jobs-manager-api.service';
import { ModalComponent } from '../../core/components/modal/modal.component';
import { ModalContentComponent } from '../../core/components/modal-content/modal-content.component';

@Component({
  selector: 'cm-cancel-job-modal',
  imports: [ModalComponent, ModalContentComponent],
  templateUrl: './cancel-job-modal.component.html',
  styleUrl: './cancel-job-modal.component.scss',
})
export class CancelJobModalComponent {
  private readonly cancelJobModalApiService = inject(CancelJobModalApiService);
  private readonly jobsManagerApiService = inject(JobsManagerApiService);
  readonly instance = inject<PortalInstance>(MODAL_INSTANCE);
  readonly context = inject<CancelJobModalContext>(MODAL_CONTEXT);

  confirm(): void {
    this.cancelJobModalApiService.cancelJob(this.context.job.uuid).subscribe(() => {
      this.jobsManagerApiService.refresh();
      this.instance.resolve();
    });
  }
}
