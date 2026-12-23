'use client';

import { useActionState, useRef, useEffect, useTransition, useState } from 'react';
import { createUser, updateUser } from '@/app/actions';
import { SubmitButton } from '@/components/buttons';
import { fmtDate, idOf } from '@/lib/format';
import type { ActionState, AdminUser } from '@/lib/types';

export default function UsersManager({ users, meId }: { users: AdminUser[]; meId?: string }) {
  const [state, formAction] = useActionState(createUser, { ok: false } as ActionState);
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  const [rowError, setRowError] = useState<string | null>(null);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  const patch = (id: string, p: { role?: 'owner' | 'editor'; active?: boolean }, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    start(async () => {
      const r = await updateUser(id, p);
      setRowError(r.ok ? null : r.message || 'Update failed.');
    });
  };

  return (
    <div className="grid">
      <section className="card" aria-labelledby="add-h">
        <div className="card__head"><h2 id="add-h">Add an admin</h2></div>
        <form ref={formRef} action={formAction} className="form" noValidate>
          {state.message && (
            <div className={`alert alert--${state.ok ? 'ok' : 'error'}`} role={state.ok ? 'status' : 'alert'}><p>{state.message}</p></div>
          )}
          <div className="field">
            <label htmlFor="u-email">Google account email<span className="req" aria-hidden="true">*</span></label>
            <input id="u-email" name="email" type="email" required className="input" aria-invalid={state.fieldErrors?.email ? true : undefined} />
            {state.fieldErrors?.email && <span className="error-text">{state.fieldErrors.email}</span>}
          </div>
          <div className="field">
            <label htmlFor="u-name">Name</label>
            <input id="u-name" name="name" className="input" />
          </div>
          <div className="field">
            <label htmlFor="u-role">Role</label>
            <select id="u-role" name="role" className="select" defaultValue="editor">
              <option value="editor">Editor: content, quotes and messages</option>
              <option value="owner">Owner: everything, including users</option>
            </select>
          </div>
          <div className="field" style={{ justifyContent: 'flex-end' }}>
            <SubmitButton pendingText="Adding…">Add admin</SubmitButton>
          </div>
        </form>
      </section>

      <section className="card card--flush" aria-labelledby="list-h">
        <div className="card__head"><h2 id="list-h">Admins ({users.length})</h2></div>
        {rowError && <div className="alert alert--error" role="alert" style={{ margin: 16 }}><p>{rowError}</p></div>}
        <div className="table-wrap" aria-busy={pending}>
          <table className="table">
            <thead>
              <tr><th>User</th><th>Role</th><th>Status</th><th>Last sign-in</th><th className="tight"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const id = idOf(u);
                const isMe = id === meId;
                return (
                  <tr key={id} className={u.active ? undefined : 'is-unpublished'}>
                    <td>
                      <strong>{u.name || u.email}</strong>
                      <span className="sub">{u.email}{isMe ? ' (you)' : ''}</span>
                    </td>
                    <td>
                      <label className="sr-only" htmlFor={`role-${id}`}>Role for {u.email}</label>
                      <select id={`role-${id}`} className="select" style={{ width: 'auto' }} value={u.role} disabled={isMe || pending}
                        onChange={(e) => patch(id, { role: e.target.value as 'owner' | 'editor' })}>
                        <option value="editor">Editor</option>
                        <option value="owner">Owner</option>
                      </select>
                    </td>
                    <td><span className={`badge badge--${u.active ? 'yes' : 'no'}`}>{u.active ? 'Active' : 'Deactivated'}</span></td>
                    <td className="small">{fmtDate(u.lastLoginAt, true)}</td>
                    <td className="tight">
                      {!isMe && (u.active ? (
                        <button type="button" className="btn btn--danger btn--sm" disabled={pending}
                          onClick={() => patch(id, { active: false }, `Deactivate ${u.email}? They will be signed out and unable to sign in.`)}>
                          Deactivate
                        </button>
                      ) : (
                        <button type="button" className="btn btn--sm" disabled={pending} onClick={() => patch(id, { active: true })}>
                          Reactivate
                        </button>
                      ))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
