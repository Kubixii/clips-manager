import { ROUTES, ROUTE_PARAMETERS } from './core/constants/consts';

import { ClipEditorComponent } from './components/clip-editor/clip-editor.component';
import { ClipsListComponent } from './components/clips-list/clips-list.component';
import { ManagerComponent } from './components/manager/manager.component';
import { Routes } from '@angular/router';
import { hasSelectedEditorGuard } from './core/guards';

export const routes: Routes = [
  {
    path: ROUTES.EMPTY,
    component: ManagerComponent,
    children: [
      {
        path: ROUTES.LIST,
        component: ClipsListComponent,
      },
      {
        path: ROUTES.EDITOR,
        canActivate: [hasSelectedEditorGuard],
        component: ClipEditorComponent,
      },
      {
        path: '**',
        redirectTo: ROUTES.DEFAULT_LIST_REDIRECT,
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
    pathMatch: 'full',
  },
];
