import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';
import { EditorModeType, FormControlNames, TimelineMarkerType } from './clip-editor.types';
import { Observable, Subject, switchMap, takeUntil, tap } from 'rxjs';

import { BASE_PATH } from '../../core/constants/ENDPOINTS';
import { Clip } from '@shared/clips.types';
import { ClipEditorApiService } from './clip-editor-api.service';
import { ClipEditorFormService } from './clip-editor-form.service';
import { ClipTransformRequest } from '@shared/endpoints/clips-transform.types';
import { JobsManagerApiService } from '../jobs-manager/jobs-manager-api.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

const VOLUME_STORAGE_KEY = 'clip_editor_volume';
const MUTED_STORAGE_KEY = 'clip_editor_muted';

@Injectable({
  providedIn: 'root',
})
export class ClipEditorService {
  private readonly clipEditorApiService = inject(ClipEditorApiService);
  private readonly clipEditorFormService = inject(ClipEditorFormService);
  private readonly jobsManagerApiService = inject(JobsManagerApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly formSyncReset$ = new Subject<void>();

  private readonly _clip = signal<Clip | null>(null);
  private readonly _videoElement = signal<HTMLVideoElement | undefined>(undefined);
  private readonly _duration = signal<number>(0);
  private readonly _activeMarker = signal<TimelineMarkerType | null>(null);
  private readonly _selectedEditorMode = signal<EditorModeType>(EditorModeType.TRIM);

  private pendingSeekTime: number | null = null;

  readonly clip = this._clip.asReadonly();
  readonly clipUrl = computed(() => {
    const filename = this.clip()?.filename;
    return filename ? `${BASE_PATH}${this.clip()?.relativePath}/${filename}` : '';
  });
  readonly videoElement = this._videoElement.asReadonly();

  readonly isPlaying = signal<boolean>(false);
  readonly playbackTime = signal<number>(0);
  readonly startAt = signal<number | null>(null);
  readonly endAt = signal<number | null>(null);
  readonly volume = signal<number>(this.loadInitialVolume());
  readonly isMuted = signal<boolean>(this.loadInitialMuted());
  readonly effectiveVolume = computed(() => (this.isMuted() ? 0 : this.volume()));
  readonly duration = this._duration.asReadonly();
  readonly activeMarker = this._activeMarker.asReadonly();
  readonly selectedEditorMode = this._selectedEditorMode.asReadonly();
  readonly playbackPercent = computed(() => this.toPercent(this.playbackTime()));
  readonly startPercent = computed(() => {
    const start = this.startAt();
    return start !== null ? this.toPercent(start) : 0;
  });
  readonly endPercent = computed(() => {
    const end = this.endAt();
    return end !== null ? this.toPercent(end) : 100;
  });

  constructor() {
    effect(() => {
      const vol = this.volume();
      const muted = this.isMuted();
      this.saveVolumeState(vol, muted);
      this.syncVideoAudio(vol, muted);
    });
  }

  initEditor(hash$: Observable<string>): void {
    hash$
      .pipe(
        switchMap((hash) => this.clipEditorApiService.getClipData(hash)),
        tap((data) => {
          this._clip.set(data);
          this._duration.set(0);
          this.pendingSeekTime = 0;
          this.playbackTime.set(0);
          this.startAt.set(null);
          this.endAt.set(null);
          this.isPlaying.set(false);
          this.syncFormControl(FormControlNames.START_AT, null);
          this.syncFormControl(FormControlNames.END_AT, null);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
    this.selectEditorMode(EditorModeType.TRIM);
  }

  selectEditorMode(mode: EditorModeType): void {
    this._selectedEditorMode.set(mode);
    this.clipEditorFormService.createForm(mode);
    this.bindFormTimeControls();
  }

  registerVideoElement(element: HTMLVideoElement | undefined): void {
    this._videoElement.set(element);
    if (element) {
      this.syncVideoAudio(this.volume(), this.isMuted());
      if (Number.isFinite(element.duration) && element.duration > 0) {
        this._duration.set(element.duration);
      }
    }
    this.flushPendingSeek();
  }

  setVolume(value: number): void {
    const clamped = this.clamp(value, 0, 1);
    this.volume.set(clamped);
    if (clamped > 0 && this.isMuted()) {
      this.isMuted.set(false);
    }
  }

  toggleMute(): void {
    if (!this.isMuted() && this.volume() === 0) {
      this.volume.set(0.5);
      this.isMuted.set(false);
      return;
    }
    this.isMuted.update((m) => !m);
  }

  onVolumeChange(videoVolume: number, videoMuted: boolean): void {
    if (Number.isFinite(videoVolume)) {
      const clamped = this.clamp(videoVolume, 0, 1);
      if (!videoMuted && clamped > 0) {
        this.volume.set(clamped);
      }
    }
    this.isMuted.set(videoMuted);
  }

  onLoadedMetadata(duration: number): void {
    if (Number.isFinite(duration) && duration > 0) {
      this._duration.set(duration);
    }
    this.flushPendingSeek();
  }

  onTimeUpdate(time: number): void {
    if (this._activeMarker() === 'playback') return;

    this.playbackTime.set(time);

    const end = this.endAt();
    if (end !== null && time >= end) {
      this._videoElement()?.pause();
      this.seekTo(end, true);
    }
  }

  onPlay(): void {
    const video = this._videoElement();
    this.isPlaying.set(true);

    const start = this.startAt();
    const end = this.endAt();
    if (!video) return;

    if (start !== null && video.currentTime < start) {
      video.currentTime = start;
      this.playbackTime.set(start);
    } else if (end !== null && video.currentTime >= end && start !== null) {
      video.currentTime = start;
      this.playbackTime.set(start);
    }
  }

  onPause(): void {
    const video = this._videoElement();
    if (video && this._activeMarker() !== 'playback') {
      this.playbackTime.set(video.currentTime);
    }
    this.isPlaying.set(false);
  }

  onEnded(): void {
    this.isPlaying.set(false);
  }

  playPause(): void {
    const video = this._videoElement();
    if (!video) return;

    if (video.paused) {
      void video.play();
    } else {
      video.pause();
    }
  }

  setStartAt(seconds: number | null, applyNow = false): void {
    const maxTime = this.getMaxTime();
    if (seconds === null) {
      this.startAt.set(null);
      this.syncFormControl(FormControlNames.START_AT, null);
      return;
    }

    const upperBound = this.endAt() !== null ? Math.min(maxTime, this.endAt()!) : maxTime;
    const normalized = this.clamp(seconds, 0, upperBound);
    this.startAt.set(normalized);
    this.syncFormControl(FormControlNames.START_AT, normalized);

    if (this.playbackTime() < normalized || applyNow) {
      this.seekTo(Math.max(this.playbackTime(), normalized), applyNow);
    }
  }

  setEndAt(seconds: number | null, applyNow = false): void {
    const maxTime = this.getMaxTime();
    if (seconds === null) {
      this.endAt.set(null);
      this.syncFormControl(FormControlNames.END_AT, null);
      return;
    }

    const lowerBound = this.startAt() ?? 0;
    const normalized = this.clamp(seconds, lowerBound, maxTime);
    this.endAt.set(normalized);
    this.syncFormControl(FormControlNames.END_AT, normalized);

    if (this.playbackTime() > normalized || applyNow) {
      this.seekTo(this.clamp(this.playbackTime(), lowerBound, normalized), applyNow);
    }
  }

  seekTo(seconds: number, syncVideo = true): void {
    const maxTime = this.getMaxTime();
    const normalized = maxTime > 0 ? this.clamp(seconds, 0, maxTime) : Math.max(0, seconds);
    this.playbackTime.set(normalized);

    const video = this._videoElement();
    if (!syncVideo || !video) return;

    if (video.readyState >= 1) {
      this.pendingSeekTime = null;
      video.currentTime = normalized;
    } else {
      this.pendingSeekTime = normalized;
    }
  }

  playFrom(seconds: number): void {
    const target = this.clamp(seconds, 0, this.getMaxTime());
    this.startAt.set(target);
    this.syncFormControl(FormControlNames.START_AT, target);
    this.seekTo(target, true);

    const video = this._videoElement();
    if (video && video.paused) {
      void video.play();
    }
  }

  // --- Obsługa markerów na timeline ---

  beginMarkerDrag(marker: TimelineMarkerType): void {
    this._activeMarker.set(marker);
  }

  endMarkerDrag(): void {
    const wasPlayback = this._activeMarker() === 'playback';
    this._activeMarker.set(null);

    if (wasPlayback) {
      this.seekTo(this.playbackTime(), true);
    }
  }

  moveMarkerToRatio(ratio: number, minGapSeconds = 0.2): void {
    const marker = this._activeMarker();
    if (!marker) return;

    const maxTime = this.getMaxTime();
    if (maxTime <= 0) return;

    const targetTime = this.clamp(ratio, 0, 1) * maxTime;

    if (marker === 'start') {
      const currentEnd = this.endAt() ?? maxTime;
      const maxStart = Math.max(0, currentEnd - minGapSeconds);
      const nextStart = this.clamp(targetTime, 0, maxStart);
      this.startAt.set(nextStart);
      this.syncFormControl(FormControlNames.START_AT, nextStart);
      if (this.playbackTime() < nextStart) {
        this.seekTo(nextStart, true);
      }
    } else if (marker === 'end') {
      const currentStart = this.startAt() ?? 0;
      const minEnd = Math.min(maxTime, currentStart + minGapSeconds);
      const nextEnd = this.clamp(targetTime, minEnd, maxTime);
      this.endAt.set(nextEnd);
      this.syncFormControl(FormControlNames.END_AT, nextEnd);
      if (this.playbackTime() > nextEnd) {
        this.seekTo(nextEnd, true);
      }
    } else if (marker === 'playback') {
      const nextPlay = this.clamp(targetTime, 0, maxTime);
      this.seekTo(nextPlay, true);
    }
  }

  clickTrackAtRatio(ratio: number): void {
    const maxTime = this.getMaxTime();
    if (maxTime <= 0) return;

    const nextPlay = this.clamp(ratio * maxTime, 0, maxTime);
    this.seekTo(nextPlay, true);
  }

  private bindFormTimeControls(): void {
    this.formSyncReset$.next();

    const form = this.clipEditorFormService.form();
    if (!form) return;

    const startControl = form.get(FormControlNames.START_AT);
    const endControl = form.get(FormControlNames.END_AT);

    startControl?.valueChanges
      .pipe(takeUntil(this.formSyncReset$), takeUntilDestroyed(this.destroyRef))
      .subscribe((rawValue: unknown) => {
        this.setStartAt(this.parseSecondsInput(rawValue), true);
      });

    endControl?.valueChanges
      .pipe(takeUntil(this.formSyncReset$), takeUntilDestroyed(this.destroyRef))
      .subscribe((rawValue: unknown) => {
        this.setEndAt(this.parseSecondsInput(rawValue), true);
      });
  }

  saveChanges(data: ClipTransformRequest): void {
    const hash = this.clip()?.hash;
    if (hash)
      this.clipEditorApiService
        .queueChanges(hash, data)
        .pipe(
          tap(() => {
            this.jobsManagerApiService.refresh();
          }),
        )
        .subscribe();
  }

  private syncVideoAudio(vol: number, muted: boolean): void {
    const video = this._videoElement();
    if (!video) return;
    if (video.volume !== vol) {
      video.volume = vol;
    }
    if (video.muted !== muted) {
      video.muted = muted;
    }
  }

  private loadInitialVolume(): number {
    try {
      const raw = localStorage.getItem(VOLUME_STORAGE_KEY);
      if (raw === null) return 1;
      const parsed = Number(raw);
      return Number.isFinite(parsed) ? this.clamp(parsed, 0, 1) : 1;
    } catch {
      return 1;
    }
  }

  private loadInitialMuted(): boolean {
    try {
      return localStorage.getItem(MUTED_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  private saveVolumeState(vol: number, muted: boolean): void {
    try {
      localStorage.setItem(VOLUME_STORAGE_KEY, String(vol));
      localStorage.setItem(MUTED_STORAGE_KEY, String(muted));
    } catch {
      // Ignoruj błędy dostępu do localStorage (np. tryb prywatny / SSR)
    }
  }

  private syncFormControl(controlName: FormControlNames, value: number | null): void {
    const control = this.clipEditorFormService.form()?.get(controlName);
    if (!control) return;

    if (control.value !== value) {
      control.setValue(value, { emitEvent: false });
    }
  }

  private parseSecondsInput(value: unknown): number | null {
    if (value === null || value === undefined || value === '') {
      return null;
    }
    const num = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(num) ? num : null;
  }

  private flushPendingSeek(): void {
    const video = this._videoElement();
    if (!video || this.pendingSeekTime === null || video.readyState < 1) return;

    const maxTime = this.getMaxTime();
    const target =
      maxTime > 0
        ? this.clamp(this.pendingSeekTime, 0, maxTime)
        : Math.max(0, this.pendingSeekTime);
    this.pendingSeekTime = null;
    video.currentTime = target;
    this.playbackTime.set(target);
  }

  private getMaxTime(): number {
    const d = this._duration();
    if (d > 0) return d;
    const videoDur = this._videoElement()?.duration;
    return videoDur && Number.isFinite(videoDur) && videoDur > 0 ? videoDur : 0;
  }

  private toPercent(seconds: number): number {
    const maxTime = this.getMaxTime();
    if (maxTime <= 0) return 0;
    return this.clamp((seconds / maxTime) * 100, 0, 100);
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }
}
