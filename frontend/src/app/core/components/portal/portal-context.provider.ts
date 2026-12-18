import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';

type DestroyCallbackCommon = {
  type: string;
  callback: Observable<unknown> | void;
};

type DestroyCallbackVoid = {
  type: 'void';
  callback: () => void;
};

type DestroyCallbackObservable = {
  type: 'observable';
  callback: () => Observable<unknown>;
};

export type DestroyCallback = DestroyCallbackVoid | DestroyCallbackObservable;

export enum PortalDestroy {
  RESOLVE = 'resolve',
  REJECT = 'reject',
}

export interface PortalInstance {
  resolve: (returnValue?: any) => void;
  reject: (returnValue?: any) => void;
  onDestroy: (callback: DestroyCallback) => void;
  destroyType: () => Observable<PortalDestroy>;
}

export const MODAL_CONTEXT = new InjectionToken<unknown>('MODAL_CONTEXT');

export const MODAL_INSTANCE = new InjectionToken<PortalInstance>('MODAL_INSTANCE');
