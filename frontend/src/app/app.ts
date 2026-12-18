import { Component, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLinkWithHref, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';

import { JobsManagerComponent } from './components/jobs-manager/jobs-manager.component';
import { PortalComponent } from './core/components/portal/portal.component';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, PortalComponent, JobsManagerComponent, RouterLinkWithHref],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly router = inject(Router);

  readonly isClipsList = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(() => this.router.url.includes('/list')),
    ),
    { initialValue: this.router.url.includes('/list') },
  );
}
