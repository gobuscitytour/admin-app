// One config drives the three generic routes: /[resource], /[resource]/new, /[resource]/[id].
// Field names follow ARCHITECTURE.md section 1 exactly. To add a content type, add an entry here
// (and the matching backend model + /admin/:resource route). See README.md.
//
// This module is plain data + tiny pure helpers, safe to import from server and client components.

import type { ResourceKey } from './types';

export type FieldType =
  | 'text'
  | 'textarea'
  | 'html' // rich text edited as raw HTML in a monospace textarea
  | 'number'
  | 'boolean'
  | 'select'
  | 'date' // YYYY-MM-DD
  | 'tags' // string[]
  | 'image' // {src, alt, focus?}
  | 'imageUrl' // a plain string URL / path / Unsplash photo id, with preview
  | 'group' // nested object, e.g. tagline {highlight, rest, em}
  | 'repeat'; // array of objects, e.g. places [{name, dropValue}]

export interface Field {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  placeholder?: string;
  rows?: number;
  min?: number;
  max?: number;
  options?: { value: string; label: string }[];
  /** image: show the CSS object-position "focus" input. */
  withFocus?: boolean;
  /** group / repeat: sub-fields. */
  fields?: Field[];
  /** repeat: label of one row, e.g. "Place". */
  itemLabel?: string;
  /** text: generate from this field's value while empty (slugs). */
  slugFrom?: string;
  /** Default for new items. */
  defaultValue?: unknown;
  /** Spans the full form width. */
  wide?: boolean;
}

export type ColumnType = 'text' | 'boolean' | 'image' | 'number' | 'date' | 'html';

export interface Column {
  /** Dot path into the item, e.g. "image.src". */
  path: string;
  label: string;
  type?: ColumnType;
}

export interface ResourceConfig {
  key: ResourceKey;
  /** Plural label (nav, headings). */
  label: string;
  /** Singular label (buttons). */
  singular: string;
  /** Field shown as the row/page title. */
  titleField: string;
  /** Optional field shown under the title in lists. */
  subtitleField?: string;
  columns: Column[];
  fields: Field[];
  /** Order is user-controlled via PATCH /admin/:resource/reorder. */
  reorderable: boolean;
  /** Public URL of an item on the site, for the "View" link. */
  publicPath?: (item: Record<string, unknown>) => string | null;
  description?: string;
}

const published: Field = {
  name: 'published',
  label: 'Published',
  type: 'boolean',
  defaultValue: true,
  help: 'Only published items appear on the website.',
};
const order: Field = {
  name: 'order',
  label: 'Order',
  type: 'number',
  min: 0,
  defaultValue: 0,
  help: 'Lower numbers come first. You can also reorder from the list.',
};
const slug = (from = 'title'): Field => ({
  name: 'slug',
  label: 'Slug',
  type: 'text',
  required: true,
  slugFrom: from,
  placeholder: 'lower-case-with-dashes',
  help: 'Used in the page URL. Changing it breaks existing links.',
});

