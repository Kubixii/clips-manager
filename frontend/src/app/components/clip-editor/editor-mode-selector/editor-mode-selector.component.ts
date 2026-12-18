import { Component, inject } from '@angular/core';
import { EditorModeType, editorModeTypeSelector } from '../clip-editor.types';

import { ClipEditorService } from '../clip-editor.service';

@Component({
  selector: 'cm-editor-mode-selector',
  imports: [],
  templateUrl: './editor-mode-selector.component.html',
  styleUrl: './editor-mode-selector.component.scss',
})
export class EditorModeSelectorComponent {
  private readonly clipEditorService = inject(ClipEditorService);

  readonly selectedMode = this.clipEditorService.selectedEditorMode;

  readonly modes = editorModeTypeSelector;

  changeMode(mode: EditorModeType): void {
    this.clipEditorService.selectEditorMode(mode);
  }
}
