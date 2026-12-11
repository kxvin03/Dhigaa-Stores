'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type AdminRole = 'OWNER' | 'STAFF';

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  mustChangePassword: boolean;
}

interface AdminAuthValue {
  admin: AdminUser | null;
  loading: boolean;
  isOwner: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthValue | null>(null);

/** Admin session for the /admin area. Separate from the customer AuthContext. */
export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/auth/me', { cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      setAdmin(data.admin ?? null);
    } catch {
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { success: false, error: data.error || 'Sign-in failed' };
      setAdmin(data.admin);
      return { success: true };
    } catch {
      return { success: false, error: 'Network error. Please try again.' };
    }
  }, []);

  const logout = useCallback(async () => {
    await fetch('/api/admin/auth/logout', { method: 'POST' }).catch(() => {});
    setAdmin(null);
    window.location.href = '/admin/login';
  }, []);

  return (
    <AdminAuthContext.Provider value={{ admin, loading, isOwner: admin?.role === 'OWNER', login, logout, refresh }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return ctx;
}
