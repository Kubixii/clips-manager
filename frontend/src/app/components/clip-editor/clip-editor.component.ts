import { Component, OnInit, effect, inject, signal } from '@angular/core';
import { combineLatest, map, switchMap, tap } from 'rxjs';

import { ActivatedRoute } from '@angular/router';
import { Clip } from '@shared/clips.types';
import { ClipEditorApiService } from './clip-editor-api.service';
import { ClipEditorService } from './clip-editor.service';
import { ClipPreviewComponent } from './clip-preview/clip-preview.component';
import { ClipTimelineComponent } from './clip-timeline/clip-timeline.component';
import { DurationPipe } from '../../core/pipes/duration.pipe';
import { EditorModeSelectorComponent } from './editor-mode-selector/editor-mode-selector.component';
import { EditorModeSettingsComponent } from './editor-mode-settings/editor-mode-settings.component';
import { FileSizePipe } from '../../core/pipes/file-size.pipe';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'cm-clip-editor',
  imports: [
    ClipPreviewComponent,
    ClipTimelineComponent,
    EditorModeSelectorComponent,
    EditorModeSettingsComponent,
    FileSizePipe,
    DurationPipe,
  ],
  templateUrl: './clip-editor.component.html',
  styleUrl: './clip-editor.component.scss',
})
export class ClipEditorComponent implements OnInit {
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly clipEditorService = inject(ClipEditorService);

  readonly clip = this.clipEditorService.clip;

  ngOnInit(): void {
    const hash$ = this.activatedRoute.queryParams.pipe(map(({ clip }) => clip));
    this.clipEditorService.initEditor(hash$);
  }
}
