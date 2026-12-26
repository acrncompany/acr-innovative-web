/**
 * The admin's "map" of editable content. Each entry describes ONE content type: where it lives in the API,
 * which fields its form has, and how its list looks. The generic list and form screens
 * (features/resource/*) build everything from these descriptions, so adding a field here adds it to the form.
 */

export type FieldType =
  | 'text' | 'textarea' | 'richtext' | 'number' | 'bool' | 'select' | 'status'
  | 'image' | 'icon' | 'link' | 'email' | 'datetime' | 'color';

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  max?: number;
  rows?: number;
  hint?: string;
  placeholder?: string;
  options?: { value: string | number | boolean; label: string }[];
  /** Options loaded from another API list (the category pickers). */
  optionsFrom?: 'serviceCategories' | 'postCategories';
  /** Optional date: when emptied it is saved as "no date" (otherwise an empty value leaves the saved date alone). */
  clearable?: boolean;
  /** Show the field only when this returns true for the current form values. */
  showIf?: (values: any) => boolean;
  /**
   * Number field: name of an on/off field in the same form. When that is switched on for an item that did not have it,
   * this field is filled with the last used position + 1 (the user can still change it).
   */
  nextPositionWhen?: string;
  /** Picture field: hide the "Remove" button (the picture can only be changed). */
  noRemove?: boolean;
  /** Heading shown above this field and the ones after it (used by the settings screen). */
  section?: string;
}

export interface ListDef {
  primary: (r: any) => string;
  secondary?: (r: any) => string;
  /** Relative upload path for a thumbnail, e.g. r.image?.path */
  thumb?: (r: any) => string | null | undefined;
  /** Font Awesome class shown as a glyph when there is no thumbnail. */
  icon?: (r: any) => string | null | undefined;
  /** Rows are grouped under a heading (e.g. services by category). */
  groupBy?: (r: any) => string;
  /** Show drag handles / up-down arrows and save the new order. */
  sortable?: boolean;
  /** Row has a Published/Draft status. */
  hasStatus?: boolean;
  /** Extra filter above the list. */
  filter?: 'status' | 'serviceCategory' | 'postCategory';
  emptyText: string;
}

export interface ResourceConfig {
  key: string;
  endpoint: string;
  title: string;
  singular: string;
  /** Router path of the list screen (relative to /admin). */
  basePath: string;
  /** Where "Back" goes (default: basePath). */
  backPath?: string;
  backLabel?: string;
  help?: string;
  fields: FieldDef[];
  /** Fixed values: sent as a list filter AND as defaults/forced values when saving (e.g. { group: 'WHY_CHOOSE' }). */
  fixed?: Record<string, string>;
  /** Defaults for new items. */
  defaults?: Record<string, any>;
  seo?: { kind: 'service' | 'post'; titleKey: string; textKey: string };
  list: ListDef;
  /** Single record without a list (site settings). */
  singleton?: boolean;
  noDelete?: boolean;
  /** No "Add" button and no "new" screen. */
  noCreate?: boolean;
  /** Refuse to hide the last visible item (the slideshow must never be empty). */
  keepOneVisible?: boolean;
  /** Tabs shown above the list. */
  tabs?: SectionTab[];
}

/** Tabs above the screens of one sidebar entry. "Page texts" is the page editor of that page. */
export interface SectionTab {
  label: string;
  path: string;
}
export const SECTION_TABS: Record<'services' | 'insights' | 'careers', SectionTab[]> = {
  services: [
    { label: 'All services', path: '/services' },
    { label: 'Groups', path: '/services/categories' },
    { label: 'Page texts', path: '/pages/services' },
  ],
  insights: [
    { label: 'Articles', path: '/insights' },
    { label: 'Categories', path: '/insights/categories' },
    { label: 'Page texts', path: '/pages/insights' },
  ],
  careers: [
    { label: 'Jobs', path: '/careers' },
    { label: 'Page texts', path: '/pages/careers' },
  ],
};

