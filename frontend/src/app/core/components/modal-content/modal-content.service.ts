import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class ModalContentService {
  private readonly _modalWidth = signal<number>(600);
  readonly modalWidth = this._modalWidth.asReadonly();

  setModalWidth(width: number): void {
    this._modalWidth.set(width);
  }

  resetModalWidth(): void {
    this._modalWidth.set(600);
  }
}
