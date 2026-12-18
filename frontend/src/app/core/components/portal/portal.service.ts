import { ComponentRef, Injectable, Injector, ViewContainerRef } from '@angular/core';
import {
  DestroyCallback,
  MODAL_CONTEXT,
  MODAL_INSTANCE,
  PortalDestroy,
} from './portal-context.provider';
import { ReplaySubject, catchError, forkJoin, of, take } from 'rxjs';

import { PortalConfig } from './portal.schema';

@Injectable({
  providedIn: 'root',
})
export class PortalService {
  private template?: ViewContainerRef;
  private parentInjector?: Injector;

  registerTemplateAndInjector(template: ViewContainerRef, injector: Injector): void {
    this.template = template;
    this.parentInjector = injector;
  }

  open<Context = any, Return = any>(config: PortalConfig<Context, Return>): Promise<Return> {
    if (!this.template || !this.parentInjector) {
      return Promise.reject(
        new Error(
          'PortalService nie został zarejestrowany. Wywołaj najpierw registerTemplateAndInjector.',
        ),
      );
    }

    return new Promise<Return>((resolve, reject) => {
      this.createPortalView(config, resolve, reject);
    });
  }

  private createPortalView<Context = any, Return = any>(
    { content, context }: PortalConfig<Context, Return>,
    resolvePromise: (value: Return | PromiseLike<Return>) => void,
    rejectPromise: (reason?: any) => void,
  ): void {
    let componentRef: ComponentRef<unknown>;

    const destroyType = new ReplaySubject<PortalDestroy>(1);
    const callbacks: DestroyCallback[] = [{ type: 'observable', callback: () => of(null) }];

    const executeCleanup = (type: PortalDestroy, onComplete: () => void) => {
      destroyType.next(type);

      callbacks.filter((cb) => cb.type === 'void').forEach(({ callback }) => callback?.());

      const asyncObservables = callbacks
        .filter((cb) => cb.type === 'observable')
        .map(({ callback }) => callback?.().pipe(take(1)));

      forkJoin(asyncObservables).subscribe((e) => {
        onComplete();
        componentRef?.destroy();
      });
    };

    const injector = Injector.create({
      providers: [
        { provide: MODAL_CONTEXT, useValue: context },
        {
          provide: MODAL_INSTANCE,
          useFactory: () => ({
            destroyType: () => destroyType.asObservable(),
            onDestroy: (cb: DestroyCallback) => callbacks.push(cb),
            resolve: (result: Return) =>
              executeCleanup(PortalDestroy.RESOLVE, () => resolvePromise(result)),
            reject: (reason?: any) =>
              executeCleanup(PortalDestroy.REJECT, () => rejectPromise(reason)),
          }),
        },
      ],
      parent: this.parentInjector,
    });

    componentRef = this.template!.createComponent(content, { injector });
  }
}
