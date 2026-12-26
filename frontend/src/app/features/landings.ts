import { Component, OnInit, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { firstValueFrom } from 'rxjs';
import { Api } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { NotifyService } from '../core/notify.service';
import { siteLink } from '../core/site';
import { NavCard, NavCards } from '../shared/nav-cards';
import { PageHeader } from '../shared/page-header';

@Component({
  selector: 'app-settings-landing',
  imports: [PageHeader, NavCards],
  template: `
    <app-page-header title="Settings" />
    <app-nav-cards [cards]="cards" />
  `,
})
export class SettingsLanding {
  readonly cards: NavCard[] = [
    { title: 'Contact and logo', description: 'Email addresses, logos and browser icon', icon: 'business', path: '/settings/contact' },
    { title: 'Offices', description: 'Addresses and phone numbers (footer, Contact page, Google)', icon: 'location_on', path: '/settings/offices' },
    { title: 'Social links', description: 'LinkedIn, Facebook, Instagram…', icon: 'share', path: '/settings/social' },
    { title: 'My account', description: 'Change your password', icon: 'lock', path: '/settings/account' },
  ];
}

interface Dashboard {
  unreadMessages: number;
  unreadApplications: number;
  draftPosts: number;
  publishedPosts: number;
  draftJobs: number;
  publishedJobs: number;
  services: number;
}

@Component({
  selector: 'app-dashboard',
  imports: [MatButtonModule, MatIconModule, PageHeader, NavCards, MatProgressSpinnerModule],
  template: `
    <app-page-header [title]="'Welcome, ' + (auth.user()?.name || 'there')" />
    @if (data(); as d) {
      <!-- Shown only when something is waiting (unread messages/applications, draft articles). -->
      @if (attention().length) {
        <h2 class="h">Needs your attention</h2>
        <app-nav-cards [cards]="attention()" />
      }

      <h2 class="h">Your website</h2>
      <div class="stats">
        <div><strong>{{ d.publishedPosts }}</strong><span>articles published</span></div>
        <div><strong>{{ d.services }}</strong><span>services shown</span></div>      </div>
      <a mat-stroked-button [href]="home" target="_blank" rel="noopener"><mat-icon>open_in_new</mat-icon> Open the website</a>
    } @else {
      <mat-spinner diameter="36" />
    }
  `,
  styles: `
    .h { font-size: 16px; font-weight: 500; margin: 28px 0 10px; color: #444; }
    .stats { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
    .stats div { background: #fff; border: 1px solid #e5e5e0; border-radius: 12px; padding: 14px 20px; display: flex; flex-direction: column; min-width: 130px; }
    .stats strong { font-size: 26px; font-weight: 500; }
    .stats span { color: #666; font-size: 13px; }
  `,
})
export class DashboardPage implements OnInit {
  readonly auth = inject(AuthService);
  private readonly api = inject(Api);
  private readonly notify = inject(NotifyService);
  readonly data = signal<Dashboard | null>(null);
  readonly attention = signal<NavCard[]>([]);
  readonly home = siteLink('/');

  async ngOnInit() {
    try {
      const d = await firstValueFrom(this.api.get<Dashboard>('/dashboard'));
      this.data.set(d);
      const cards: NavCard[] = [];
      if (d.unreadMessages) cards.push({ title: `${d.unreadMessages} new message${d.unreadMessages > 1 ? 's' : ''}`, description: 'From the Contact form', icon: 'mail', path: '/inbox/messages' });
      if (d.unreadApplications) cards.push({ title: `${d.unreadApplications} new job application${d.unreadApplications > 1 ? 's' : ''}`, description: 'With CVs to download', icon: 'description', path: '/inbox/applications' });
      if (d.draftPosts) cards.push({ title: `${d.draftPosts} hidden article${d.draftPosts > 1 ? 's' : ''}`, description: 'Drafts not yet on the website', icon: 'edit_note', path: '/insights' });
      this.attention.set(cards);
    } catch (e) {
      this.notify.error(e);
    }
  }
}
