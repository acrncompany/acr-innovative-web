import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SectionTab } from '../core/resources';

/** Row of tabs above the screens of one sidebar entry, e.g. All services | Groups | Page texts. Each tab is an ordinary link. */
@Component({
  selector: 'app-section-tabs',
  imports: [RouterLink],
  template: `
    <nav aria-label="Sections">
      @for (t of tabs(); track t.path) {
        <a [routerLink]="t.path" [class.on]="t.path === current()" [attr.aria-current]="t.path === current() ? 'page' : null">{{ t.label }}</a>
      }
    </nav>
  `,
  styles: `
    nav { display: flex; gap: 4px; border-bottom: 1px solid #e5e5e0; margin-bottom: 20px; overflow-x: auto; }
    a { padding: 12px 16px; color: #555; text-decoration: none; font-weight: 500; font-size: 14px; white-space: nowrap; border-bottom: 3px solid transparent; }
    a:hover, a:focus-visible { color: #1b7a3d; }
    .on { color: #1b7a3d; border-bottom-color: #1b7a3d; }
  `,
})
export class SectionTabs {
  readonly tabs = input.required<SectionTab[]>();
  /** Address of the tab that is open now. */
  readonly current = input.required<string>();
}