export const RESOURCES: Record<ResourceKey, ResourceConfig> = {
  services: {
    key: 'services',
    label: 'Services',
    singular: 'Service',
    titleField: 'title',
    subtitleField: 'slug',
    description: 'Service landing pages (/services/[slug]). Featured services show on the home page.',
    reorderable: true,
    publicPath: (i) => (i.slug ? `/services/${i.slug}` : null),
    columns: [
      { path: 'image.src', label: '', type: 'image' },
      { path: 'title', label: 'Title' },
      { path: 'serviceName', label: 'Quote form name' },
      { path: 'featured', label: 'Featured', type: 'boolean' },
      { path: 'updatedAt', label: 'Updated', type: 'date' },
    ],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      slug(),
      {
        name: 'serviceName',
        label: 'Service name (quote form)',
        type: 'text',
        required: true,
        help: 'The value saved in a quote’s “Service” field.',
      },
      { name: 'summary', label: 'Summary', type: 'textarea', rows: 3, required: true, wide: true },
      {
        name: 'tagline',
        label: 'Tagline',
        type: 'group',
        wide: true,
        help: 'Rendered as “<highlight> <rest> <em>…</em>”.',
        fields: [
          { name: 'highlight', label: 'Highlight', type: 'text' },
          { name: 'rest', label: 'Rest', type: 'text' },
          { name: 'em', label: 'Emphasis', type: 'text' },
        ],
      },
      { name: 'image', label: 'Image', type: 'image', withFocus: true, wide: true },
      { name: 'featured', label: 'Featured on home page', type: 'boolean', defaultValue: false },
      order,
      published,
      {
        name: 'seo',
        label: 'SEO (optional)',
        type: 'group',
        wide: true,
        fields: [
          { name: 'title', label: 'Meta title', type: 'text' },
          { name: 'description', label: 'Meta description', type: 'textarea', rows: 2 },
        ],
      },
    ],
  },

  'trip-options': {
    key: 'trip-options',
    label: 'Trip options',
    singular: 'Trip option',
    titleField: 'title',
    subtitleField: 'key',
    description: 'One way, round trip and hourly cards.',
    reorderable: true,
    columns: [
      { path: 'image.src', label: '', type: 'image' },
      { path: 'title', label: 'Title' },
      { path: 'key', label: 'Key' },
      { path: 'quoteValue', label: 'Quote value' },
    ],
    fields: [
      {
        name: 'key',
        label: 'Key',
        type: 'select',
        required: true,
        options: [
          { value: 'one-way', label: 'one-way' },
          { value: 'round-trip', label: 'round-trip' },
          { value: 'hourly', label: 'hourly' },
        ],
      },
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'description', label: 'Description', type: 'textarea', rows: 3, wide: true },
      {
        name: 'badge',
        label: 'Badge',
        type: 'group',
        fields: [
          { name: 'symbol', label: 'Symbol', type: 'text', placeholder: '→' },
          { name: 'label', label: 'Label', type: 'text' },
        ],
      },
      { name: 'bestFor', label: 'Best for', type: 'tags', help: 'Press Enter or comma to add.' },
      {
        name: 'quoteValue',
        label: 'Quote form value',
        type: 'text',
        required: true,
        help: 'Value preselected in the quote form “Trip type”.',
      },
      { name: 'image', label: 'Image', type: 'image', withFocus: true, wide: true },
      order,
      published,
    ],
  },

  faqs: {
    key: 'faqs',
    label: 'FAQs',
    singular: 'FAQ',
    titleField: 'question',
    subtitleField: 'category',
    reorderable: true,
    columns: [
      { path: 'question', label: 'Question' },
      { path: 'category', label: 'Category' },
    ],
    fields: [
      { name: 'question', label: 'Question', type: 'text', required: true, wide: true },
      { name: 'answer', label: 'Answer', type: 'textarea', rows: 5, required: true, wide: true },
      { name: 'category', label: 'Category', type: 'text', defaultValue: 'general' },
      order,
      published,
    ],
  },

  areas: {
    key: 'areas',
    label: 'Areas',
    singular: 'Area',
    titleField: 'label',
    subtitleField: 'slug',
    description: 'Service area cards. Counties are edited in Settings.',
    reorderable: true,
    columns: [
      { path: 'image', label: '', type: 'image' },
      { path: 'label', label: 'Label' },
      { path: 'title', label: 'Title' },
      { path: 'places.length', label: 'Places', type: 'number' },
    ],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true, help: 'e.g. “North”' },
      { name: 'titleEm', label: 'Title emphasis', type: 'text', help: 'e.g. “suburbs”' },
      slug('label'),
      { name: 'label', label: 'Label', type: 'text', required: true },
      { name: 'description', label: 'Description', type: 'textarea', rows: 2, wide: true },
      { name: 'image', label: 'Image URL', type: 'imageUrl', wide: true },
      {
        name: 'places',
        label: 'Places',
        type: 'repeat',
        itemLabel: 'Place',
        wide: true,
        help: '“Drop value” prefills the quote form drop-off when a visitor picks the place.',
        fields: [
          { name: 'name', label: 'Name', type: 'text', required: true },
          { name: 'dropValue', label: 'Drop value', type: 'text' },
        ],
      },
      order,
      published,
    ],
  },

  reviews: {
    key: 'reviews',
    label: 'Reviews',
    singular: 'Review',
    titleField: 'author',
    subtitleField: 'context',
    reorderable: true,
    columns: [
      { path: 'image.src', label: '', type: 'image' },
      { path: 'author', label: 'Author' },
      { path: 'quoteHtml', label: 'Quote', type: 'html' },
      { path: 'rating', label: 'Rating', type: 'number' },
    ],
    fields: [
      {
        name: 'quoteHtml',
        label: 'Quote (HTML)',
        type: 'html',
        rows: 4,
        required: true,
        wide: true,
        help: 'Wrap words in <em>…</em> to highlight them.',
      },
      { name: 'author', label: 'Author', type: 'text', required: true },
      { name: 'context', label: 'Context', type: 'text', placeholder: 'Wedding, venue, Chicago' },
      {
        name: 'rating',
        label: 'Rating',
        type: 'select',
        defaultValue: '5',
        options: ['5', '4', '3', '2', '1'].map((v) => ({ value: v, label: `${v} ★` })),
      },
      { name: 'image', label: 'Image', type: 'image', wide: true },
      order,
      published,
    ],
  },

  posts: {
    key: 'posts',
    label: 'Blog posts',
    singular: 'Post',
    titleField: 'title',
    subtitleField: 'slug',
    description: 'Blog articles (/blog/[slug]), newest first.',
    reorderable: false,
    publicPath: (i) => (i.slug ? `/blog/${i.slug}` : null),
    columns: [
      { path: 'img', label: '', type: 'image' },
      { path: 'title', label: 'Title' },
      { path: 'cat', label: 'Category' },
      { path: 'publishedAt', label: 'Date', type: 'date' },
    ],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true, wide: true },
      slug(),
      { name: 'publishedAt', label: 'Publish date', type: 'date', required: true },
      { name: 'h1', label: 'Page H1 (HTML)', type: 'text', help: 'May contain <em>.', wide: true },
      { name: 'seo', label: 'SEO title', type: 'text' },
      { name: 'desc', label: 'Meta description', type: 'textarea', rows: 2 },
      { name: 'cat', label: 'Category', type: 'text' },
      { name: 'mins', label: 'Reading time (min)', type: 'number', min: 1, defaultValue: 5 },
      {
        name: 'img',
        label: 'Cover image',
        type: 'imageUrl',
        help: 'Unsplash photo id (photo-…), full URL or /assets path.',
      },
      { name: 'alt', label: 'Cover image alt text', type: 'text' },
      { name: 'excerpt', label: 'Excerpt', type: 'textarea', rows: 3, wide: true },
      {
        name: 'tagline',
        label: 'Card tagline',
        type: 'group',
        wide: true,
        help: 'Text on the blog card notch: “<highlight> <rest> <em>…</em>”.',
        fields: [
          { name: 'highlight', label: 'Highlight', type: 'text' },
          { name: 'rest', label: 'Rest', type: 'text' },
          { name: 'em', label: 'Emphasis', type: 'text' },
        ],
      },
      { name: 'kw', label: 'Keywords', type: 'tags', wide: true },
      { name: 'body', label: 'Body (HTML)', type: 'html', rows: 22, required: true, wide: true },
      published,
    ],
  },
};