const STATUS_OPTIONS = [
  { value: 'PUBLISHED', label: 'Visible on the website' },
  { value: 'DRAFT', label: 'Hidden (draft)' },
];
const status = (hint?: string): FieldDef => ({ key: 'status', label: 'Visibility', type: 'status', options: STATUS_OPTIONS, hint });
const ICON_HINT = 'The small picture shown on the card.';

/** The settings used every now and then: their own small screen, and also part of the full settings form. */
const LOGO_FIELDS: FieldDef[] = [
  { key: 'logoId', label: 'Logo (page header)', type: 'image', section: 'Logos & icons' },
  { key: 'footerLogoId', label: 'Logo (page footer)', type: 'image' },
  { key: 'faviconId', label: 'Browser icon (favicon)', type: 'image', hint: 'The tiny icon on browser tabs and phone home screens. A square picture works best (your logo). All the sizes are made automatically.' },
];
const CONTACT_FIELDS: FieldDef[] = [
  { key: 'contactEmail', label: 'Public email address', type: 'email', required: true, max: 200, section: 'Contact', hint: 'Shown on the website. The Careers page has its own copy of this email: change it there too (Careers → Page texts → How to apply, “paragraph 2”).' },
  { key: 'notificationEmail', label: 'Send form alerts to', type: 'email', required: true, max: 200, hint: 'New messages and job applications are emailed here.' },
];

