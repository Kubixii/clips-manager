import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Component, inject, input } from '@angular/core';
import { QUERY_PARAMS, ROUTES } from '../../core/constants/consts';

import { Clip } from '@shared/clips.types';
import { DatePipe } from '@angular/common';
import { DurationPipe } from '../../core/pipes/duration.pipe';
import { FileSizePipe } from '../../core/pipes/file-size.pipe';

@Component({
  selector: 'cm-clip-card',
  imports: [FileSizePipe, DurationPipe, DatePipe],
  templateUrl: './clip-card.component.html',
  styleUrl: './clip-card.component.scss',
  host: {
    '(click)': 'navigate()',
  },
})
export class ClipCardComponent {
  private readonly router = inject(Router);

  readonly clip = input.required<Clip>();

  navigate(): void {
    this.router.navigate([ROUTES.EDITOR], {
      queryParams: { [QUERY_PARAMS.CLIP]: this.clip().hash },
    });
  }
}
