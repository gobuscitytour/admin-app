'use client';

import { useState } from 'react';
import { blankRow, imagePreviewUrl, type Field } from '@/lib/resources';

type Errors = Record<string, string> | undefined;

interface Props {
  field: Field;
  /** Dot path used for ids and error lookup, e.g. "tagline.highlight" or "places.0.name". */
  path: string;
  value: unknown;
  onChange: (v: unknown) => void;
  errors: Errors;
  compact?: boolean;
}

const idFor = (path: string) => `f-${path.replace(/\./g, '-')}`;

function Wrap({
  field,
  path,
  errors,
  children,
  compact,
  noLabelFor,
}: {
  field: Field;
  path: string;
  errors: Errors;
  children: React.ReactNode;
  compact?: boolean;
  noLabelFor?: boolean;
}) {
  const err = errors?.[path];
  const id = idFor(path);
  return (
    <div className={`field${field.wide && !compact ? ' wide' : ''}`}>
      {noLabelFor ? (
        <span className="label" id={`${id}-label`}>
          {field.label}
          {field.required && <span className="req" aria-hidden="true">*</span>}
        </span>
      ) : (
        <label htmlFor={id}>
          {field.label}
          {field.required && <span className="req" aria-hidden="true">*</span>}
        </label>
      )}
      {children}
      {field.help && !compact && <span className="help" id={`${id}-help`}>{field.help}</span>}
      {err && <span className="error-text" id={`${id}-err`} role="alert">{err}</span>}
    </div>
  );
}

function describedBy(field: Field, path: string, errors: Errors) {
  const id = idFor(path);
  return [field.help ? `${id}-help` : '', errors?.[path] ? `${id}-err` : ''].filter(Boolean).join(' ') || undefined;
}