const REGISTRY: ResourceConfig[] = [
  // ------------------------------------------------------------------ services
  {
    key: 'services', endpoint: '/services', title: 'Services', singular: 'service', basePath: '/services',
    help: 'Each service has its own page on the website. Drag to change the order within a group.',
    seo: { kind: 'service', titleKey: 'title', textKey: 'summary' },
    tabs: SECTION_TABS.services,
    defaults: { status: 'PUBLISHED', showOnHome: false, icon: 'fas fa-building' },
    fields: [
      { key: 'categoryId', label: 'Group', type: 'select', required: true, optionsFrom: 'serviceCategories', hint: 'Services are listed on the Services page under these headings.' },
      { key: 'title', label: 'Service name', type: 'text', required: true, max: 200 },
      { key: 'icon', label: 'Icon', type: 'icon', hint: ICON_HINT },
      { key: 'summary', label: 'Short description', type: 'textarea', required: true, max: 2000, rows: 3, hint: 'Shown on the service cards.' },
      { key: 'body', label: 'Full description', type: 'richtext', hint: 'Shown on this service’s own page.' },
      { key: 'showOnHome', label: 'Show on the home page', type: 'bool', hint: 'Home page shows its chosen services in a row of cards.' },
      { key: 'homeSummary', label: 'Shorter text for the home page', type: 'textarea', max: 2000, rows: 2, showIf: (v) => !!v.showOnHome, hint: 'Optional. If empty, the short description is used.' },
      { key: 'homeSortOrder', label: 'Position on home page', type: 'number', required: true, showIf: (v) => !!v.showOnHome, nextPositionWhen: 'showOnHome', hint: 'The lowest number appears first.' },
      status(),
    ],
    list: {
      primary: (r) => r.title, secondary: (r) => r.summary, icon: (r) => r.icon, groupBy: (r) => r.category?.title ?? 'Other',
      sortable: true, hasStatus: true, filter: 'serviceCategory', emptyText: 'No services yet. Click “Add service” to create the first one.',
    },
  },
  {
    key: 'serviceCategories', endpoint: '/service-categories', title: 'Service groups', singular: 'group', basePath: '/services/categories',
    tabs: SECTION_TABS.services,
    help: 'The headings on the Services page (for example “Financial & Taxation”).',
    fields: [
      { key: 'title', label: 'Group name', type: 'text', required: true, max: 150 },
      { key: 'slug', label: 'Web address part', type: 'text', max: 160, hint: 'Leave empty to create it from the name.' },
    ],
    list: { primary: (r) => r.title, sortable: true, emptyText: 'No groups yet.' },
  },

  // ------------------------------------------------------------------ insights
  {
    key: 'posts', endpoint: '/posts', title: 'Insights', singular: 'article', basePath: '/insights',
    help: 'Articles shown on the Insights page. Drafts are hidden from visitors.',
    seo: { kind: 'post', titleKey: 'title', textKey: 'excerpt' },
    tabs: SECTION_TABS.insights,
    defaults: { status: 'DRAFT', showOnHome: false, authorName: 'ACR Team' },
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true, max: 250 },
      { key: 'categoryId', label: 'Category', type: 'select', required: true, optionsFrom: 'postCategories' },
      { key: 'coverId', label: 'Cover image', type: 'image', hint: 'Shown on the article and in the Insights list.' },
      { key: 'excerpt', label: 'Short summary', type: 'textarea', required: true, max: 5000, rows: 4, hint: 'Shown in the Insights list. Leave a blank line between paragraphs.' },
      { key: 'body', label: 'Article', type: 'richtext' },
      { key: 'authorName', label: 'Author', type: 'text', required: true, max: 150 },
      status('Only “Visible” articles appear on the website.'),
      { key: 'publishedAt', label: 'Publish date', type: 'datetime', hint: 'Leave empty to use today. A future date schedules the article: it appears on that day.' },
      { key: 'showOnHome', label: 'Show on the home page', type: 'bool', hint: 'The 3 newest such articles appear on the home page.' },
      { key: 'homeSummary', label: 'Shorter text for the home page', type: 'textarea', max: 2000, rows: 2, showIf: (v) => !!v.showOnHome, hint: 'Optional.' },
    ],
    list: {
      primary: (r) => r.title, secondary: (r) => `${r.category?.name ?? ''} · ${r.publishedAt ? new Date(r.publishedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'not published yet'}`,
      thumb: (r) => r.cover?.path, hasStatus: true, filter: 'status', emptyText: 'No articles yet. Click “Add article” to write the first one.',
    },
  },
  {
    key: 'postCategories', endpoint: '/post-categories', title: 'Article categories', singular: 'category', basePath: '/insights/categories',
    tabs: SECTION_TABS.insights,
    fields: [
      { key: 'name', label: 'Category name', type: 'text', required: true, max: 100 },
      { key: 'slug', label: 'Web address part', type: 'text', max: 120, hint: 'Leave empty to create it from the name.' },
    ],
    list: { primary: (r) => r.name, sortable: true, emptyText: 'No categories yet.' },
  },

  // ------------------------------------------------------------------ careers
  {
    key: 'jobs', endpoint: '/jobs', title: 'Job openings', singular: 'job', basePath: '/careers',
    help: 'Published jobs appear on the Careers page with an application form. Applications arrive under “Applications”.',
    tabs: SECTION_TABS.careers,
    defaults: { status: 'DRAFT', employmentType: 'Full-time' },
    fields: [
      { key: 'title', label: 'Job title', type: 'text', required: true, max: 200 },
      { key: 'location', label: 'Location', type: 'text', required: true, max: 150, placeholder: 'Calicut, Kerala' },
      { key: 'employmentType', label: 'Type', type: 'text', required: true, max: 80, placeholder: 'Full-time' },
      { key: 'department', label: 'Department', type: 'text', max: 120 },
      { key: 'description', label: 'Job description', type: 'richtext' },
      status(),
      { key: 'closingDate', label: 'Closing date', type: 'datetime', clearable: true, hint: 'Optional. After this date the job disappears from the website.' },
    ],
    list: { primary: (r) => r.title, secondary: (r) => `${r.location} · ${r.employmentType}`, sortable: true, hasStatus: true, filter: 'status', emptyText: 'No job openings. Visitors can still send an open application from the Careers page.' },
  },

  // ------------------------------------------------------------------ home page lists
  {
    key: 'slides', endpoint: '/hero-slides', title: 'Home page slideshow', singular: 'slide', basePath: '/lists/slides', backPath: '/pages/home', backLabel: 'Home page',
    help: 'The big pictures at the top of the home page. At least one slide must stay visible.',
    noCreate: true, noDelete: true, keepOneVisible: true,
    fields: [
      { key: 'imageId', label: 'Background picture', type: 'image', noRemove: true, hint: '1920x1080, subject in the centre' },
      { key: 'heading', label: 'Heading', type: 'textarea', required: true, max: 300, rows: 2, hint: 'Press Enter to start a new line.' },
      { key: 'accentText', label: 'Highlighted second line', type: 'text', max: 200, hint: 'Optional. Shown in gold under the heading.' },
      { key: 'lead', label: 'Large sub-heading', type: 'text', required: true, max: 500, hint: 'Not shown on phones' },
      { key: 'body', label: 'Description', type: 'textarea', max: 1000, rows: 3, hint: 'Optional. Not shown on phones' },
    ],
    list: { primary: (r) => String(r.heading).replace(/\n/g, ' '), secondary: (r) => r.lead, thumb: (r) => r.image?.path, hasStatus: true, emptyText: 'No slides.' },
  },
  statsConfig('home-stats', 'HOME', 'Home page numbers', '/lists/home-stats', '/pages/home', 'Home page', 'The four numbers in the gold bar under the slideshow.'),
  featureConfig('process', 'HOME_PROCESS', 'Our approach (3 steps)', '/lists/process', '/pages/home', 'Home page', 'The three boxes “Discover / Strategise / Execute”.'),
  featureConfig('why', 'WHY_CHOOSE', 'Why choose us', '/lists/why', '/pages/home', 'Home page', 'The four boxes under “Why leading businesses choose ACR”.'),
  featureConfig('trust', 'HOME_TRUST', 'Trust badges', '/lists/trust', '/pages/home', 'Home page', 'The three short labels under the services row.', false),

  // ------------------------------------------------------------------ other pages' lists
  featureConfig('pillars', 'ABOUT_PILLAR', 'Mission, vision & values', '/lists/pillars', '/pages/about', 'About page', 'The three columns on the About page.'),
  featureConfig('disciplines', 'TEAM_DISCIPLINE', 'Our team’s disciplines', '/lists/disciplines', '/pages/about', 'About page', 'The four small cards next to the founder on the About page.'),
  statsConfig('about-stats', 'ABOUT', 'About page numbers', '/lists/about-stats', '/pages/about', 'About page', 'The “track record” numbers on the About page.'),
  {
    key: 'team', endpoint: '/team-members', title: 'Leadership team', singular: 'team member', basePath: '/lists/team', backPath: '/pages/about', backLabel: 'About page',
    help: 'People shown in the “Leadership & Team” box on the About page.',
    defaults: { status: 'PUBLISHED', icon: 'fas fa-user-tie' },
    fields: [
      { key: 'name', label: 'Name', type: 'text', required: true, max: 150 },
      { key: 'role', label: 'Role', type: 'text', required: true, max: 200 },
      { key: 'photoId', label: 'Photo', type: 'image', hint: 'Optional. Without a photo the icon below is shown.' },
      { key: 'icon', label: 'Icon (used when there is no photo)', type: 'icon' },
      { key: 'bio', label: 'About this person', type: 'textarea', required: true, max: 5000, rows: 8, hint: 'Leave a blank line between paragraphs.' },
      status(),
    ],
    list: { primary: (r) => r.name, secondary: (r) => r.role, thumb: (r) => r.photo?.path, icon: (r) => r.icon, sortable: true, hasStatus: true, emptyText: 'No team members.' },
  },
  featureConfig('steps', 'ENGAGEMENT_STEP', 'How we work: the steps', '/lists/steps', '/pages/how-we-work', 'How We Work page', 'The numbered steps. The order here is the step number (01, 02, ...).', true, true),
  featureConfig('perks', 'CAREER_PERK', 'Why join us', '/lists/perks', '/pages/careers', 'Careers page', 'The three boxes at the top of the Careers page.'),
  featureConfig('areas', 'CAREER_AREA', 'Areas we hire in', '/lists/areas', '/pages/careers', 'Careers page', 'The small cards listing the kinds of people we hire.'),

  // ------------------------------------------------------------------ settings area
  {
    key: 'offices', endpoint: '/offices', title: 'Offices', singular: 'office', basePath: '/settings/offices', backPath: '/settings', backLabel: 'Settings',
    help: 'Shown in the website footer, on the Contact page and in Google’s business information.',
    defaults: { isHeadOffice: false },
    fields: [
      { key: 'name', label: 'Name in the footer', type: 'text', required: true, max: 200, placeholder: 'India (Head Office)' },
      { key: 'shortName', label: 'Name on the Contact page', type: 'text', required: true, max: 100, placeholder: 'India Office' },
      { key: 'addressLines', label: 'Address (footer)', type: 'textarea', required: true, max: 1000, rows: 4, hint: 'One line per row.' },
      { key: 'contactAddressLines', label: 'Address (Contact page)', type: 'textarea', max: 1000, rows: 3, hint: 'Optional. If empty, the footer address is used.' },
      { key: 'phone', label: 'Phone (as shown)', type: 'text', required: true, max: 50, placeholder: '+91 9447157549' },
      { key: 'phoneRaw', label: 'Phone (digits only)', type: 'text', required: true, max: 20, placeholder: '+919447157549', hint: 'Used for tap-to-call and Google. Digits with an optional + at the start.' },
      { key: 'email', label: 'Email for this office', type: 'email', max: 200 },
      { key: 'isHeadOffice', label: 'Head office', type: 'bool' },
      { key: 'streetAddress', label: 'Street address (for Google)', type: 'text', required: true, max: 300, section: 'For Google (business information)' },
      { key: 'city', label: 'City', type: 'text', required: true, max: 100 },
      { key: 'region', label: 'State / region', type: 'text', max: 100 },
      { key: 'postalCode', label: 'Postal code', type: 'text', max: 20 },
      { key: 'country', label: 'Country', type: 'text', required: true, max: 100 },
      { key: 'countryCode', label: 'Country code', type: 'text', required: true, max: 2, placeholder: 'IN', hint: 'Two capital letters.' },
    ],
    list: { primary: (r) => r.name, secondary: (r) => `${r.city} · ${r.phone}`, sortable: true, emptyText: 'No offices.' },
  },
  {
    key: 'social', endpoint: '/social-links', title: 'Social media links', singular: 'link', basePath: '/settings/social', backPath: '/settings', backLabel: 'Settings',
    help: 'Icons shown in the website footer.',
    defaults: { visible: true, platform: 'linkedin' },
    fields: [
      { key: 'platform', label: 'Network', type: 'select', required: true, options: ['facebook', 'instagram', 'linkedin', 'twitter', 'youtube', 'whatsapp'].map((p) => ({ value: p, label: p[0].toUpperCase() + p.slice(1) })) },
      { key: 'url', label: 'Page address', type: 'text', required: true, max: 500, placeholder: 'https://www.linkedin.com/company/…', hint: 'Must start with https://' },
      { key: 'visible', label: 'Show on website', type: 'bool' },
    ],
    list: { primary: (r) => r.platform, secondary: (r) => r.url, sortable: true, emptyText: 'No social links yet.' },
  },
  menuConfig('menu-header', 'HEADER', 'Top menu', '/settings/menu-header'),
  menuConfig('menu-footer', 'FOOTER', 'Footer menu', '/settings/menu-footer'),
  {
    key: 'contact-logo', endpoint: '/settings', title: 'Contact and logo', singular: 'settings', basePath: '/settings/contact', backPath: '/settings', backLabel: 'Settings', singleton: true,
    fields: [...CONTACT_FIELDS, ...LOGO_FIELDS],
    list: { primary: () => '', emptyText: '' },
  },
  // Every business field. Not linked from the menus: open /admin/settings/general directly.
  {
    key: 'settings', endpoint: '/settings', title: 'Website details', singular: 'settings', basePath: '/settings/general', backPath: '/settings', backLabel: 'Settings', singleton: true,
    fields: [
      { key: 'siteName', label: 'Full business name', type: 'text', required: true, max: 200, section: 'Business name' },
      { key: 'legalName', label: 'Legal name', type: 'text', required: true, max: 250, hint: 'Used in the copyright line and for Google.' },
      { key: 'brandName', label: 'Name in the page header', type: 'text', required: true, max: 200 },
      { key: 'brandSub', label: 'Small text under it', type: 'text', required: true, max: 200 },
      { key: 'tagline', label: 'Tagline', type: 'text', required: true, max: 300 },
      { key: 'foundingYear', label: 'Year founded', type: 'text', max: 10 },
      { key: 'orgDescription', label: 'Short business description', type: 'textarea', max: 500, rows: 3, hint: 'Used by Google to understand your business.' },
      ...LOGO_FIELDS,
      ...CONTACT_FIELDS,
      { key: 'headerButtonLabel', label: 'Header button text', type: 'text', required: true, max: 100, section: 'Header & footer' },
      { key: 'headerButtonUrl', label: 'Header button link', type: 'link', required: true, max: 300 },
      { key: 'footerText', label: 'Copyright line', type: 'text', required: true, max: 1000, hint: '{year} is replaced by the current year automatically.' },
      { key: 'defaultMetaTitleSuffix', label: 'Name added to page titles', type: 'text', required: true, max: 200, section: 'Google & sharing defaults', hint: 'Page titles look like “About Us — This name”.' },
      { key: 'defaultMetaDescription', label: 'Default description', type: 'textarea', required: true, max: 400, rows: 3, hint: 'Used for pages without their own description (aim for under 160 characters).' },
      { key: 'defaultOgImageId', label: 'Default sharing picture', type: 'image', hint: 'Shown when a page is shared on WhatsApp, LinkedIn, Facebook…' },
      { key: 'keywords', label: 'Keywords', type: 'text', max: 500 },
      { key: 'author', label: 'Site author', type: 'text', required: true, max: 200 },
      { key: 'themeColor', label: 'Browser colour', type: 'color', hint: 'Colours the address bar on phones.' },
    ],
    list: { primary: () => '', emptyText: '' },
  },
];

