import { HttpParams } from '@angular/common/http';

export type SseQueryParams =
  HttpParams | Record<string, string | number | boolean | null | undefined>;

export interface SseRequestOptions {
  params?: SseQueryParams;
  withCredentials?: boolean;
  eventName?: string;
}