function TagsInput({ id, value, onChange, labelledBy }: { id: string; value: string[]; onChange: (v: string[]) => void; labelledBy?: string }) {
  const [draft, setDraft] = useState('');
  const add = (raw: string) => {
    const parts = raw.split(',').map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    onChange([...value, ...parts.filter((p) => !value.includes(p))]);
    setDraft('');
  };
  return (
    <div className="tags">
      {value.map((t, i) => (
        <span className="tag" key={`${t}-${i}`}>
          {t}
          <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>×</button>
        </span>
      ))}
      <input
        id={id}
        aria-labelledby={labelledBy}
        value={draft}
        placeholder={value.length ? '' : 'Type and press Enter'}
        onChange={(e) => {
          const v = e.target.value;
          if (v.includes(',')) add(v);
          else setDraft(v);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            add(draft);
          } else if (e.key === 'Backspace' && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={() => add(draft)}
      />
    </div>
  );
}

export default function FieldInput({ field, path, value, onChange, errors, compact }: Props) {
  const id = idFor(path);
  const invalid = errors?.[path] ? true : undefined;
  const common = {
    id,
    name: path,
    required: field.required,
    'aria-invalid': invalid,
    'aria-describedby': describedBy(field, path, errors),
  };

  switch (field.type) {
    case 'boolean':
      return (
        <div className={`field${field.wide ? ' wide' : ''}`}>
          <label className="switch">
            <input type="checkbox" id={id} checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} aria-describedby={describedBy(field, path, errors)} />
            <span className="switch__track" aria-hidden="true" />
            {field.label}
          </label>
          {field.help && <span className="help" id={`${id}-help`}>{field.help}</span>}
          {errors?.[path] && <span className="error-text" id={`${id}-err`}>{errors[path]}</span>}
        </div>
      );

    case 'textarea':
    case 'html':
      return (
        <Wrap field={field} path={path} errors={errors} compact={compact}>
          <textarea
            {...common}
            className={`textarea${field.type === 'html' ? ' textarea--code' : ''}`}
            rows={field.rows ?? 4}
            spellCheck={field.type !== 'html'}
            value={String(value ?? '')}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
          />
        </Wrap>
      );

    case 'select':
      return (
        <Wrap field={field} path={path} errors={errors} compact={compact}>
          <select {...common} className="select" value={String(value ?? '')} onChange={(e) => onChange(e.target.value)}>
            {!field.required && <option value="">—</option>}
            {field.required && !value && <option value="" disabled>Choose…</option>}
            {field.options?.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </Wrap>
      );

    case 'tags':
      return (
        <Wrap field={field} path={path} errors={errors} compact={compact} noLabelFor>
          <TagsInput id={id} labelledBy={`${id}-label`} value={Array.isArray(value) ? (value as string[]) : []} onChange={onChange} />
        </Wrap>
      );

    case 'imageUrl':
    case 'image': {
      const obj = (field.type === 'image' ? (value as Record<string, string>) : { src: String(value ?? '') }) ?? {};
      const url = imagePreviewUrl(obj.src, 320);
      const set = (k: string, v: string) =>
        field.type === 'image' ? onChange({ ...obj, [k]: v }) : onChange(v);
      return (
        <fieldset className={`group${field.wide ? ' wide' : ''}`} style={{ display: 'block' }}>
          <legend>{field.label}</legend>
          <div className="image-field">
            <div className="thumb" aria-hidden="true">
              {url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={url} alt="" style={{ objectPosition: obj.focus || '50% 50%' }} />
              ) : (
                'No image'
              )}
            </div>
            <div className="image-field__inputs">
              <div className="field">
                <label htmlFor={`${id}-src`}>Image URL or path</label>
                <input id={`${id}-src`} className="input" value={obj.src ?? ''} onChange={(e) => set('src', e.target.value)} placeholder="https://… or assets/img/…" aria-invalid={errors?.[`${path}.src`] || errors?.[path] ? true : undefined} />
                {(errors?.[`${path}.src`] || errors?.[path]) && <span className="error-text">{errors?.[`${path}.src`] || errors?.[path]}</span>}
              </div>
              {field.type === 'image' && (
                <div className="field">
                  <label htmlFor={`${id}-alt`}>Alt text</label>
                  <input id={`${id}-alt`} className="input" value={obj.alt ?? ''} onChange={(e) => set('alt', e.target.value)} placeholder="Describe the photo for screen readers" />
                  {errors?.[`${path}.alt`] && <span className="error-text">{errors[`${path}.alt`]}</span>}
                </div>
              )}
              {field.type === 'image' && field.withFocus && (
                <div className="field">
                  <label htmlFor={`${id}-focus`}>Focus point</label>
                  <input id={`${id}-focus`} className="input" value={obj.focus ?? ''} onChange={(e) => set('focus', e.target.value)} placeholder="50% 50%" />
                  <span className="help">CSS object-position: horizontal then vertical, e.g. “62% 50%”.</span>
                </div>
              )}
              {field.help && <span className="help">{field.help}</span>}
            </div>
          </div>
        </fieldset>
      );
    }

    case 'group': {
      const obj = (value as Record<string, unknown>) ?? {};
      return (
        <fieldset className={`group${field.wide ? ' wide' : ''}`}>
          <legend>{field.label}</legend>
          {field.help && <span className="help">{field.help}</span>}
          {field.fields?.map((sub) => (
            <FieldInput
              key={sub.name}
              field={sub}
              path={`${path}.${sub.name}`}
              value={obj[sub.name]}
              onChange={(v) => onChange({ ...obj, [sub.name]: v })}
              errors={errors}
              compact
            />
          ))}
        </fieldset>
      );
    }

    case 'repeat': {
      const rows = Array.isArray(value) ? (value as Record<string, unknown>[]) : [];
      const setRow = (i: number, row: Record<string, unknown>) => onChange(rows.map((r, j) => (j === i ? row : r)));
      const moveRow = (i: number, d: number) => {
        const t = i + d;
        if (t < 0 || t >= rows.length) return;
        const next = rows.slice();
        [next[i], next[t]] = [next[t], next[i]];
        onChange(next);
      };
      return (
        <fieldset className={`group${field.wide ? ' wide' : ''}`} style={{ display: 'block' }}>
          <legend>{field.label} ({rows.length})</legend>
          {field.help && <p className="help">{field.help}</p>}
          <div className="repeat">
            {rows.map((row, i) => (
              <div className="repeat__row" key={i} style={{ gridTemplateColumns: `repeat(${field.fields?.length ?? 1}, 1fr) auto` }}>
                {field.fields?.map((sub) => (
                  <FieldInput
                    key={sub.name}
                    field={{ ...sub, label: `${sub.label}` }}
                    path={`${path}.${i}.${sub.name}`}
                    value={row[sub.name]}
                    onChange={(v) => setRow(i, { ...row, [sub.name]: v })}
                    errors={errors}
                    compact
                  />
                ))}
                <span className="order-btns">
                  <button type="button" className="btn btn--ghost btn--icon" onClick={() => moveRow(i, -1)} disabled={i === 0} aria-label={`Move ${field.itemLabel || 'row'} ${i + 1} up`}>↑</button>
                  <button type="button" className="btn btn--ghost btn--icon" onClick={() => moveRow(i, 1)} disabled={i === rows.length - 1} aria-label={`Move ${field.itemLabel || 'row'} ${i + 1} down`}>↓</button>
                  <button type="button" className="btn btn--ghost btn--icon" onClick={() => onChange(rows.filter((_, j) => j !== i))} aria-label={`Remove ${field.itemLabel || 'row'} ${i + 1}`}>×</button>
                </span>
              </div>
            ))}
          </div>
          <button type="button" className="btn btn--sm" style={{ marginTop: 10 }} onClick={() => onChange([...rows, blankRow(field)])}>
            + Add {(field.itemLabel || 'row').toLowerCase()}
          </button>
          {errors?.[path] && <p className="error-text">{errors[path]}</p>}
        </fieldset>
      );
    }

    case 'number':
      return (
        <Wrap field={field} path={path} errors={errors} compact={compact}>
          <input {...common} className="input" type="number" inputMode="numeric" min={field.min} max={field.max} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} />
        </Wrap>
      );

    case 'date':
      return (
        <Wrap field={field} path={path} errors={errors} compact={compact}>
          <input {...common} className="input" type="date" value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} />
        </Wrap>
      );

    default:
      return (
        <Wrap field={field} path={path} errors={errors} compact={compact}>
          <input {...common} className="input" type="text" value={String(value ?? '')} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)} />
        </Wrap>
      );
  }
}
