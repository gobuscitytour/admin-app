// Small display helpers shared by server and client components.

export function fmtDate(v: unknown, withTime = false): string {
  if (typeof v !== 'string' || !v) return '—';
  // Plain calendar dates (YYYY-MM-DD) are shown as-is to avoid timezone shifts.
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
    const [y, m, d] = v.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
    });
  }
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return d.toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
    timeZone: 'America/Chicago',
  });
}

/** "14:30" -> "2:30 PM" */
export function fmtTime(v: unknown): string {
  if (typeof v !== 'string' || !/^\d{1,2}:\d{2}/.test(v)) return typeof v === 'string' && v ? v : '—';
  const [h, m] = v.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ampm}`;
}

export function stripHtml(v: unknown): string {
  return typeof v === 'string' ? v.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim() : '';
}

export function truncate(s: string, n = 90): string {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

export function str(v: unknown): string {
  if (v === undefined || v === null || v === '') return '—';
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

/** Documents carry both _id and id (backend); prefer id. */
export function idOf(item: { _id?: unknown; id?: unknown } | null | undefined): string {
  return String(item?.id ?? item?._id ?? '');
}
