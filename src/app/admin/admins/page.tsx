'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, Pencil, Plus, ShieldCheck, Trash2, UserCog } from 'lucide-react';
import {
  Button,
  Card,
  Chip,
  ErrorNote,
  Modal,
  PageHeader,
  SuccessNote,
  adminFetch,
  inputCls,
  labelCls,
} from '@/components/admin/ui';
import { AdminLoading } from '@/components/admin/AdminStatus';

type Role = 'OWNER' | 'STAFF';

interface Admin {
  id: string;
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

const ROLE_INFO: Record<Role, { label: string; hint: string }> = {
  OWNER: { label: 'Owner', hint: 'Everything, including admins, store settings and the theme' },
  STAFF: { label: 'Staff', hint: 'Products, parameters, homepage rows, CMS, orders, bookings, customers, marketing' },
};

/** Temporary password: letters and digits, always with at least one of each. */
function generatePassword() {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (b) => chars[b % chars.length]).join('') + '7k';
}

export default function AdminsPage() {
  const [admins, setAdmins] = useState<Admin[] | null>(null);
  const [currentId, setCurrentId] = useState('');
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState<Admin | 'new' | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await adminFetch<{ admins: Admin[]; currentAdminId: string }>('/api/admin/admins');
      setAdmins(data.admins);
      setCurrentId(data.currentAdminId);
    } catch (e: any) {
      setLoadError(e.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const header = (
    <PageHeader
      icon={UserCog}
      title="Admins & Access"
      description="People who can sign in to this console at /admin/login. Admin accounts are separate from customer accounts: a customer login never opens the console."
      action={
        <Button variant="primary" onClick={() => setEditing('new')}>
          <Plus className="w-3.5 h-3.5" /> Add admin
        </Button>
      }
    />
  );

  if (!admins) {
    return (
      <div className="space-y-6">
        {header}
        <AdminLoading error={loadError} />
      </div>
    );
  }

  const patch = async (admin: Admin, body: Record<string, unknown>, done: string) => {
    setError('');
    setMessage('');
    try {
      await adminFetch(`/api/admin/admins/${admin.id}`, { method: 'PATCH', json: body });
      setMessage(done);
      load();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const remove = async (admin: Admin) => {
    if (!window.confirm(`Delete the admin account ${admin.email}? They will be signed out immediately.`)) return;
    setError('');
    try {
      await adminFetch(`/api/admin/admins/${admin.id}`, { method: 'DELETE' });
      setMessage(`Deleted ${admin.email}.`);
      load();
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <div className="space-y-6">
      {header}
      <SuccessNote>{message}</SuccessNote>
      <ErrorNote>{error}</ErrorNote>

      <Card className="p-0 overflow-x-auto">
        <table className="w-full min-w-[720px] text-xs">
          <thead className="bg-[#140D0B] text-[10px] uppercase tracking-wider text-[#E8D5C8]/60">
            <tr>
              <th className="text-left p-3">Admin</th>
              <th className="text-left p-3">Role</th>
              <th className="text-left p-3">Status</th>
              <th className="text-left p-3">Last sign-in</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[#B8924A]/15">
            {admins.map((a) => {
              const self = a.id === currentId;
              return (
                <tr key={a.id} className={a.isActive ? '' : 'opacity-50'}>
                  <td className="p-3">
                    <div className="font-semibold text-white">
                      {a.name} {self && <span className="text-[#B8924A] font-normal">(you)</span>}
                    </div>
                    <div className="text-[#E8D5C8]/60">{a.email}</div>
                  </td>
                  <td className="p-3">
                    <Chip tone={a.role === 'OWNER' ? 'gold' : 'gray'}>
                      {a.role === 'OWNER' && <ShieldCheck className="w-3 h-3" />}
                      {ROLE_INFO[a.role].label}
                    </Chip>
                  </td>
                  <td className="p-3 space-x-1">
                    {a.isActive ? <Chip tone="green">Active</Chip> : <Chip tone="red">Deactivated</Chip>}
                    {a.mustChangePassword && <Chip tone="gray">Temporary password</Chip>}
                  </td>
                  <td className="p-3 text-[#E8D5C8]/70">{a.lastLoginAt ? new Date(a.lastLoginAt).toLocaleString('en-IN') : 'Never'}</td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1.5">
                      <Button onClick={() => setEditing(a)} aria-label={`Edit ${a.email}`}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      {!self && (
                        <>
                          <Button onClick={() => patch(a, { isActive: !a.isActive }, `${a.email} ${a.isActive ? 'deactivated' : 'activated'}.`)}>
                            {a.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                          <Button variant="danger" onClick={() => remove(a)} aria-label={`Delete ${a.email}`}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(Object.keys(ROLE_INFO) as Role[]).map((r) => (
          <Card key={r} className="text-xs">
            <p className="font-semibold text-white">{ROLE_INFO[r].label}</p>
            <p className="text-[#E8D5C8]/65 mt-1">{ROLE_INFO[r].hint}</p>
          </Card>
        ))}
      </div>

      {editing && (
        <AdminEditor
          admin={editing === 'new' ? null : editing}
          isSelf={editing !== 'new' && editing.id === currentId}
          onClose={() => setEditing(null)}
          onSaved={(text) => {
            setEditing(null);
            setMessage(text);
            load();
          }}
        />
      )}
    </div>
  );
}

function AdminEditor({
  admin,
  isSelf,
  onClose,
  onSaved,
}: {
  admin: Admin | null;
  isSelf: boolean;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [name, setName] = useState(admin?.name ?? '');
  const [email, setEmail] = useState(admin?.email ?? '');
  const [role, setRole] = useState<Role>(admin?.role ?? 'STAFF');
  const [password, setPassword] = useState(admin ? '' : generatePassword());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      if (admin) {
        const body: Record<string, unknown> = { name };
        if (!isSelf) body.role = role;
        if (password) body.password = password;
        await adminFetch(`/api/admin/admins/${admin.id}`, { method: 'PATCH', json: body });
        onSaved(password ? `Saved. Give ${admin.email} the new temporary password: ${password}` : `Saved ${admin.email}.`);
      } else {
        await adminFetch('/api/admin/admins', { method: 'POST', json: { name, email, role, password } });
        onSaved(`Created ${email}. Give them the temporary password: ${password} — they must change it at first sign-in.`);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={admin ? `Edit ${admin.email}` : 'Add admin'}
      onClose={onClose}
      footer={
        <div className="space-y-3">
          <ErrorNote>{error}</ErrorNote>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" loading={saving} onClick={save} disabled={!name.trim() || (!admin && !email.trim())}>
              {admin ? 'Save' : 'Create admin'}
            </Button>
          </div>
        </div>
      }
    >
      <div>
        <label className={labelCls} htmlFor="admin-name">
          Name *
        </label>
        <input id="admin-name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} className={inputCls} />
      </div>
      {!admin && (
        <div>
          <label className={labelCls} htmlFor="admin-email">
            Email *
          </label>
          <input id="admin-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
        </div>
      )}
      <div>
        <span className={labelCls}>Role</span>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(ROLE_INFO) as Role[]).map((r) => (
            <button
              key={r}
              type="button"
              disabled={isSelf}
              aria-pressed={role === r}
              onClick={() => setRole(r)}
              className={`p-3 rounded-xl border text-left transition-colors disabled:opacity-50 ${
                role === r ? 'border-[#B8924A] bg-[#B8924A]/10' : 'border-[#B8924A]/25 bg-[#140D0B]'
              }`}
            >
              <span className="block font-semibold text-white">{ROLE_INFO[r].label}</span>
              <span className="block text-[10px] text-[#E8D5C8]/60">{ROLE_INFO[r].hint}</span>
            </button>
          ))}
        </div>
        {isSelf && <p className="mt-1 text-[#E8D5C8]/50">You can&apos;t change your own role.</p>}
      </div>
      <div>
        <label className={labelCls} htmlFor="admin-password">
          {admin ? 'Reset password (optional)' : 'Temporary password *'}
        </label>
        <div className="flex gap-2">
          <input
            id="admin-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={admin ? 'Leave empty to keep the current password' : ''}
            className={`${inputCls} font-mono`}
          />
          <Button onClick={() => setPassword(generatePassword())}>
            <KeyRound className="w-3.5 h-3.5" /> Generate
          </Button>
        </div>
        <p className="mt-1 text-[#E8D5C8]/50">
          At least 8 characters with a letter and a number. They must change it at their next sign-in.
        </p>
      </div>
    </Modal>
  );
}
