// Types mirror ARCHITECTURE.md section 1 (data models) and section 2 (API envelopes).

export interface Doc {
  _id: string;
  /** The backend returns both _id and id. */
  id?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ImageRef {
  src: string;
  alt: string;
  focus?: string;
}

export interface Service extends Doc {
  slug: string;
  title: string;
  serviceName: string;
  summary: string;
  tagline: { highlight: string; rest: string; em: string };
  image: ImageRef;
  featured: boolean;
  order: number;
  published: boolean;
  seo?: { title?: string; description?: string };
}

export type TripKey = 'one-way' | 'round-trip' | 'hourly';

export interface TripOption extends Doc {
  key: TripKey;
  title: string;
  description: string;
  badge: { symbol: string; label: string };
  bestFor: string[];
  quoteValue: string;
  image: ImageRef;
  order: number;
  published: boolean;
}

export interface Faq extends Doc {
  question: string;
  answer: string;
  category: string;
  order: number;
  published: boolean;
}

export interface Area extends Doc {
  slug: string;
  title: string;
  titleEm: string;
  description: string;
  label: string;
  image: string;
  places: { name: string; dropValue: string }[];
  order: number;
  published: boolean;
}

export interface Review extends Doc {
  quoteHtml: string;
  author: string;
  context: string;
  rating: number;
  image: { src: string; alt: string };
  order: number;
  published: boolean;
}

export interface Post extends Doc {
  slug: string;
  title: string;
  h1: string;
  seo: string;
  desc: string;
  cat: string;
  mins: number;
  img: string;
  alt: string;
  excerpt: string;
  kw: string[];
  body: string;
  publishedAt: string;
  published: boolean;
  order?: number;
}

export interface Settings extends Partial<Doc> {
  siteName: string;
  brand: string;
  phone: string;
  phoneE164: string;
  whatsapp: string;
  email: string;
  address: string;
  serviceArea: string;
  passengerRange: string;
  heroTitle: string;
  heroLead: string;
  serviceStrip: string[];
  counties: string[];
  social: {
    instagram: string;
    facebook: string;
    tiktok: string;
    youtube: string;
    linkedin: string;
    x: string;
  };
}

export const QUOTE_STATUSES = ['new', 'contacted', 'quoted', 'booked', 'closed'] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export interface Coords {
  lat?: number;
  lng?: number;
  [k: string]: unknown;
}

export interface Quote extends Doc {
  tripType: TripKey;
  pickup: string;
  pickupCoords?: Coords | string | null;
  drop?: string;
  dropCoords?: Coords | string | null;
  date: string;
  time: string;
  returnDate?: string;
  returnTime?: string;
  hours?: number | string;
  stops?: string | string[];
  passengers: number;
  name: string;
  email: string;
  phone: string;
  service?: string;
  notes?: string;
  source: 'hero' | 'calendar';
  status: QuoteStatus;
  adminNotes?: string;
  moovs?: { requestId?: string; orderNumber?: string; syncedAt?: string; error?: string };
  meta?: { ip?: string; userAgent?: string; page?: string };
}

export const MESSAGE_STATUSES = ['new', 'read', 'replied', 'archived'] as const;
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

export interface Message extends Doc {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
  status: MessageStatus;
  meta?: { ip?: string; userAgent?: string };
}

export type Role = 'owner' | 'editor';

export interface AdminUser extends Doc {
  email: string;
  name?: string;
  picture?: string;
  googleId?: string;
  role: Role;
  active: boolean;
  lastLoginAt?: string;
}

/** GET /admin/stats. Shape is loosely specified by the contract, so every key is optional. */
export interface Stats {
  quotes?: { new?: number; total?: number; [k: string]: number | undefined };
  messages?: { new?: number; total?: number; [k: string]: number | undefined };
  content?: Partial<Record<ResourceKey, number>>;
  [k: string]: unknown;
}

export type ResourceKey = 'services' | 'trip-options' | 'faqs' | 'areas' | 'reviews' | 'posts';

export interface ListMeta {
  page?: number;
  limit?: number;
  total?: number;
}

export interface Envelope<T> {
  data: T;
  meta?: ListMeta & Record<string, unknown>;
}

export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}

export interface AuthResponse {
  token: string;
  user: AdminUser;
}

/** Result of every Server Action, consumed by useActionState in forms. */
export interface ActionState {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  /** Raw result data, e.g. the Moovs push response. */
  data?: unknown;
}
