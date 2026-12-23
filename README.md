# GoBus admin panel

Next.js 16 (App Router, TypeScript) admin for the GoBus platform. Runs on **http://localhost:3001**
and talks only to the backend REST API (`/api/v1`, see `../ARCHITECTURE.md`). No UI library, no
Tailwind: one stylesheet (`app/globals.css`). The whole panel is `noindex` (metadata, `X-Robots-Tag`
header, `robots.txt`).

## Setup

```bash
cd admin
npm install
cp .env.example .env      # already created; fill in values
npm run dev               # http://localhost:3001
npm run build && npm start
```

| Variable | Purpose |
|---|---|
| `API_URL` | Backend base, e.g. `http://localhost:4000/api/v1`. Server-side only. |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google OAuth Web client ID (same as backend `GOOGLE_CLIENT_ID`). Google Cloud Console → APIs & Services → Credentials → OAuth client ID (Web). Authorized JavaScript origin: `http://localhost:3001` plus the production admin URL. |
| `SESSION_COOKIE_NAME` | httpOnly cookie that holds the backend JWT (default `gb_admin_token`). |
| `NEXT_PUBLIC_FRONTEND_URL` | Public site, for "View site" and "View on site" links and image previews of `assets/...` paths. |

## How auth works

1. `/login` loads Google Identity Services (`accounts.google.com/gsi/client`) and renders the
   "Sign in with Google" button.
2. The Google ID token (credential) is POSTed to the admin route handler `app/api/session/route.ts`,
   which calls backend `POST /auth/google`, then stores the returned JWT in an httpOnly,
   `sameSite=lax` cookie (`secure` in production; it expires with the JWT). `DELETE /api/session`
   and the "Sign out" button clear it.
3. `proxy.ts` (Next 16's name for `middleware.ts`) redirects every page except `/login`,
   `/api/session` and static files to `/login?next=…` when the cookie is missing.
4. All backend calls are server-side (`lib/api.ts`) with `Authorization: Bearer <cookie>` and
   `cache: 'no-store'`. A 401 from the backend (`token_expired`, `invalid_token`) redirects to
   `/login?expired=1`, where the proxy deletes the stale cookie.

**Before Google is configured:** leave `NEXT_PUBLIC_GOOGLE_CLIENT_ID` empty. The login page shows
"Google sign-in not configured" and, in `npm run dev` only, an email field that uses backend
`POST /auth/dev-login` (needs backend `NODE_ENV=development`, `ALLOW_DEV_LOGIN=true`, and the email
in `ADMIN_EMAILS` or an active AdminUser).

## Route map

| Route | What |
|---|---|
| `/login` | Google sign-in (dev email sign-in fallback) |
| `/` | Dashboard: `/admin/stats` counts, latest quotes and messages |
| `/quotes`, `/quotes/[id]` | Filter by status, search, paging; detail with trip/customer/submission, status + admin notes, "Send to Moovs", delete |
| `/messages`, `/messages/[id]` | Filter, search; detail with status change, reply link, delete |
| `/[resource]` | Generic list: search, published filter, published toggle, ↑/↓ reorder (PATCH `/reorder`), delete with confirm |
| `/[resource]/new`, `/[resource]/[id]` | Generic create/edit form; backend `error.details` shown per field |
| `/settings` | Settings singleton (contact, hero, service strip, counties, social links) |
| `/users` | Owners only: add admins, change role, deactivate/reactivate |
| `/api/session` | POST sign in, DELETE sign out |

`[resource]` is one of `services`, `trip-options`, `faqs`, `areas`, `reviews`, `posts`.

## Folder layout

```
admin/
├─ proxy.ts                    session gate (Next 16 proxy)
├─ app/
│  ├─ layout.tsx, globals.css   root html, noindex metadata, all styles
│  ├─ actions.ts                Server Actions (all mutations + revalidatePath)
│  ├─ api/session/route.ts      cookie login / logout
│  ├─ login/page.tsx
│  └─ (panel)/                  pages inside the sidebar shell
│     ├─ layout.tsx, page.tsx (dashboard), error.tsx
│     ├─ [resource]/{page,new/page,[id]/page}.tsx
│     ├─ quotes/, messages/, settings/, users/
├─ components/                  Shell, ResourceList, ResourceForm, FieldInput, StatusForm, MoovsPanel, ...
└─ lib/
   ├─ api.ts                    server-only typed backend client
   ├─ types.ts                  model + envelope types
   ├─ resources.ts              content type config (drives the generic routes)
   └─ format.ts                 date/time/id helpers
```

## Adding a content type

1. Backend: add the Mongoose model, the zod schema and register it under `/admin/<key>` (and the
   public route if needed).
2. Add `<key>` to `ResourceKey` in `lib/types.ts`.
3. Add an entry to `RESOURCES` in `lib/resources.ts`:

```ts
'team-members': {
  key: 'team-members',
  label: 'Team',            // plural, shown in nav and headings
  singular: 'Team member',
  titleField: 'name',       // must also be a column path, it becomes the row link
  subtitleField: 'role',
  reorderable: true,        // shows ↑/↓ and calls PATCH /admin/team-members/reorder
  columns: [
    { path: 'photo.src', label: '', type: 'image' },
    { path: 'name', label: 'Name' },
  ],
  fields: [
    { name: 'name', label: 'Name', type: 'text', required: true },
    { name: 'bio', label: 'Bio', type: 'textarea', rows: 4, wide: true },
    { name: 'photo', label: 'Photo', type: 'image', withFocus: true, wide: true },
    { name: 'order', label: 'Order', type: 'number' },
    { name: 'published', label: 'Published', type: 'boolean', defaultValue: true },
  ],
},
```

The nav, list, create and edit pages pick it up automatically. Field types: `text`, `textarea`,
`html` (raw HTML in a code textarea), `number`, `boolean`, `select` (`options`), `date`, `tags`
(string list), `image` (`{src, alt, focus?}`), `imageUrl` (plain string with preview), `group`
(nested object, `fields`), `repeat` (array of objects, `fields`, `itemLabel`). `slugFrom` auto-fills
a slug while creating.
