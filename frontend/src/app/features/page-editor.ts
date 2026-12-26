import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { firstValueFrom } from 'rxjs';
import { Api } from '../core/api.service';
import { NotifyService } from '../core/notify.service';
import { FieldDef, FieldType, PAGE_SECTIONS, PageSection, SECTION_TABS, SectionTab } from '../core/resources';
import { siteLink } from '../core/site';
import { UnsavedChangesBase } from '../core/unsaved';
import { Field } from '../shared/field';
import { PageHeader } from '../shared/page-header';
import { SectionTabs } from '../shared/section-tabs';

interface Block {
  id: number;
  blockKey: string;
  label: string;
  type: 'TEXT' | 'TEXTAREA' | 'RICHTEXT' | 'IMAGE' | 'LINK';
  value: string;
  mediaId: number | null;
}

/** One collapsible part of the page, ready to draw. */
interface SectionView {
  title: string;
  lists: { label: string; path: string }[];
  fields: FieldDef[];
}

type BlockValue = string | number | null;

const TYPE_MAP: Record<Block['type'], FieldType> = { TEXT: 'textarea', TEXTAREA: 'textarea', RICHTEXT: 'richtext', IMAGE: 'image', LINK: 'link' };
const controlName = (b: Block) => `b${b.id}`;

/**
 * Edits one fixed page (Home, About, ...): its texts and pictures ("content blocks"), grouped into the sections
 * described by PAGE_SECTIONS in core/resources.ts, with buttons to the lists that belong to each section.
 * Button addresses (*_url), the page name and the search-engine details are not shown here and are never sent.
 */
