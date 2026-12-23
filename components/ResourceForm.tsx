'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { deleteItem, saveItem } from '@/app/actions';
import { ConfirmButton, SubmitButton } from '@/components/buttons';
import FieldInput from '@/components/FieldInput';
import { RESOURCES, slugify } from '@/lib/resources';
import type { ActionState, ResourceKey } from '@/lib/types';

const initialState: ActionState = { ok: false };

export default function ResourceForm({
  resource,
  id,
  initial,
}: {
  resource: ResourceKey;
  id: string | null;
  initial: Record<string, unknown>;
}) {
  const cfg = RESOURCES[resource];
  const [values, setValues] = useState(initial);
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const [state, formAction] = useActionState(saveItem.bind(null, resource, id), initialState);
  const errors = state.fieldErrors;
  const slugField = cfg.fields.find((f) => f.slugFrom);

  const set = (name: string, v: unknown) =>
    setValues((prev) => {
      const next = { ...prev, [name]: v };
      if (slugField && !slugTouched && name === slugField.slugFrom && typeof v === 'string') {
        next[slugField.name] = slugify(v);
      }
      return next;
    });

  return (
    <form action={formAction} className="card form" noValidate>
      <input type="hidden" name="payload" value={JSON.stringify(values)} />

      {state.message && (
        <div className={`alert alert--${state.ok ? 'ok' : 'error'}`} role={state.ok ? 'status' : 'alert'}>
          <div>
            <strong>{state.message}</strong>
            {errors && (
              <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                {Object.entries(errors).map(([k, v]) => (
                  <li key={k}>
                    <span className="mono">{k}</span>: {v}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {cfg.fields.map((f) => (
        <FieldInput
          key={f.name}
          field={f}
          path={f.name}
          value={values[f.name]}
          errors={errors}
          onChange={(v) => {
            if (f.name === slugField?.name) setSlugTouched(true);
            set(f.name, v);
          }}
        />
      ))}

      <div className="form-foot">
        <div className="actions">
          <SubmitButton>{id ? 'Save changes' : `Create ${cfg.singular.toLowerCase()}`}</SubmitButton>
          <Link href={`/${resource}`} className="btn btn--ghost">Cancel</Link>
        </div>
        {id && (
          <ConfirmButton
            confirmText={`Delete this ${cfg.singular.toLowerCase()}? This cannot be undone.`}
            action={() => deleteItem(resource, id, `/${resource}`)}
          >
            Delete {cfg.singular.toLowerCase()}
          </ConfirmButton>
        )}
      </div>
    </form>
  );
}
