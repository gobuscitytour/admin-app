'use server';

import { cookies } from 'next/headers';
import { redirect, unstable_rethrow } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import {
  ApiError,
  SESSION_COOKIE,
  content,
  fieldErrorsFrom,
  friendlyMessage,
  messages,
  quotes,
  settings,
  users,
} from '@/lib/api';
import { getResource, toPayload } from '@/lib/resources';
import { idOf } from '@/lib/format';
import type { ActionState, ResourceKey } from '@/lib/types';
import { MESSAGE_STATUSES, QUOTE_STATUSES } from '@/lib/types';

function toState(e: unknown): ActionState {
  unstable_rethrow(e); // let redirect()/notFound() through
  if (e instanceof ApiError) {
    return { ok: false, message: friendlyMessage(e), fieldErrors: fieldErrorsFrom(e.details) };
  }
  console.error(e);
  return { ok: false, message: 'Something went wrong.' };
}

function resourceOrThrow(key: string) {
  const cfg = getResource(key);
  if (!cfg) throw new Error(`Unknown resource ${key}`);
  return cfg;
}

function parseJson(formData: FormData, name = 'payload'): Record<string, unknown> {
  const raw = formData.get(name);
  if (typeof raw !== 'string') return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

// ---------- session ----------

export async function signOut() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect('/login');
}

// ---------- generic content ----------

export async function saveItem(
  resource: ResourceKey,
  id: string | null,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const cfg = resourceOrThrow(resource);
  const payload = toPayload(cfg, parseJson(formData));
  let newId: string | undefined;
  try {
    if (id) {
      await content.update(resource, id, payload);
    } else {
      const res = await content.create(resource, payload);
      newId = idOf(res.data);
    }
  } catch (e) {
    return toState(e);
  }
  revalidatePath(`/${resource}`, 'layout');
  revalidatePath('/');
  if (!id) redirect(newId ? `/${resource}/${newId}?created=1` : `/${resource}`);
  return { ok: true, message: `${cfg.singular} saved.` };
}

export async function deleteItem(resource: ResourceKey, id: string, redirectTo?: string): Promise<ActionState> {
  resourceOrThrow(resource);
  try {
    await content.remove(resource, id);
  } catch (e) {
    return toState(e);
  }
  revalidatePath(`/${resource}`, 'layout');
  revalidatePath('/');
  if (redirectTo) redirect(redirectTo);
  return { ok: true, message: 'Deleted.' };
}

export async function setPublished(resource: ResourceKey, id: string, value: boolean): Promise<ActionState> {
  resourceOrThrow(resource);
  try {
    await content.update(resource, id, { published: value });
  } catch (e) {
    return toState(e);
  }
  revalidatePath(`/${resource}`, 'layout');
  return { ok: true };
}

export async function reorderItems(resource: ResourceKey, ids: string[]): Promise<ActionState> {
  resourceOrThrow(resource);
  try {
    await content.reorder(resource, ids);
  } catch (e) {
    return toState(e);
  }
  revalidatePath(`/${resource}`, 'layout');
  return { ok: true, message: 'Order saved.' };
}

// ---------- quotes ----------

export async function updateQuote(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const status = String(formData.get('status') ?? '');
  const adminNotes = String(formData.get('adminNotes') ?? '');
  if (!(QUOTE_STATUSES as readonly string[]).includes(status)) {
    return { ok: false, fieldErrors: { status: 'Pick a valid status.' } };
  }
  try {
    await quotes.update(id, { status, adminNotes });
  } catch (e) {
    return toState(e);
  }
  revalidatePath('/quotes', 'layout');
  revalidatePath('/');
  return { ok: true, message: 'Quote updated.' };
}

export async function deleteQuote(id: string): Promise<ActionState> {
  try {
    await quotes.remove(id);
  } catch (e) {
    return toState(e);
  }
  revalidatePath('/quotes', 'layout');
  revalidatePath('/');
  redirect('/quotes');
}

export async function pushQuoteToMoovs(id: string, _prev: ActionState): Promise<ActionState> {
  try {
    const res = await quotes.pushToMoovs(id);
    revalidatePath(`/quotes/${id}`);
    return { ok: true, message: 'Sent to Moovs.', data: { quote: res.data, meta: res.meta } };
  } catch (e) {
    const s = toState(e);
    if (e instanceof ApiError) s.data = { code: e.code, details: e.details };
    revalidatePath(`/quotes/${id}`);
    return s;
  }
}

// ---------- messages ----------

export async function updateMessage(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const status = String(formData.get('status') ?? '');
  if (!(MESSAGE_STATUSES as readonly string[]).includes(status)) {
    return { ok: false, fieldErrors: { status: 'Pick a valid status.' } };
  }
  try {
    await messages.update(id, { status });
  } catch (e) {
    return toState(e);
  }
  revalidatePath('/messages', 'layout');
  revalidatePath('/');
  return { ok: true, message: 'Message updated.' };
}

export async function deleteMessage(id: string): Promise<ActionState> {
  try {
    await messages.remove(id);
  } catch (e) {
    return toState(e);
  }
  revalidatePath('/messages', 'layout');
  revalidatePath('/');
  redirect('/messages');
}

// ---------- settings ----------

export async function saveSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const p = parseJson(formData);
  const list = (v: unknown) =>
    Array.isArray(v) ? v.map((s) => String(s).trim()).filter(Boolean) : [];
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const social = (p.social ?? {}) as Record<string, unknown>;
  const body = {
    siteName: str(p.siteName),
    brand: str(p.brand),
    phone: str(p.phone),
    phoneE164: str(p.phoneE164),
    whatsapp: str(p.whatsapp),
    email: str(p.email),
    address: str(p.address),
    serviceArea: str(p.serviceArea),
    passengerRange: str(p.passengerRange),
    heroTitle: str(p.heroTitle),
    heroLead: str(p.heroLead),
    serviceStrip: list(p.serviceStrip),
    counties: list(p.counties),
    social: {
      instagram: str(social.instagram),
      facebook: str(social.facebook),
      tiktok: str(social.tiktok),
      youtube: str(social.youtube),
      linkedin: str(social.linkedin),
      x: str(social.x),
    },
  };
  try {
    await settings.put(body);
  } catch (e) {
    return toState(e);
  }
  revalidatePath('/settings');
  return { ok: true, message: 'Settings saved. The website updates within a few seconds.' };
}

// ---------- admin users ----------

export async function createUser(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const name = String(formData.get('name') ?? '').trim();
  const role = String(formData.get('role') ?? 'editor');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, fieldErrors: { email: 'Enter a valid email address.' } };
  }
  if (role !== 'owner' && role !== 'editor') return { ok: false, fieldErrors: { role: 'Pick a role.' } };
  try {
    await users.create({ email, name: name || undefined, role });
  } catch (e) {
    return toState(e);
  }
  revalidatePath('/users');
  return { ok: true, message: `${email} can now sign in.` };
}

export async function updateUser(
  id: string,
  patch: { role?: 'owner' | 'editor'; active?: boolean },
): Promise<ActionState> {
  try {
    await users.update(id, patch);
  } catch (e) {
    return toState(e);
  }
  revalidatePath('/users');
  return { ok: true };
}
