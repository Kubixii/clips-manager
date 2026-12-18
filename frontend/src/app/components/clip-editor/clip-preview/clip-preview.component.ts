import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { VOLUME_MAX, VOLUME_MIN, VOLUME_MUTE } from './clip-preview-consts';

import { ButtonDirective } from '../../../core/directives/button/button.directive';
import { ClipEditorService } from '../clip-editor.service';

@Component({
  selector: 'cm-clip-preview',
  imports: [ButtonDirective],
  templateUrl: './clip-preview.component.html',
  styleUrl: './clip-preview.component.scss',
})
export class ClipPreviewComponent {
  readonly clipEditorService = inject(ClipEditorService);
  private readonly videoEl = viewChild<ElementRef<HTMLVideoElement>>('video');

  readonly clipUrl = this.clipEditorService.clipUrl;
  readonly isPlaying = this.clipEditorService.isPlaying;
  readonly volume = this.clipEditorService.volume;
  readonly isMuted = this.clipEditorService.isMuted;

  readonly volumeIcon = computed(() => {
    if (this.isMuted() || this.volume() === 0) {
      return VOLUME_MUTE;
    }
    return this.volume() < 0.5 ? VOLUME_MIN : VOLUME_MAX;
  });

  constructor() {
    effect((onCleanup) => {
      const nativeEl = this.videoEl()?.nativeElement;
      this.clipEditorService.registerVideoElement(nativeEl);

      onCleanup(() => {
        if (this.clipEditorService.videoElement() === nativeEl) {
          this.clipEditorService.registerVideoElement(undefined);
        }
      });
    });
  }
}