function featureConfig(
  key: string, group: string, title: string, basePath: string, backPath: string, backLabel: string, help: string,
  withBody = true, withSubtitle = false,
): ResourceConfig {
  return {
    key, endpoint: '/feature-items', title, singular: 'item', basePath, backPath, backLabel, help,
    fixed: { group }, defaults: { status: 'PUBLISHED' },
    fields: [
      { key: 'icon', label: 'Icon', type: 'icon' },
      { key: 'title', label: 'Title', type: 'text', required: true, max: 200 },
      ...(withSubtitle ? [{ key: 'subtitle', label: 'Sub-heading', type: 'text', max: 200 } as FieldDef] : []),
      ...(withBody ? [{ key: 'body', label: 'Text', type: 'textarea', required: true, max: 2000, rows: 4 } as FieldDef] : []),
      status(),
    ],
    list: { primary: (r) => r.title, secondary: (r) => r.body, icon: (r) => r.icon, sortable: true, hasStatus: true, emptyText: 'Nothing here yet.' },
  };
}

function statsConfig(key: string, group: string, title: string, basePath: string, backPath: string, backLabel: string, help: string): ResourceConfig {
  const home = group === 'HOME';
  return {
    key, endpoint: '/stats', title, singular: 'number', basePath, backPath, backLabel, help, fixed: { group },
    defaults: { status: 'PUBLISHED', suffix: '+' },
    fields: [
      { key: 'label', label: 'Label', type: 'text', required: true, max: 150, placeholder: 'Years of Experience' },
      { key: 'value', label: 'Number', type: 'number', clearable: true, hint: 'The number counts up when visitors see it. Leave empty if you use a word below.' },
      { key: 'suffix', label: 'After the number', type: 'text', max: 10, placeholder: '+' },
      { key: 'textValue', label: 'Or a word instead of a number', type: 'text', max: 100, placeholder: 'All Sectors' },
      ...(home ? [{ key: 'iconId', label: 'Icon picture', type: 'image' } as FieldDef] : [{ key: 'description', label: 'Description', type: 'textarea', max: 1000, rows: 3 } as FieldDef]),
      status(),
    ],
    list: {
      primary: (r) => `${r.textValue ?? (r.value ?? '') + (r.suffix ?? '')}  ${r.label}`, secondary: (r) => r.description ?? '',
      thumb: (r) => r.icon?.path, sortable: true, hasStatus: true, emptyText: 'No numbers yet.',
    },
  };
}

