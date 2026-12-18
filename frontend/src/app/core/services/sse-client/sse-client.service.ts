import { Injectable, NgZone, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { SseQueryParams, SseRequestOptions } from './sse-client.types';

import { HttpParams } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class SseClientService {
  private readonly zone = inject(NgZone);

  get<T = unknown>(url: string, options: SseRequestOptions = {}): Observable<T> {
    const fullUrl = this.buildUrl(url, options.params);
    const eventName = options.eventName ?? 'message';

    const rawStream$ = new Observable<unknown>((subscriber) => {
      const eventSource = new EventSource(fullUrl, {
        withCredentials: options.withCredentials ?? false,
      });

      const onEvent = (event: Event) => {
        const messageEvent = event as MessageEvent<string>;
        this.zone.run(() => {
          try {
            const payload: unknown = JSON.parse(messageEvent.data);
            subscriber.next(payload);
          } catch (error) {
            subscriber.error(error);
          }
        });
      };

      eventSource.addEventListener(eventName, onEvent);

      eventSource.onerror = (error) => {
        this.zone.run(() => {
          subscriber.error(error);
        });
      };

      return () => {
        eventSource.removeEventListener(eventName, onEvent);
        eventSource.close();
      };
    });

    // TODO: dodaj tu własne mapowanie / walidację / transformację payloadu
    return rawStream$.pipe(map((payload) => payload as T));
  }

  private buildUrl(url: string, params?: SseQueryParams): string {
    if (!params) {
      return url;
    }

    let httpParams: HttpParams;

    if (params instanceof HttpParams) {
      httpParams = params;
    } else {
      let acc = new HttpParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== null && value !== undefined) {
          acc = acc.set(key, String(value));
        }
      }
      httpParams = acc;
    }

    const query = httpParams.toString();
    if (!query) {
      return url;
    }

    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}${query}`;
  }
}