@Component({
  selector: 'app-page-editor',
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatExpansionModule, MatIconModule, MatProgressSpinnerModule, PageHeader, Field, SectionTabs],
  template: `
    @if (tabs(); as t) {
      <app-section-tabs [tabs]="t" [current]="'/pages/' + key()" />
    }
    @if (loading()) {
      <div class="center"><mat-spinner diameter="40" /></div>
    } @else if (form(); as f) {
      <app-page-header [title]="page().title" help="Open a section to change it. Words inside [[double square brackets]] are shown highlighted in gold.">
        <a mat-stroked-button [href]="siteUrl()" target="_blank" rel="noopener"><mat-icon>open_in_new</mat-icon> View on website</a>
      </app-page-header>

      <form [formGroup]="f" (ngSubmit)="save()" novalidate>
        <mat-accordion multi>
          <!-- Tracked by object: "Discard changes" makes new objects, so every field is drawn again with its saved value. -->
          @for (s of sections(); track s) {
            <mat-expansion-panel [expanded]="open.has(s.title)" (opened)="open.add(s.title)" (closed)="open.delete(s.title)">
              <mat-expansion-panel-header><mat-panel-title>{{ s.title }}</mat-panel-title></mat-expansion-panel-header>
              @if (s.lists.length) {
                <div class="lists">
                  @for (l of s.lists; track l.path) {
                    <a mat-stroked-button [routerLink]="l.path"><mat-icon>list</mat-icon> Edit list: {{ l.label }}</a>
                  }
                </div>
              }
              @for (d of s.fields; track d.key) {
                <app-field [def]="d" [control]="ctl(d.key)" />
              }
            </mat-expansion-panel>
          }
        </mat-accordion>

        @if (changed().length) {
          <div class="bar">
            <button mat-button type="button" (click)="discard()" [disabled]="saving()">Discard changes</button>
            <button mat-flat-button type="submit" [disabled]="saving()">
              @if (saving()) {
                <mat-spinner diameter="20" />
              } @else {
                <mat-icon>save</mat-icon>
              }
              Save changes
            </button>
          </div>
        }
      </form>
    }
  `,
  styles: `
    .center { display: flex; justify-content: center; padding: 48px; }
    .lists { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 18px; }
    .bar { position: sticky; bottom: 0; display: flex; justify-content: flex-end; gap: 8px; padding: 12px 0; margin-top: 16px; background: linear-gradient(to top, #f7f7f4 70%, rgba(247, 247, 244, 0)); z-index: 5; }
  `,
})
export class PageEditor extends UnsavedChangesBase implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(Api);
  private readonly notify = inject(NotifyService);
  private readonly destroyRef = inject(DestroyRef);

  readonly key = signal('');
  readonly tabs = computed<SectionTab[] | undefined>(() => (SECTION_TABS as Record<string, SectionTab[]>)[this.key()]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly form = signal<FormGroup | null>(null);
  readonly page = signal<any>({});
  readonly sections = signal<SectionView[]>([]);
  /** Blocks whose value differs from the saved one. The Save bar and the "unsaved changes" warning depend on it. */
  readonly changed = signal<Block[]>([]);
  /** Titles of the open sections (kept when the fields are drawn again). */
  readonly open = new Set<string>();
  private blocks: Block[] = [];
  /** Block id -> the value that is saved on the server. */
  private saved = new Map<number, BlockValue>();

  hasUnsavedChanges() {
    return this.changed().length > 0;
  }

  siteUrl() {
    return siteLink(this.page().viewUrl ?? '/');
  }

  ctl(name: string): FormControl {
    return this.form()!.controls[name] as FormControl;
  }

  ngOnInit() {
    // The router keeps this screen when the sidebar goes from one page to another, so load again on every change.
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((p) => this.load(p.get('key')!));
  }

  private async load(key: string) {
    this.key.set(key);
    this.loading.set(true);
    this.form.set(null);
    this.changed.set([]);
    this.open.clear();
    try {
      const [pages, blocks] = await Promise.all([
        firstValueFrom(this.api.get<any[]>('/pages')),
        firstValueFrom(this.api.get<Block[]>('/content-blocks', { pageKey: key })),
      ]);
      if (this.key() !== key) return; // another page was opened meanwhile
      const page = pages.find((p) => p.key === key);
      if (!page) throw new Error('unknown page');
      this.page.set(page);
      this.blocks = blocks.filter((b) => !b.blockKey.endsWith('_url'));
      this.saved = new Map(this.blocks.map((b) => [b.id, b.type === 'IMAGE' ? b.mediaId : b.value]));
      this.build();
      this.loading.set(false);
    } catch (e) {
      if (this.key() !== key) return;
      this.notify.error(e);
      this.router.navigateByUrl('/');
    }
  }

  /** (Re)creates the fields from the saved values. */
  private build() {
    const form = new FormGroup(Object.fromEntries(this.blocks.map((b) => [controlName(b), new FormControl(this.saved.get(b.id))])));
    form.valueChanges.subscribe(() => this.updateChanged());
    this.form.set(form);
    this.sections.set(this.sectionViews());
    this.changed.set([]);
  }

  private sectionViews(): SectionView[] {
    const defs: PageSection[] = PAGE_SECTIONS[this.key()] ?? [];
    const prefixOf = (b: Block) => b.blockKey.split('_')[0];
    const known = new Set(defs.flatMap((s) => s.prefixes ?? []));
    const views = defs.map((s) => ({
      title: s.title,
      lists: s.lists ?? [],
      fields: this.blocks.filter((b) => s.prefixes?.includes(prefixOf(b))).map((b) => this.fieldFor(b)),
    }));
    const others = this.blocks.filter((b) => !known.has(prefixOf(b)));
    if (others.length) views.push({ title: 'Other texts', lists: [], fields: others.map((b) => this.fieldFor(b)) });
    return views.filter((v) => v.fields.length || v.lists.length);
  }

  private fieldFor(b: Block): FieldDef {
    const type = TYPE_MAP[b.type];
    const highlight = b.value?.includes('[[');
    return {
      key: controlName(b), label: b.label, type,
      rows: type === 'textarea' ? (b.type === 'TEXTAREA' || b.value.length > 120 ? 4 : highlight || b.value.includes('\n') ? 2 : 1) : undefined,
      hint: type === 'textarea' && b.value.includes('\n') ? 'A new line here is a line break on the website.' : undefined,
      required: false,
      // The RICHTEXT blocks hold formatted HTML; image blocks hold a picture.
    };
  }

  private current(b: Block): BlockValue {
    const v = this.ctl(controlName(b)).value;
    return b.type === 'IMAGE' ? v || null : (v ?? '');
  }

  private updateChanged() {
    if (!this.form()) return; // the user already left for another page
    this.changed.set(this.blocks.filter((b) => this.current(b) !== this.saved.get(b.id)));
  }

  async save() {
    const changes = this.changed().map((b) => ({ block: b, value: this.current(b) }));
    if (!changes.length || this.saving()) return;
    this.saving.set(true);
    try {
      await firstValueFrom(this.api.patch(`/pages/${this.key()}/blocks`, {
        blocks: changes.map(({ block, value }) => (block.type === 'IMAGE' ? { id: block.id, mediaId: value } : { id: block.id, value })),
      }));
      for (const { block, value } of changes) this.saved.set(block.id, value);
      this.updateChanged(); // anything typed while saving still counts as unsaved
      this.notify.success('Saved');
    } catch (e) {
      this.notify.error(e);
    } finally {
      this.saving.set(false);
    }
  }

  discard() {
    this.build();
  }
}