function menuConfig(key: string, location: string, title: string, basePath: string): ResourceConfig {
  return {
    key, endpoint: '/menu-items', title, singular: 'menu item', basePath, backPath: '/settings', backLabel: 'Settings',
    help: 'Drag to change the order.', fixed: { location }, defaults: { visible: true },
    fields: [
      { key: 'label', label: 'Text', type: 'text', required: true, max: 100 },
      { key: 'url', label: 'Link', type: 'link', required: true, max: 300, placeholder: '/services', hint: 'For pages on this website use /about, /services, … For other sites use https://' },
      { key: 'visible', label: 'Show in menu', type: 'bool' },
    ],
    list: { primary: (r) => r.label, secondary: (r) => r.url, sortable: true, emptyText: 'No menu items.' },
  };
}

export const RESOURCES: Record<string, ResourceConfig> = Object.fromEntries(REGISTRY.map((r) => [r.key, r]));
/**
 * The collapsible sections of each page editor, in the order they appear on the website.
 * `prefixes`: a text belongs to the section when its block key starts with one of these ("about_title" -> about).
 * `lists`: the lists shown in that part of the page, reached with an "Edit list" button.
 * A block that matches no section is shown under "Other texts", so nothing can disappear.
 */
export interface PageSection {
  title: string;
  prefixes?: string[];
  lists?: { label: string; path: string }[];
}
export const PAGE_SECTIONS: Record<string, PageSection[]> = {
  home: [
    { title: 'Slideshow', lists: [{ label: 'Slides', path: '/lists/slides' }] },
    { title: 'Numbers bar', lists: [{ label: 'Numbers', path: '/lists/home-stats' }] },
    { title: 'Core services', prefixes: ['services'], lists: [{ label: 'Trust badges', path: '/lists/trust' }, { label: 'Services', path: '/services' }] },
    { title: 'About ACR', prefixes: ['about'] },
    { title: 'Our approach', prefixes: ['process'], lists: [{ label: 'The 3 steps', path: '/lists/process' }] },
    { title: 'Why choose us', prefixes: ['why'], lists: [{ label: 'Reasons', path: '/lists/why' }] },
    { title: 'Latest articles', prefixes: ['insights'], lists: [{ label: 'Articles', path: '/insights' }] },
    { title: 'Call to action (bottom of the page)', prefixes: ['cta'] },
  ],
  about: [
    { title: 'Introduction', prefixes: ['hero'] },
    { title: 'Mission, vision & values', lists: [{ label: 'Mission, vision & values', path: '/lists/pillars' }] },
    { title: 'Leadership & team', prefixes: ['team'], lists: [{ label: 'Leadership team', path: '/lists/team' }, { label: 'Team disciplines', path: '/lists/disciplines' }] },
    { title: 'Track record', prefixes: ['track'], lists: [{ label: 'Numbers', path: '/lists/about-stats' }] },
  ],
  'how-we-work': [
    { title: 'Introduction', prefixes: ['hero'] },
    { title: 'The steps', lists: [{ label: 'Steps', path: '/lists/steps' }] },
    { title: 'Call to action (bottom of the page)', prefixes: ['cta'] },
  ],
  services: [
    { title: 'Introduction', prefixes: ['hero'] },
    { title: 'Call to action (bottom of the page)', prefixes: ['cta'] },
  ],
  insights: [
    { title: 'Introduction', prefixes: ['hero'] },
    { title: 'Call to action (bottom of the page)', prefixes: ['cta'] },
  ],
  careers: [
    { title: 'Introduction', prefixes: ['hero'], lists: [{ label: 'Why join us', path: '/lists/perks' }] },
    { title: 'How to apply', prefixes: ['apply'], lists: [{ label: 'Areas we hire in', path: '/lists/areas' }] },
    { title: 'Current openings', prefixes: ['jobs'], lists: [{ label: 'Jobs', path: '/careers' }] },
    { title: 'Application form', prefixes: ['form', 'consent'] },
  ],
  contact: [
    { title: 'Introduction', prefixes: ['hero'] },
    { title: 'Offices', lists: [{ label: 'Offices & phone numbers', path: '/settings/offices' }] },
    { title: 'Email', prefixes: ['email'] },
    { title: 'Contact form', prefixes: ['form', 'consent'] },
  ],
};
