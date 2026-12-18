import {
  Component,
  ElementRef,
  OnInit,
  TemplateRef,
  ViewEncapsulation,
  contentChild,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { MODAL_INSTANCE, PortalDestroy, PortalInstance } from '../portal/portal-context.provider';
import { delay, switchMap, tap, timer } from 'rxjs';

@Component({
  selector: 'cm-modal',
  imports: [],
  templateUrl: './modal.component.html',
  styleUrl: './modal.component.scss',
  host: {
    '[style.--backdrop]': 'backdrop() ? "rgba(0, 0, 0,0.4)" : "transparent"',
    '[class.centered]': 'isCentered()',
    '(mousedown)': 'onMouseDown($event)',
    '(click)': 'onHostClick($event)',
  },
})
export class ModalComponent implements OnInit {
  private readonly instance = inject<PortalInstance>(MODAL_INSTANCE);
  private readonly el = inject(ElementRef);
  readonly backdrop = input<boolean>(true);
  readonly isCentered = input<boolean>(true);
  readonly backdropDismiss = input<boolean>(true);

  private readonly isMouseDownOnHost = signal<boolean>(false);
  protected readonly visible = signal<boolean>(true);

  protected exitAnimation = signal<'slide-out-resolve' | 'slide-out-reject'>('slide-out-resolve');

  ngOnInit(): void {
    this.instance.onDestroy({
      type: 'observable',
      callback: () => {
        this.visible.set(false);
        return this.instance.destroyType().pipe(
          tap((type) => {
            this.exitAnimation.set(
              type === PortalDestroy.RESOLVE ? 'slide-out-resolve' : 'slide-out-reject',
            );
          }),
          switchMap(() => timer(100)),
        );
      },
    });
  }

  protected onMouseDown(event: MouseEvent): void {
    this.isMouseDownOnHost.set(event.target === this.el.nativeElement);
  }

  protected onHostClick(event: MouseEvent): void {
    const isClickOnHost = event.target === this.el.nativeElement;

    if (this.backdropDismiss() && isClickOnHost && this.isMouseDownOnHost()) {
      this.dismissOnBackdrop();
    }

    this.isMouseDownOnHost.set(false);
  }

  protected dismissOnBackdrop(): void {
    this.instance.reject();
  }
}
