import { BreakpointObserver } from '@angular/cdk/layout';
import { Component, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { filter, map } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { ConfirmService } from '../core/confirm.service';
import { CountsService } from '../core/counts.service';
import { RESOURCES } from '../core/resources';
import { siteLink } from '../core/site';

interface NavItem {
  label: string;
  icon: string;
  path: string;
  /** Second address that belongs to this entry (the "Page texts" tab). */
  alsoPath?: string;
  /** Unread number shown next to the label. */
  badge?: () => number;
}

const isUnder = (url: string, path: string) => url === path || (path !== '/' && url.startsWith(path + '/'));

/** The frame around every admin screen: top bar, menu (a slide-out drawer on phones), and the content area. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, MatSidenavModule, MatToolbarModule, MatListModule, MatIconModule, MatButtonModule, MatBadgeModule],
  template: `
    <mat-sidenav-container class="container">
      <mat-sidenav #nav [mode]="mobile() ? 'over' : 'side'" [opened]="!mobile()" class="nav" [fixedInViewport]="true" role="navigation">
        <!-- Logo file lives in frontend/public (copied to the build root). It is cached for a year: bump ?v= if the file changes. -->
        <div class="brand"><img src="logo.webp?v=1" alt="" width="40" height="40"><div><strong>ACR INNOVATIVE</strong></div></div>
        <mat-nav-list>
          @for (item of items; track item.path) {
            <a mat-list-item [routerLink]="item.path" [class.active]="active() === item" [attr.aria-current]="active() === item ? 'page' : null" (click)="closeIfMobile()">
              <mat-icon matListItemIcon>{{ item.icon }}</mat-icon>
              <span matListItemTitle>{{ item.label }}</span>
              @if (item.badge?.(); as unread) {
                <span matListItemMeta class="badge" [attr.aria-label]="unread + ' unread'">{{ unread }}</span>
              }
            </a>
          }
        </mat-nav-list>
        <div class="foot">
          <a mat-stroked-button [href]="siteHome" target="_blank" rel="noopener"><mat-icon>open_in_new</mat-icon> View website</a>
          <button mat-flat-button type="button" class="logout" (click)="logout()"><mat-icon>logout</mat-icon> Log out</button>
        </div>
      </mat-sidenav>

      <mat-sidenav-content>
        <mat-toolbar class="top">
          @if (mobile()) {
            <button mat-icon-button type="button" (click)="nav.toggle()" aria-label="Open menu"><mat-icon matBadge="!" [matBadgeHidden]="counts.unreadTotal() === 0" matBadgeSize="small">menu</mat-icon></button>
          }
          <span class="title"></span>
          <span class="spacer"></span>
          <!-- Who is logged in (display only; log out is in the sidebar). -->
          <span class="user" [title]="auth.user()?.email ?? ''"><mat-icon>account_circle</mat-icon> <span class="who">{{ auth.user()?.name }}</span></span>
        </mat-toolbar>
        <main class="content"><router-outlet /></main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: `
    /* Fixed height: the content area scrolls by itself, so the top bar and the sticky Save bars stay on screen. */
    .container { height: 100vh; height: 100dvh; background: #f7f7f4; }
    /* Sidebar: deep green matching the logo (logo greens: #00904a fill, #3dbb3d ring). Material list tokens recoloured for the dark background. */
    .nav {
      width: 240px; background: #0b4425; color: #fff; border-right: 0; display: flex; flex-direction: column;
      --mat-sidenav-container-shape: 0; --mat-sidenav-container-background-color: #0b4425;
      --mat-list-list-item-label-text-color: rgba(255, 255, 255, 0.86);
      --mat-list-list-item-hover-label-text-color: #fff;
      --mat-list-list-item-focus-label-text-color: #fff;
      --mat-list-list-item-leading-icon-color: rgba(255, 255, 255, 0.7);
      --mat-list-list-item-hover-leading-icon-color: #fff;
      --mat-list-list-item-hover-state-layer-color: #fff;
      --mat-list-list-item-focus-state-layer-color: #fff;
      --mat-list-list-item-label-text-size: 14px;
      --mat-list-list-item-one-line-container-height: 44px;
      --mat-list-active-indicator-shape: 4px; /* small radius on all corners */
    }
    .nav mat-nav-list { padding: 4px 10px; }
    .nav mat-nav-list a { margin-bottom: 2px; }
    .brand { display: flex; align-items: center; gap: 10px; padding: 20px 14px 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.1); margin-bottom: 8px; }
    .brand img { flex: none; display: block; }
    .brand div { display: flex; flex-direction: column; line-height: 1.25; }
    .brand strong { font-size: 16px; white-space: nowrap; font-weight: 700; letter-spacing: 0.06em; color: #fff; }
    .nav .active { background: rgba(61, 187, 61, 0.22); --mat-list-list-item-label-text-color: #fff; --mat-list-list-item-leading-icon-color: #7ee07e; }
    .foot a { --mat-button-outlined-label-text-color: #fff; --mat-button-outlined-outline-color: rgba(255, 255, 255, 0.35); --mat-button-outlined-container-shape: 4px; width: 100%; }
    .foot .logout { --mat-button-filled-container-color: rgba(198, 40, 40, 0.8); --mat-button-filled-label-text-color: #fff; --mat-button-filled-container-shape: 4px; width: 100%; margin-top: 10px; }
    .badge { background: #c62828; color: #fff !important; border-radius: 12px; padding: 2px 8px; font-size: 12px; min-width: 20px; text-align: center; }
    .foot { margin-top: auto; padding: 16px; }
    .top { position: sticky; top: 0; z-index: 10; background: #fff; border-bottom: 1px solid #e5e5e0; }
    .title { font-size: 18px; margin-left: 4px; }
    .spacer { flex: 1; }
    .user { display: flex; align-items: center; gap: 8px; font-size: 14px; color: #444; padding: 0 8px; }
    .content { padding: 24px; max-width: 980px; margin: 0 auto; }
    @media (max-width: 900px) { .content { padding: 14px 12px 24px; } .who { display: none; } }
  `,
})
export class Shell implements OnInit, OnDestroy {
  readonly auth = inject(AuthService);
  readonly counts = inject(CountsService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);
  private readonly breakpoints = inject(BreakpointObserver);
  @ViewChild('nav') private nav!: MatSidenav;

  readonly mobile = toSignal(this.breakpoints.observe('(max-width: 900px)').pipe(map((r) => r.matches)), { initialValue: false });
  readonly siteHome = siteLink('/');
  private timer?: ReturnType<typeof setInterval>;

  readonly items: NavItem[] = [
    { label: 'Dashboard', icon: 'dashboard', path: '/' },
    { label: 'Home', icon: 'home', path: '/pages/home' },
    { label: 'Services', icon: 'handyman', path: '/services', alsoPath: '/pages/services' },
    { label: 'About', icon: 'info', path: '/pages/about' },
    { label: 'How We Work', icon: 'account_tree', path: '/pages/how-we-work' },
    { label: 'Insights', icon: 'edit_note', path: '/insights', alsoPath: '/pages/insights' },
    { label: 'Careers', icon: 'work', path: '/careers', alsoPath: '/pages/careers' },
    { label: 'Contact', icon: 'contact_mail', path: '/pages/contact' },
    { label: 'Messages', icon: 'mail', path: '/inbox/messages', badge: this.counts.unreadMessages },
    { label: 'Applications', icon: 'description', path: '/inbox/applications', badge: this.counts.unreadApplications },
    { label: 'Settings', icon: 'settings', path: '/settings' },
  ];

  private readonly url = signal(this.router.url);
  /** The highlighted entry. A list such as /lists/slides counts as part of the page it belongs to. */
  readonly active = computed(() => {
    const url = this.url().split(/[?#]/)[0];
    const list = Object.values(RESOURCES).find((r) => r.backPath && isUnder(url, r.basePath));
    const place = list?.backPath ?? url;
    return this.items.find((i) => isUnder(place, i.path) || (i.alsoPath && isUnder(place, i.alsoPath)));
  });

  ngOnInit() {
    this.counts.refresh();
    this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)).subscribe((e) => {
      this.url.set(e.urlAfterRedirects);
      this.counts.refresh();
    });
    this.timer = setInterval(() => this.counts.refresh(), 60_000);
  }

  ngOnDestroy() {
    clearInterval(this.timer);
  }

  /** Sidebar "Log out": ask first, so a mis-click does not end the session. */
  async logout() {
    const ok = await this.confirm.ask({ title: 'Log out?', message: 'Are you sure you want to log out of the admin portal?', confirmText: 'Log out', danger: true });
    if (ok) this.auth.logout();
  }

  closeIfMobile() {
    if (this.mobile()) this.nav.close();
  }
}
