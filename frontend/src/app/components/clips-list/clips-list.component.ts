import { ActivatedRoute, RouterLink } from '@angular/router';
import { CLIPS_LIST_FILTER, CLIPS_LIST_FILTER_TYPE, ClipsListTab } from './clips-list.types';
import { CLIP_TYPES, Clip } from '@shared/clips.types';
import { Component, Signal, inject, signal } from '@angular/core';
import { map, switchMap, tap } from 'rxjs';

import { ClipCardComponent } from '../clip-card/clip-card.component';
import { ClipsListService } from './clips-list-api.service';
import { ROUTE_PARAMETERS } from '../../core/constants/consts';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'cm-clips-list',
  imports: [ClipCardComponent, RouterLink],
  templateUrl: './clips-list.component.html',
  styleUrl: './clips-list.component.scss',
})
export class ClipsListComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly clipsListService = inject(ClipsListService);

  readonly clipTypes: ClipsListTab[] = [
    {
      type: CLIPS_LIST_FILTER.ALL,
      label: 'All',
    },
    {
      type: CLIPS_LIST_FILTER.ORIGINAL,
      label: 'Original',
    },
    {
      type: CLIPS_LIST_FILTER.TRIM,
      label: 'Trimmed',
    },
    {
      type: CLIPS_LIST_FILTER.COMPRESS,
      label: 'Compressed',
    },
  ];

  readonly selectedTab = signal<CLIPS_LIST_FILTER_TYPE>(CLIPS_LIST_FILTER.ORIGINAL);

  readonly clips: Signal<Clip[]> = toSignal(
    this.route.paramMap.pipe(
      map((params) => params.get(ROUTE_PARAMETERS.TYPE)),
      tap((type) => {
        this.selectedTab.set(type as CLIPS_LIST_FILTER_TYPE);
      }),
      switchMap((type) => this.clipsListService.getClips(type as CLIPS_LIST_FILTER_TYPE)),
    ),
    {
      initialValue: [],
    },
  );
}
