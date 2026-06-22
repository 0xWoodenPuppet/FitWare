'use client';

import { useEffect, useState, useCallback } from 'react';

interface MemberOption {
  _id: string;
  name: string;
  phone: string;
}

interface PaymentEntry {
  _id: string;
  memberId: string;
  amount: number;
  method: string;
  receiptNumber: string;
  notes: string;
  createdAt: string;
  member?: { name: string; phone: string };
}

export default function BillingPage() {
  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');
  const [memberResults, setMemberResults] = useState<MemberOption[]>([]);
  const [selectedMember, setSelectedMember] = useState<MemberOption | null>(null);
  const [form, setForm] = useState({
    amount: '',
    method: 'cash',
    notes: '',
  });

  const fetchPayments = useCallback(async () => {
    try {
      const res = await fetch('/api/payments');
      if (res.ok) {
        const data = await res.json();
        setPayments(data.payments);
      }
    } catch (error) {
      console.error('Failed to fetch payments:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  // Search members for payment
  useEffect(() => {
    if (!memberSearch.trim()) {
      setMemberResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/members?search=${encodeURIComponent(memberSearch)}&limit=5`);
        if (res.ok) {
          const data = await res.json();
          setMemberResults(data.members);
        }
      } catch (error) {
        console.error('Search failed:', error);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [memberSearch]);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember) return;
    setSaving(true);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: selectedMember._id,
          amount: parseFloat(form.amount),
          method: form.method,
          notes: form.notes,
        }),
      });
      if (res.ok) {
        setShowModal(false);
        setForm({ amount: '', method: 'cash', notes: '' });
        setSelectedMember(null);
        setMemberSearch('');
        fetchPayments();
      }
    } catch (error) {
      console.error('Failed to record payment:', error);
    } finally {
      setSaving(false);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

  const methodLabels: Record<string, string> = {
    cash: '💵 Cash',
    card: '💳 Card',
    upi: '📱 UPI',
    bank_transfer: '🏦 Bank Transfer',
    other: '📋 Other',
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Billing</h1>
          <p className="page-subtitle">Record and track payments</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Record Payment
        </button>
      </div>

      {payments.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">💰</div>
            <p className="empty-state-title">No payments recorded</p>
            <p className="empty-state-text">Record your first payment to start tracking revenue.</p>
          </div>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Receipt #</th>
                <th>Member</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Date</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment._id}>
                  <td>
                    <code style={{ fontSize: 'var(--font-size-xs)', color: 'var(--accent-cyan)' }}>
                      {payment.receiptNumber}
                    </code>
                  </td>
                  <td>
                    <div className="flex items-center gap-md">
                      <div className="avatar avatar-sm">
                        {((payment.member?.name || '?')[0] || '?').toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 500 }}>{payment.member?.name || 'Unknown'}</div>
                        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>
                          {payment.member?.phone}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td style={{ fontWeight: 600 }}>{formatCurrency(payment.amount)}</td>
                  <td>{methodLabels[payment.method] || payment.method}</td>
                  <td className="text-secondary">
                    {new Date(payment.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="text-secondary truncate" style={{ maxWidth: 200 }}>
                    {payment.notes || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Record Payment Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Record Payment</h2>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setShowModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleRecordPayment}>
              <div className="modal-body">
                <div className="input-group">
                  <label className="input-label">Member *</label>
                  {selectedMember ? (
                    <div className="flex items-center gap-md" style={{ padding: '10px 14px', background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)' }}>
                      <div className="avatar avatar-sm">{selectedMember.name[0].toUpperCase()}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 500 }}>{selectedMember.name}</div>
                        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>{selectedMember.phone}</div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setSelectedMember(null);
                          setMemberSearch('');
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <div style={{ position: 'relative' }}>
                      <input
                        className="input"
                        placeholder="Search member..."
                        value={memberSearch}
                        onChange={(e) => setMemberSearch(e.target.value)}
                      />
                      {memberResults.length > 0 && (
                        <div style={{
                          position: 'absolute',
                          top: '100%',
                          left: 0,
                          right: 0,
                          background: 'var(--bg-base-alt)',
                          border: '1px solid var(--glass-border)',
                          borderRadius: 'var(--radius-md)',
                          marginTop: 4,
                          zIndex: 10,
                          boxShadow: 'var(--shadow-lg)',
                        }}>
                          {memberResults.map((m) => (
                            <button
                              key={m._id}
                              type="button"
                              onClick={() => {
                                setSelectedMember(m);
                                setMemberSearch('');
                                setMemberResults([]);
                              }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--space-sm)',
                                padding: 'var(--space-sm) var(--space-md)',
                                width: '100%',
                                background: 'none',
                                border: 'none',
                                borderBottom: '1px solid rgba(255,255,255,0.04)',
                                color: 'var(--text-primary)',
                                fontFamily: 'var(--font-family)',
                                cursor: 'pointer',
                                textAlign: 'left',
                              }}
                            >
                              <span style={{ fontWeight: 500 }}>{m.name}</span>
                              <span style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-xs)' }}>{m.phone}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)' }}>
                  <div className="input-group">
                    <label className="input-label">Amount (₹) *</label>
                    <input
                      className="input"
                      type="number"
                      min="0"
                      placeholder="1500"
                      value={form.amount}
                      onChange={(e) => setForm({ ...form, amount: e.target.value })}
                      required
                    />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Method *</label>
                    <select
                      className="input"
                      value={form.method}
                      onChange={(e) => setForm({ ...form, method: e.target.value })}
                    >
                      <option value="cash">Cash</option>
                      <option value="card">Card</option>
                      <option value="upi">UPI</option>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="input-group">
                  <label className="input-label">Notes</label>
                  <textarea
                    className="input"
                    placeholder="Optional notes..."
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    style={{ minHeight: 60 }}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving || !selectedMember}>
                  {saving ? <span className="spinner" /> : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
