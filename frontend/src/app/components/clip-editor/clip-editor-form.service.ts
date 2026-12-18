import { EditorModeType, EditorModesConfig, InputType } from './clip-editor.types';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { Injectable, Signal, WritableSignal, inject, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class ClipEditorFormService {
  private readonly fb = inject(FormBuilder);

  private readonly _form: WritableSignal<FormGroup<any>> = signal<FormGroup<any>>(
    this.fb.group({}),
  );

  readonly form = this._form.asReadonly();

  readonly isFormReady = signal<boolean>(false);

  createForm(selectedMode: EditorModeType): void {
    this.isFormReady.set(false);
    const form = this.fb.group({});
    const controls = EditorModesConfig[selectedMode];
    controls.forEach((control) => {
      switch (control.type) {
        case InputType.NUMBER: {
          form.addControl(control.controlName, new FormControl<number>(0));
          break;
        }
        case InputType.TEXT: {
          form.addControl(control.controlName, new FormControl<string>(''));
          break;
        }
        default: {
          form.addControl(control.controlName, new FormControl<string>(''));
          break;
        }
      }
    });
    this._form.set(form);
    this.isFormReady.set(true);
  }
}
