'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './page.module.css';

interface MemberDetail {
  _id: string;
  name: string;
  phone: string;
  email: string;
  gender: string;
  status: string;
  joinDate: string;
  address?: string;
  emergencyContact?: string;
  notes?: string;
}

interface SubscriptionDetail {
  _id: string;
  planId: { _id: string; name: string; price: number; durationDays: number };
  startDate: string;
  endDate: string;
  status: string;
}

interface CheckInDetail {
  _id: string;
  checkInAt: string;
  checkOutAt?: string;
}

interface PaymentDetail {
  _id: string;
  amount: number;
  method: string;
  receiptNumber: string;
  createdAt: string;
}

export default function MemberProfilePage() {
  const params = useParams();
  const router = useRouter();
  const [member, setMember] = useState<MemberDetail | null>(null);
  const [subscriptions, setSubscriptions] = useState<SubscriptionDetail[]>([]);
  const [checkIns, setCheckIns] = useState<CheckInDetail[]>([]);
  const [payments, setPayments] = useState<PaymentDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const fetchMember = useCallback(async () => {
    try {
      const res = await fetch(`/api/members/${params.id}`);
      if (res.ok) {
        const data = await res.json();
        setMember(data.member);
        setSubscriptions(data.subscriptions);
        setCheckIns(data.checkIns);
        setPayments(data.payments);
      }
    } catch (error) {
      console.error('Failed to fetch member:', error);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    fetchMember();
  }, [fetchMember]);

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this member? This will also remove their check-in history, payments, and subscriptions.')) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/members/${params.id}`, { method: 'DELETE' });
      if (res.ok) {
        router.push('/members');
      }
    } catch (error) {
      console.error('Failed to delete member:', error);
    } finally {
      setDeleting(false);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      active: 'badge-active',
      expiring: 'badge-expiring',
      expired: 'badge-expired',
      lapsed: 'badge-lapsed',
    };
    return map[status] || 'badge-info';
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  if (!member) {
    return (
      <div className="card">
        <div className="empty-state">
          <div className="empty-state-icon">❌</div>
          <p className="empty-state-title">Member not found</p>
          <Link href="/members" className="btn btn-primary" style={{ marginTop: 'var(--space-md)' }}>
            Back to Members
          </Link>
        </div>
      </div>
    );
  }

  const activeSub = subscriptions.find((s) => s.status === 'active' || s.status === 'expiring');

  return (
    <div className="animate-fade-in">
      {/* Breadcrumb */}
      <div style={{ marginBottom: 'var(--space-md)' }}>
        <Link href="/members" className="btn btn-ghost btn-sm" style={{ marginLeft: '-12px' }}>
          ← Back to Members
        </Link>
      </div>

      {/* Header */}
      <div className={styles.profileHeader}>
        <div className={styles.profileInfo}>
          <div className="avatar avatar-lg">
            {member.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h1 className="page-title" style={{ marginBottom: 4 }}>{member.name}</h1>
            <div className="flex items-center gap-sm flex-wrap">
              <span className={`badge ${statusBadge(member.status)}`}>{member.status}</span>
              <span className="text-secondary" style={{ fontSize: 'var(--font-size-sm)' }}>
                Member since {new Date(member.joinDate).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
              </span>
            </div>
          </div>
        </div>
        <div className="flex gap-sm">
          <button className="btn btn-danger btn-sm" onClick={handleDelete} disabled={deleting}>
            {deleting ? <span className="spinner" /> : 'Delete'}
          </button>
        </div>
      </div>

      <div className={styles.grid}>
        {/* Contact & Details */}
        <div className="card">
          <h3 className={styles.sectionTitle}>Contact Details</h3>
          <div className={styles.detailList}>
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Phone</span>
              <span>{member.phone}</span>
            </div>
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Email</span>
              <span>{member.email || '—'}</span>
            </div>
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Gender</span>
              <span style={{ textTransform: 'capitalize' }}>{member.gender}</span>
            </div>
            {member.address && (
              <div className={styles.detailRow}>
                <span className={styles.detailLabel}>Address</span>
                <span>{member.address}</span>
              </div>
            )}
            {member.emergencyContact && (
              <div className={styles.detailRow}>
                <span className={styles.detailLabel}>Emergency Contact</span>
                <span>{member.emergencyContact}</span>
              </div>
            )}
            {member.notes && (
              <div className={styles.detailRow}>
                <span className={styles.detailLabel}>Notes</span>
                <span>{member.notes}</span>
              </div>
            )}
          </div>
        </div>

        {/* Active Subscription */}
        <div className="card">
          <h3 className={styles.sectionTitle}>Current Subscription</h3>
          {activeSub ? (
            <div>
              <div style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600, marginBottom: 'var(--space-sm)' }}>
                {activeSub.planId.name}
              </div>
              <div className="text-gradient" style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, marginBottom: 'var(--space-md)' }}>
                {formatCurrency(activeSub.planId.price)}
              </div>
              <div className={styles.detailList}>
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Start Date</span>
                  <span>{new Date(activeSub.startDate).toLocaleDateString('en-IN')}</span>
                </div>
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>End Date</span>
                  <span>{new Date(activeSub.endDate).toLocaleDateString('en-IN')}</span>
                </div>
                <div className={styles.detailRow}>
                  <span className={styles.detailLabel}>Status</span>
                  <span className={`badge ${statusBadge(activeSub.status)}`}>{activeSub.status}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="empty-state" style={{ padding: 'var(--space-xl)' }}>
              <p className="empty-state-text">No active subscription</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Check-ins */}
      <div className="card" style={{ marginTop: 'var(--space-lg)' }}>
        <h3 className={styles.sectionTitle}>
          Recent Check-ins <span className="text-secondary" style={{ fontWeight: 400, fontSize: 'var(--font-size-sm)' }}>Last 30 days</span>
        </h3>
        {checkIns.length === 0 ? (
          <p className="text-secondary" style={{ padding: 'var(--space-md) 0' }}>No check-ins in the last 30 days.</p>
        ) : (
          <div className={styles.checkInGrid}>
            {checkIns.slice(0, 14).map((ci) => (
              <div key={ci._id} className={styles.checkInChip}>
                <span style={{ fontWeight: 500 }}>
                  {new Date(ci.checkInAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </span>
                <span className="text-secondary" style={{ fontSize: 'var(--font-size-xs)' }}>
                  {new Date(ci.checkInAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  {ci.checkOutAt && ` — ${new Date(ci.checkOutAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payment History */}
      <div className="card" style={{ marginTop: 'var(--space-lg)' }}>
        <h3 className={styles.sectionTitle}>Payment History</h3>
        {payments.length === 0 ? (
          <p className="text-secondary" style={{ padding: 'var(--space-md) 0' }}>No payments recorded.</p>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Receipt</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <code style={{ color: 'var(--accent-cyan)', fontSize: 'var(--font-size-xs)' }}>
                        {p.receiptNumber}
                      </code>
                    </td>
                    <td style={{ fontWeight: 600 }}>{formatCurrency(p.amount)}</td>
                    <td style={{ textTransform: 'capitalize' }}>{p.method.replace('_', ' ')}</td>
                    <td className="text-secondary">
                      {new Date(p.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
