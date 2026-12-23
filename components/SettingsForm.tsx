'use client';

import { useActionState, useState } from 'react';
import { saveSettings } from '@/app/actions';
import { SubmitButton } from '@/components/buttons';
import FieldInput from '@/components/FieldInput';
import type { Field } from '@/lib/resources';
import type { ActionState, Settings } from '@/lib/types';

const FIELDS: Field[] = [
  { name: 'siteName', label: 'Site name', type: 'text', required: true },
  { name: 'brand', label: 'Brand line', type: 'text' },
  { name: 'phone', label: 'Phone (display)', type: 'text', placeholder: '(312) 414-6559' },
  { name: 'phoneE164', label: 'Phone (E.164, for tel: links)', type: 'text', placeholder: '+13124146559' },
  { name: 'whatsapp', label: 'WhatsApp number', type: 'text', help: 'Digits only, with country code.' },
  { name: 'email', label: 'Email', type: 'text' },
  { name: 'address', label: 'Address', type: 'text', wide: true },
  { name: 'serviceArea', label: 'Service area', type: 'text' },
  { name: 'passengerRange', label: 'Passenger range', type: 'text', placeholder: '25 to 56' },
  { name: 'heroTitle', label: 'Home hero title', type: 'text', wide: true },
  { name: 'heroLead', label: 'Home hero lead', type: 'textarea', rows: 2, wide: true },
  { name: 'serviceStrip', label: 'Service strip items', type: 'tags', wide: true, help: 'The scrolling strip under the hero.' },
  { name: 'counties', label: 'Counties served', type: 'tags', wide: true, help: 'Listed under the service areas.' },
  {
    name: 'social',
    label: 'Social links',
    type: 'group',
    wide: true,
    help: 'Full profile URLs. Leave empty to hide an icon.',
    fields: ['instagram', 'facebook', 'tiktok', 'youtube', 'linkedin', 'x'].map((k) => ({
      name: k,
      label: k === 'x' ? 'X (Twitter)' : k[0].toUpperCase() + k.slice(1),
      type: 'text' as const,
      placeholder: 'https://…',
    })),
  },
];

export const EMPTY_SETTINGS: Settings = {
  siteName: '', brand: '', phone: '', phoneE164: '', whatsapp: '', email: '', address: '',
  serviceArea: '', passengerRange: '', heroTitle: '', heroLead: '', serviceStrip: [], counties: [],
  social: { instagram: '', facebook: '', tiktok: '', youtube: '', linkedin: '', x: '' },
};

export default function SettingsForm({ initial }: { initial: Partial<Settings> }) {
  const [values, setValues] = useState<Record<string, unknown>>({
    ...EMPTY_SETTINGS,
    ...initial,
    social: { ...EMPTY_SETTINGS.social, ...(initial.social ?? {}) },
  });
  const [state, formAction] = useActionState(saveSettings, { ok: false } as ActionState);

  return (
    <form action={formAction} className="card form" noValidate>
      <input type="hidden" name="payload" value={JSON.stringify(values)} />
      {state.message && (
        <div className={`alert alert--${state.ok ? 'ok' : 'error'}`} role={state.ok ? 'status' : 'alert'}>
          <p>{state.message}</p>
        </div>
      )}
      {FIELDS.map((f) => (
        <FieldInput
          key={f.name}
          field={f}
          path={f.name}
          value={values[f.name]}
          errors={state.fieldErrors}
          onChange={(v) => setValues((p) => ({ ...p, [f.name]: v }))}
        />
      ))}
      <div className="form-foot">
        <SubmitButton>Save settings</SubmitButton>
      </div>
    </form>
  );
}