export const RESOURCE_KEYS = Object.keys(RESOURCES) as ResourceKey[];

export function getResource(key: string): ResourceConfig | null {
  return (RESOURCES as Record<string, ResourceConfig>)[key] ?? null;
}

// ---------- helpers ----------

export function getPath(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, k) => {
    if (acc == null) return undefined;
    return (acc as Record<string, unknown>)[k];
  }, obj);
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function emptyFor(f: Field): unknown {
  if (f.defaultValue !== undefined) return f.defaultValue;
  switch (f.type) {
    case 'boolean':
      return false;
    case 'number':
      return '';
    case 'tags':
    case 'repeat':
      return [];
    case 'image':
      return f.withFocus ? { src: '', alt: '', focus: '50% 50%' } : { src: '', alt: '' };
    case 'group':
      return Object.fromEntries((f.fields ?? []).map((s) => [s.name, emptyFor(s)]));
    default:
      return '';
  }
}

export function blankRow(f: Field): Record<string, unknown> {
  return Object.fromEntries((f.fields ?? []).map((s) => [s.name, emptyFor(s)]));
}

/** Form state for an item (or a blank one), normalised so every input is controlled. */
export function toFormValues(cfg: ResourceConfig, item?: Record<string, unknown> | null) {
  const out: Record<string, unknown> = {};
  for (const f of cfg.fields) out[f.name] = normalise(f, item ? item[f.name] : undefined);
  return out;
}

