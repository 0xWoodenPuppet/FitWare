'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import styles from './page.module.css';

interface MemberSub {
  _id: string;
  name: string;
  phone: string;
  email: string;
  status: string;
  joinDate: string;
  gender: string;
  subscription?: {
    planId?: { name: string; price: number };
    endDate: string;
    status: string;
  };
}

interface PlanOption {
  _id: string;
  name: string;
  price: number;
  durationDays: number;
}

export default function MembersPage() {
  const [members, setMembers] = useState<MemberSub[]>([]);
  const [plans, setPlans] = useState<PlanOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    gender: 'male',
    planId: '',
    dateOfBirth: '',
    joinDate: new Date().toISOString().split('T')[0],
    address: '',
    emergencyContact: '',
    notes: '',
  });

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchMembers = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter !== 'all') params.set('status', statusFilter);

      const res = await fetch(`/api/members?${params}`);
      if (res.ok) {
        const data = await res.json();
        setMembers(data.members);
      }
    } catch (error) {
      console.error('Failed to fetch members:', error);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  const fetchPlans = useCallback(async () => {
    try {
      const res = await fetch('/api/plans');
      if (res.ok) {
        const data = await res.json();
        setPlans(data.filter((p: PlanOption & { isActive: boolean }) => p.isActive));
      }
    } catch (error) {
      console.error('Failed to fetch plans:', error);
    }
  }, []);

  useEffect(() => {
    fetchMembers();
    fetchPlans();
  }, [fetchMembers, fetchPlans]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMembers();
    }, 300);
    return () => clearTimeout(timer);
  }, [search, statusFilter, fetchMembers]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationErrors({});
    
    // Validations
    const errors: Record<string, string> = {};
    if (!form.name.trim()) errors.name = 'Full name is required';
    if (!form.phone.trim()) {
      errors.phone = 'Phone number is required';
    } else if (!/^\+?[0-9\s\-()]{7,15}$/.test(form.phone.trim())) {
      errors.phone = 'Please enter a valid phone number';
    }
    if (!form.gender) errors.gender = 'Gender is required';
    if (!form.dateOfBirth) errors.dateOfBirth = 'Date of birth is required';
    if (!form.planId) errors.planId = 'Membership plan is required';
    if (!form.joinDate) errors.joinDate = 'Joining date is required';

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim() || undefined,
          address: form.address.trim() || undefined,
          emergencyContact: form.emergencyContact.trim() || undefined,
          notes: form.notes.trim() || undefined,
        }),
      });
      
      const data = await res.json();
      
      if (res.ok) {
        setShowModal(false);
        setForm({
          name: '',
          phone: '',
          email: '',
          gender: 'male',
          planId: '',
          dateOfBirth: '',
          joinDate: new Date().toISOString().split('T')[0],
          address: '',
          emergencyContact: '',
          notes: '',
        });
        showToast('Member added successfully!', 'success');
        fetchMembers();
      } else {
        showToast(data.error || 'Failed to add member', 'error');
      }
    } catch (error) {
      showToast('An unexpected error occurred. Please try again.', 'error');
      console.error('Failed to add member:', error);
    } finally {
      setSaving(false);
    }
  };

  const statusBadgeClass = (status: string) => {
    switch (status) {
      case 'active':
        return 'badge-active';
      case 'expiring':
        return 'badge-expiring';
      case 'expired':
        return 'badge-expired';
      case 'lapsed':
        return 'badge-lapsed';
      default:
        return 'badge-info';
    }
  };

  return (
    <div className="animate-fade-in">
      {/* Toast Notification */}
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>
            <span>{toast.type === 'success' ? '✅' : '❌'}</span>
            <div>{toast.message}</div>
          </div>
        </div>
      )}

      <div className="page-header">
        <div>
          <h1 className="page-title">Members</h1>
          <p className="page-subtitle">{members.length} total members</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Add Member
        </button>
      </div>

      {/* Filters */}
      <div className={styles.filters}>
        <div className="search-bar" style={{ flex: 1, maxWidth: 400 }}>
          <span className="search-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
          </span>
          <input
            className="input"
            placeholder="Search by name, phone, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className={styles.statusFilters}>
          {['all', 'active', 'expiring', 'expired', 'lapsed'].map((s) => (
            <button
              key={s}
              className={`btn btn-sm ${statusFilter === s ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setStatusFilter(s)}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className={styles.loadingContainer}>
          <div className="spinner spinner-lg" />
        </div>
      ) : members.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            <p className="empty-state-title">No members found</p>
            <p className="empty-state-text">
              {search ? 'Try adjusting your search.' : 'Add your first gym member to get started.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Phone</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Joined</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member._id}>
                  <td>
                    <div className="flex items-center gap-md">
                      <div className="avatar avatar-sm">
                        {member.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 500 }}>{member.name}</div>
                        {member.email && (
                          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>
                            {member.email}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td>{member.phone}</td>
                  <td>
                    {member.subscription?.planId ? (
                      <span>{(member.subscription.planId as unknown as PlanOption).name}</span>
                    ) : (
                      <span className="text-secondary">No plan</span>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${statusBadgeClass(member.status)}`}>
                      {member.status}
                    </span>
                  </td>
                  <td className="text-secondary">
                    {new Date(member.joinDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td>
                    <Link href={`/members/${member._id}`} className="btn btn-ghost btn-sm">
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Member Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add New Member</h2>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setShowModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleAdd}>
              <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)' }}>
                
                {/* Full Name */}
                <div className="input-group" style={{ gridColumn: 'span 2' }}>
                  <label className="input-label">Full Name *</label>
                  <input
                    className={`input ${validationErrors.name ? 'input-error' : ''}`}
                    placeholder="Full name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                  {validationErrors.name && <span className="text-danger" style={{ fontSize: 'var(--font-size-xs)' }}>{validationErrors.name}</span>}
                </div>

                {/* Phone Number */}
                <div className="input-group">
                  <label className="input-label">Phone Number *</label>
                  <input
                    className={`input ${validationErrors.phone ? 'input-error' : ''}`}
                    placeholder="Phone number"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    required
                  />
                  {validationErrors.phone && <span className="text-danger" style={{ fontSize: 'var(--font-size-xs)' }}>{validationErrors.phone}</span>}
                </div>

                {/* Gender */}
                <div className="input-group">
                  <label className="input-label">Gender *</label>
                  <select
                    className="input"
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    required
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                {/* Date of Birth */}
                <div className="input-group">
                  <label className="input-label">Date of Birth *</label>
                  <input
                    className={`input ${validationErrors.dateOfBirth ? 'input-error' : ''}`}
                    type="date"
                    value={form.dateOfBirth}
                    onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                    required
                  />
                  {validationErrors.dateOfBirth && <span className="text-danger" style={{ fontSize: 'var(--font-size-xs)' }}>{validationErrors.dateOfBirth}</span>}
                </div>

                {/* Membership Plan */}
                <div className="input-group" style={{ gridColumn: plans.length === 0 ? 'span 2' : 'auto' }}>
                  <label className="input-label">Membership Plan *</label>
                  {plans.length === 0 ? (
                    <div style={{
                      padding: 'var(--space-md)',
                      background: 'rgba(245, 158, 11, 0.08)',
                      border: '1px dashed var(--warning-border)',
                      borderRadius: 'var(--radius-md)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 'var(--space-sm)',
                      marginTop: 'var(--space-xs)'
                    }}>
                      <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', margin: 0 }}>
                        No membership plans found. Create your first membership plan before adding members.
                      </p>
                      <Link href="/plans" className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }}>
                        Create Membership Plan
                      </Link>
                    </div>
                  ) : (
                    <>
                      <select
                        className={`input ${validationErrors.planId ? 'input-error' : ''}`}
                        value={form.planId}
                        onChange={(e) => setForm({ ...form, planId: e.target.value })}
                        required
                      >
                        <option value="">Select a plan</option>
                        {plans.map((plan) => (
                          <option key={plan._id} value={plan._id}>
                            {plan.name} — ₹{plan.price} ({plan.durationDays} days)
                          </option>
                        ))}
                      </select>
                      {validationErrors.planId && <span className="text-danger" style={{ fontSize: 'var(--font-size-xs)' }}>{validationErrors.planId}</span>}
                    </>
                  )}
                </div>


                {/* Joining Date */}
                <div className="input-group">
                  <label className="input-label">Joining Date *</label>
                  <input
                    className="input"
                    type="date"
                    value={form.joinDate}
                    onChange={(e) => setForm({ ...form, joinDate: e.target.value })}
                    required
                  />
                </div>

                {/* Email (Optional) */}
                <div className="input-group">
                  <label className="input-label">Email (Optional)</label>
                  <input
                    className="input"
                    type="email"
                    placeholder="Email Address"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>

                {/* Emergency Contact (Optional) */}
                <div className="input-group">
                  <label className="input-label">Emergency Contact (Optional)</label>
                  <input
                    className="input"
                    placeholder="Emergency Contact Name/Phone"
                    value={form.emergencyContact}
                    onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
                  />
                </div>

                {/* Address (Optional) */}
                <div className="input-group" style={{ gridColumn: 'span 2' }}>
                  <label className="input-label">Address (Optional)</label>
                  <input
                    className="input"
                    placeholder="Address Details"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </div>

                {/* Notes (Optional) */}
                <div className="input-group" style={{ gridColumn: 'span 2' }}>
                  <label className="input-label">Notes (Optional)</label>
                  <textarea
                    className="input"
                    placeholder="Additional notes about the member..."
                    rows={3}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  />
                </div>

              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <span className="spinner" /> : 'Add Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
