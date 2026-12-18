import { Component, OnInit, inject } from '@angular/core';
import { DatePipe, JsonPipe } from '@angular/common';
import {
  MODAL_CONTEXT,
  MODAL_INSTANCE,
  PortalInstance,
} from '../../core/components/portal/portal-context.provider';

import { DurationPipe } from '../../core/pipes/duration.pipe';
import { ModalComponent } from '../../core/components/modal/modal.component';
import { ModalContentComponent } from '../../core/components/modal-content/modal-content.component';
import { ProgressModalApiService } from './progress-modal-api.service';
import { ProgressModalContext } from './progress-modal.types';
import { map } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'cm-progress-modal',
  imports: [ModalComponent, ModalContentComponent, DurationPipe, DatePipe],
  templateUrl: './progress-modal.component.html',
  styleUrl: './progress-modal.component.scss',
})
export class ProgressModalComponent {
  private readonly progressModalApiService = inject(ProgressModalApiService);
  readonly instance = inject<PortalInstance>(MODAL_INSTANCE);
  readonly context = inject<ProgressModalContext>(MODAL_CONTEXT);

  readonly jobProgress = toSignal(
    this.progressModalApiService
      .getJobProgress(this.context.job.uuid)
      .pipe(map((data) => ({ ...data }))),
  );
}
