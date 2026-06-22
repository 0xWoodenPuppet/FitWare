'use client';

import { useSession } from 'next-auth/react';

export default function SettingsPage() {
  const { data: session } = useSession();

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage your gym profile and account</p>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 'var(--space-lg)', maxWidth: 640 }}>
        {/* Account Info */}
        <div className="card">
          <h2 style={{ fontSize: 'var(--font-size-md)', fontWeight: 600, marginBottom: 'var(--space-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
            <span>👤</span> Account
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
            <div className="input-group">
              <label className="input-label">Name</label>
              <input
                className="input"
                value={session?.user?.name || ''}
                disabled
              />
            </div>
            <div className="input-group">
              <label className="input-label">Email</label>
              <input
                className="input"
                value={session?.user?.email || ''}
                disabled
              />
            </div>
            <div className="input-group">
              <label className="input-label">Role</label>
              <input
                className="input"
                value={((session?.user as Record<string, unknown>)?.role as string || 'owner').toUpperCase()}
                disabled
              />
            </div>
          </div>
        </div>

        {/* App Info */}
        <div className="card">
          <h2 style={{ fontSize: 'var(--font-size-md)', fontWeight: 600, marginBottom: 'var(--space-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
            <span>ℹ️</span> About FitWARE
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-secondary">Version</span>
              <span>0.1.0 (MVP)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="text-secondary">Environment</span>
              <span className="badge badge-info">Development</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
