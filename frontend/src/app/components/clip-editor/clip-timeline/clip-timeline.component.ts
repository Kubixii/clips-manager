import { Component, ElementRef, HostListener, ViewChild, computed, inject } from '@angular/core';
import { EditorModeType, TimelineMarkerType } from '../clip-editor.types';

import { ClipEditorService } from '../clip-editor.service';

@Component({
  selector: 'cm-clip-timeline',
  imports: [],
  templateUrl: './clip-timeline.component.html',
  styleUrl: './clip-timeline.component.scss',
})
export class ClipTimelineComponent {
  readonly editor = inject(ClipEditorService);
  readonly hasTrimMarkers = computed(
    () => this.editor.selectedEditorMode() === EditorModeType.TRIM,
  );

  @ViewChild('track', { static: true })
  private readonly trackRef!: ElementRef<HTMLElement>;

  rangeWidthPercent(): number {
    return Math.max(0, this.editor.endPercent() - this.editor.startPercent());
  }

  onMarkerPointerDown(marker: TimelineMarkerType, event: PointerEvent): void {
    event.stopPropagation();
    (event.currentTarget as HTMLElement)?.setPointerCapture?.(event.pointerId);
    this.editor.beginMarkerDrag(marker);
  }

  onTrackPointerDown(event: PointerEvent): void {
    const ratio = this.clientXToRatio(event.clientX);
    this.editor.clickTrackAtRatio(ratio);
  }

  @HostListener('window:pointermove', ['$event'])
  onWindowPointerMove(event: PointerEvent): void {
    if (!this.editor.activeMarker()) return;
    const ratio = this.clientXToRatio(event.clientX);
    this.editor.moveMarkerToRatio(ratio);
  }

  @HostListener('window:pointerup')
  onWindowPointerUp(): void {
    if (this.editor.activeMarker()) {
      this.editor.endMarkerDrag();
    }
  }

  formatTime(seconds: number): string {
    if (!Number.isFinite(seconds) || seconds < 0) return '00:00.0';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    const mm = String(mins).padStart(2, '0');
    const ss = secs.toFixed(1).padStart(4, '0');
    return `${mm}:${ss}`;
  }

  private clientXToRatio(clientX: number): number {
    const el = this.trackRef?.nativeElement;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return (clientX - rect.left) / rect.width;
  }
}
