import {
  AfterViewInit,
  Component,
  Injector,
  Signal,
  TemplateRef,
  ViewContainerRef,
  inject,
  viewChild,
} from '@angular/core';

import { PortalService } from './portal.service';

@Component({
  selector: 'cm-portal',
  template: '<ng-container #host></ng-container>',
})
export class PortalComponent implements AfterViewInit {
  private readonly container: Signal<ViewContainerRef> = viewChild.required('host', {
    read: ViewContainerRef,
  });

  private readonly portalService = inject(PortalService);
  private parentInjector = inject(Injector);

  ngAfterViewInit(): void {
    this.portalService.registerTemplateAndInjector(this.container(), this.parentInjector);
  }
}
