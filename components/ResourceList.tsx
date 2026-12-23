'use client';

import Link from 'next/link';
import { useEffect, useState, useTransition } from 'react';
import { deleteItem, reorderItems, setPublished } from '@/app/actions';
import { ConfirmButton } from '@/components/buttons';
import { fmtDate, idOf, stripHtml, truncate } from '@/lib/format';
import { RESOURCES, getPath, imagePreviewUrl, type Column } from '@/lib/resources';
import type { ResourceKey } from '@/lib/types';

type Row = Record<string, unknown> & { _id?: string; id?: string };

function Cell({ col, item }: { col: Column; item: Row }) {
  const v = getPath(item, col.path);
  switch (col.type) {
    case 'image': {
      const url = imagePreviewUrl(v, 120);
      // eslint-disable-next-line @next/next/no-img-element
      return url ? <img className="mini" src={url} alt="" loading="lazy" width={56} height={40} /> : <span className="mini" />;
    }
    case 'boolean':
      return <span className={`badge badge--${v ? 'yes' : 'no'}`}>{v ? 'Yes' : 'No'}</span>;
    case 'date':
      return <span className="small">{fmtDate(v)}</span>;
    case 'html':
      return <span className="small">{truncate(stripHtml(v), 70)}</span>;
    default:
      return <>{v === undefined || v === null || v === '' ? '—' : truncate(String(v), 60)}</>;
  }
}

export default function ResourceList({
  resource,
  items: initial,
  canReorder,
}: {
  resource: ResourceKey;
  items: Row[];
  canReorder: boolean;
}) {
  const cfg = RESOURCES[resource];
  const [items, setItems] = useState(initial);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => setItems(initial), [initial]);

  const move = (index: number, dir: -1 | 1) => {
    const to = index + dir;
    if (to < 0 || to >= items.length) return;
    const next = items.slice();
    [next[index], next[to]] = [next[to], next[index]];
    const before = items;
    setItems(next);
    start(async () => {
      const r = await reorderItems(resource, next.map(idOf));
      if (!r.ok) {
        setItems(before);
        setNotice({ ok: false, text: r.message || 'Could not save the order.' });
      } else setNotice(null);
    });
  };

  const togglePublished = (row: Row) => {
    const id = idOf(row);
    const value = !row.published;
    setItems((list) => list.map((x) => (idOf(x) === id ? { ...x, published: value } : x)));
    start(async () => {
      const r = await setPublished(resource, id, value);
      if (!r.ok) {
        setItems((list) => list.map((x) => (idOf(x) === id ? { ...x, published: !value } : x)));
        setNotice({ ok: false, text: r.message || 'Could not update.' });
      }
    });
  };

  return (
    <>
      {notice && (
        <div className={`alert alert--${notice.ok ? 'ok' : 'error'}`} role="alert" style={{ margin: 16 }}>
          <p>{notice.text}</p>
        </div>
      )}
      <div className="table-wrap" aria-busy={pending}>
        <table className="table">
          <thead>
            <tr>
              {canReorder && <th className="tight"><span className="sr-only">Order</span></th>}
              {cfg.columns.map((c) => (
                <th key={c.path} className={c.type === 'number' ? 'num' : undefined}>
                  {c.label || <span className="sr-only">Image</span>}
                </th>
              ))}
              <th className="tight">Published</th>
              <th className="tight"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {items.map((row, i) => {
              const id = idOf(row);
              const title = stripHtml(row[cfg.titleField]) || '(untitled)';
              return (
                <tr key={id} className={row.published === false ? 'is-unpublished' : undefined}>
                  {canReorder && (
                    <td className="tight">
                      <span className="order-btns">
                        <button type="button" className="btn btn--ghost btn--icon" onClick={() => move(i, -1)} disabled={i === 0 || pending} aria-label={`Move ${title} up`}>↑</button>
                        <button type="button" className="btn btn--ghost btn--icon" onClick={() => move(i, 1)} disabled={i === items.length - 1 || pending} aria-label={`Move ${title} down`}>↓</button>
                      </span>
                    </td>
                  )}
                  {cfg.columns.map((c) => (
                    <td key={c.path} className={c.type === 'number' ? 'num' : c.type === 'image' ? 'tight' : undefined}>
                      {c.path === cfg.titleField ? (
                        <Link className="row-title" href={`/${resource}/${id}`}>
                          {truncate(title, 70)}
                          {cfg.subtitleField && (
                            <span className="sub">{String(getPath(row, cfg.subtitleField) ?? '')}</span>
                          )}
                        </Link>
                      ) : (
                        <Cell col={c} item={row} />
                      )}
                    </td>
                  ))}
                  <td className="tight">
                    <label className="switch switch--sm">
                      <input type="checkbox" checked={row.published !== false} onChange={() => togglePublished(row)} />
                      <span className="switch__track" aria-hidden="true" />
                      <span className="sr-only">Published: {title}</span>
                    </label>
                  </td>
                  <td className="tight">
                    <span className="actions">
                      <Link className="btn btn--sm" href={`/${resource}/${id}`}>Edit</Link>
                      <ConfirmButton
                        confirmText={`Delete “${truncate(title, 60)}”? This cannot be undone.`}
                        action={() => deleteItem(resource, id)}
                        onDone={(r) => {
                          if (r && r.ok) setItems((list) => list.filter((x) => idOf(x) !== id));
                        }}
                      >
                        Delete
                      </ConfirmButton>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
