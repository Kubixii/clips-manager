import {
  ClipTransformRequest,
  ClipTransformType,
  CompressTransformParams,
  TrimTransformParams,
} from '@shared/endpoints/clips-transform.types';
import { Component, inject } from '@angular/core';
import {
  EditorModeType,
  EditorModesConfig,
  FormControlNames,
  InputType,
} from '../clip-editor.types';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { ClipEditorFormService } from '../clip-editor-form.service';
import { ClipEditorService } from '../clip-editor.service';
import { JsonPipe } from '@angular/common';

@Component({
  selector: 'cm-editor-mode-settings',
  imports: [ReactiveFormsModule, FormsModule],
  templateUrl: './editor-mode-settings.component.html',
  styleUrl: './editor-mode-settings.component.scss',
})
export class EditorModeSettingsComponent {
  private readonly clipEditorService = inject(ClipEditorService);
  private readonly clipEditorFormService = inject(ClipEditorFormService);

  readonly inputType = InputType;
  readonly form = this.clipEditorFormService.form;
  readonly isFormReady = this.clipEditorFormService.isFormReady.asReadonly();
  readonly settings = EditorModesConfig;

  readonly selectedEditorMode = this.clipEditorService.selectedEditorMode;

  save(): void {
    const payload = this.preparePayload();
    if (payload) this.clipEditorService.saveChanges(payload);
  }

  preparePayload(): ClipTransformRequest | null {
    const values = this.form().value;
    const clip = this.clipEditorService.clip();
    switch (this.selectedEditorMode()) {
      case EditorModeType.TRIM: {
        return {
          type: ClipTransformType.TRIM,
          filename: clip?.filename ?? '',
          targetFilename: values[FormControlNames.NAME],
          startTime: values[FormControlNames.START_AT],
          endTime: values[FormControlNames.END_AT],
        } as TrimTransformParams;
      }
      case EditorModeType.COMPRESS: {
        return {
          type: ClipTransformType.COMPRESS,
          filename: clip?.filename ?? '',
          targetFilename: values[FormControlNames.NAME],
          compressTargetSize: values[FormControlNames.TARGET_MAX_SIZE],
        } as CompressTransformParams;
      }
      default: {
        return null;
      }
    }
  }
}