function normalise(f: Field, v: unknown): unknown {
  if (v === undefined || v === null) return emptyFor(f);
  switch (f.type) {
    case 'tags':
      // Seed data stores post keywords as one comma string; accept both.
      if (typeof v === 'string') return v.split(',').map((s) => s.trim()).filter(Boolean);
      return Array.isArray(v) ? v.map(String) : [];
    case 'number':
    case 'select':
      return String(v);
    case 'date':
      return typeof v === 'string' ? v.slice(0, 10) : '';
    case 'image': {
      const o = typeof v === 'string' ? { src: v } : (v as Record<string, unknown>);
      return { ...(emptyFor(f) as object), ...o };
    }
    case 'group': {
      const o = (v ?? {}) as Record<string, unknown>;
      return Object.fromEntries((f.fields ?? []).map((s) => [s.name, normalise(s, o[s.name])]));
    }
    case 'repeat':
      return Array.isArray(v)
        ? v.map((row) =>
            Object.fromEntries(
              (f.fields ?? []).map((s) => [s.name, normalise(s, (row as Record<string, unknown>)?.[s.name])]),
            ),
          )
        : [];
    default:
      return v;
  }
}

/** Converts form state to the API payload (numbers as numbers, empty optional groups dropped). */
export function toPayload(cfg: ResourceConfig, values: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const f of cfg.fields) out[f.name] = serialise(f, values[f.name]);
  return out;
}

function serialise(f: Field, v: unknown): unknown {
  switch (f.type) {
    case 'number': {
      if (v === '' || v === null || v === undefined) return undefined;
      const n = Number(v);
      return Number.isFinite(n) ? n : v;
    }
    case 'select':
      if (f.name === 'rating') return Number(v);
      return v;
    case 'text':
    case 'textarea':
    case 'html':
      return typeof v === 'string' ? v.trim() : v;
    case 'group':
      return Object.fromEntries(
        (f.fields ?? []).map((s) => [s.name, serialise(s, (v as Record<string, unknown>)?.[s.name])]),
      );
    case 'repeat':
      return Array.isArray(v)
        ? v.map((row) =>
            Object.fromEntries((f.fields ?? []).map((s) => [s.name, serialise(s, (row as Record<string, unknown>)[s.name])])),
          )
        : [];
    default:
      return v;
  }
}

/** Resolves image values the site uses (full URL, Unsplash photo id, or site-relative path) for previews. */
export function imagePreviewUrl(src: unknown, width = 240): string | null {
  if (typeof src !== 'string' || !src.trim()) return null;
  const s = src.trim();
  if (/^https?:\/\//i.test(s)) {
    // Ask Unsplash for a thumbnail instead of the multi-megabyte original.
    try {
      const u = new URL(s);
      if (u.hostname === 'images.unsplash.com') {
        u.searchParams.set('w', String(width));
        u.searchParams.set('q', '60');
        if (!u.searchParams.has('auto')) u.searchParams.set('auto', 'format');
        return u.toString();
      }
    } catch {
      /* fall through */
    }
    return s;
  }
  if (s.startsWith('photo-')) return `https://images.unsplash.com/${s}?auto=format&fit=crop&w=${width}&q=60`;
  const site = (process.env.NEXT_PUBLIC_FRONTEND_URL || '').replace(/\/+$/, '');
  return `${site}/${s.replace(/^\/+/, '')}`;
}
