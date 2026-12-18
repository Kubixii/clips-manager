import { CanActivateFn, Router } from '@angular/router';

import { QUERY_PARAMS } from './constants/consts';
import { inject } from '@angular/core';

export const hasSelectedEditorGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const value = route.queryParamMap.get(QUERY_PARAMS.CLIP);

  if (value !== null && value.trim() !== '') {
    return true;
  }

  return router.createUrlTree(['']);
};
