import { Type } from '@angular/core';

export interface PortalConfig<Context = any, Return = any> {
  content: Type<any>;
  context?: Context;
}
