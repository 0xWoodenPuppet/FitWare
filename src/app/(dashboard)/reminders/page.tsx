'use client';

import { useEffect, useState, useCallback } from 'react';
import styles from './page.module.css';

interface ExpiringSubscription {
  _id: string;
  memberId: { _id: string; name: string; phone: string; email: string };
  planId: { name: string; price: number };
  endDate: string;
}

interface ReminderEntry {
  _id: string;
  memberId: string;
  type: string;
  channel: string;
  sentAt: string;
  outcome: string;
  notes: string;
  member?: { name: string; phone: string };
}

export default function RemindersPage() {
  const [expiring, setExpiring] = useState<ExpiringSubscription[]>([]);
  const [reminders, setReminders] = useState<ReminderEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState<string | null>(null);
  const [showLogModal, setShowLogModal] = useState<ReminderEntry | null>(null);
  const [logForm, setLogForm] = useState({ outcome: 'pending', notes: '' });

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/reminders');
      if (res.ok) {
        const data = await res.json();
        setExpiring(data.expiring);
        setReminders(data.reminders);
      }
    } catch (error) {
      console.error('Failed to fetch reminders:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSendReminder = async (memberId: string, channel: string) => {
    setSending(memberId);
    try {
      const res = await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId,
          type: 'manual',
          channel,
        }),
      });
      if (res.ok) {
        fetchData();
      }
    } catch (error) {
      console.error('Failed to send reminder:', error);
    } finally {
      setSending(null);
    }
  };

  const handleUpdateOutcome = async () => {
    if (!showLogModal) return;
    try {
      await fetch(`/api/reminders/${showLogModal._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(logForm),
      });
      setShowLogModal(null);
      fetchData();
    } catch (error) {
      console.error('Failed to update reminder:', error);
    }
  };

  const daysUntilExpiry = (endDate: string) => {
    const diff = new Date(endDate).getTime() - Date.now();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const outcomeStyles: Record<string, string> = {
    pending: 'badge-expiring',
    renewed: 'badge-active',
    ignored: 'badge-expired',
    no_answer: 'badge-lapsed',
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
          <h1 className="page-title">Reminders</h1>
          <p className="page-subtitle">
            {expiring.length} member{expiring.length !== 1 ? 's' : ''} expiring soon
          </p>
        </div>
      </div>

      {/* Expiring Members */}
      <div className="card" style={{ marginBottom: 'var(--space-xl)' }}>
        <h2 className={styles.sectionTitle}>
          <span>⏰</span> Expiring in Next 14 Days
        </h2>
        {expiring.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">✅</div>
            <p className="empty-state-title">No expiring subscriptions</p>
            <p className="empty-state-text">No members are due for renewal in the next 2 weeks.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Plan</th>
                  <th>Expires</th>
                  <th>Days Left</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {expiring.map((sub) => {
                  const days = daysUntilExpiry(sub.endDate);
                  return (
                    <tr key={sub._id}>
                      <td>
                        <div className="flex items-center gap-md">
                          <div className="avatar avatar-sm">
                            {sub.memberId.name[0].toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 500 }}>{sub.memberId.name}</div>
                            <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>
                              {sub.memberId.phone}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{sub.planId.name}</td>
                      <td className="text-secondary">
                        {new Date(sub.endDate).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </td>
                      <td>
                        <span className={`badge ${days <= 3 ? 'badge-expired' : 'badge-expiring'}`}>
                          {days} day{days !== 1 ? 's' : ''}
                        </span>
                      </td>
                      <td>
                        <div className="flex gap-xs">
                          <button
                            className="btn btn-sm btn-secondary"
                            onClick={() => handleSendReminder(sub.memberId._id, 'call')}
                            disabled={sending === sub.memberId._id}
                          >
                            {sending === sub.memberId._id ? (
                              <span className="spinner" />
                            ) : (
                              '📞 Log Call'
                            )}
                          </button>
                          <button
                            className="btn btn-sm btn-secondary"
                            onClick={() => handleSendReminder(sub.memberId._id, 'in_person')}
                          >
                            🗣️ In Person
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reminder History */}
      <div className="card">
        <h2 className={styles.sectionTitle}>
          <span>📋</span> Reminder History
        </h2>
        {reminders.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📭</div>
            <p className="empty-state-title">No reminders sent yet</p>
            <p className="empty-state-text">Log your first renewal reminder above.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Channel</th>
                  <th>Date</th>
                  <th>Outcome</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {reminders.map((reminder) => (
                  <tr key={reminder._id}>
                    <td style={{ fontWeight: 500 }}>{reminder.member?.name || 'Unknown'}</td>
                    <td style={{ textTransform: 'capitalize' }}>{reminder.channel.replace('_', ' ')}</td>
                    <td className="text-secondary">
                      {new Date(reminder.sentAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td>
                      <span className={`badge ${outcomeStyles[reminder.outcome] || 'badge-lapsed'}`}>
                        {reminder.outcome.replace('_', ' ')}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setShowLogModal(reminder);
                          setLogForm({ outcome: reminder.outcome, notes: reminder.notes || '' });
                        }}
                      >
                        Update
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Update Outcome Modal */}
      {showLogModal && (
        <div className="modal-overlay" onClick={() => setShowLogModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Update Reminder Outcome</h2>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setShowLogModal(null)}>
                ✕
              </button>
            </div>
            <div className="modal-body">
              <div className="input-group">
                <label className="input-label">Outcome</label>
                <select
                  className="input"
                  value={logForm.outcome}
                  onChange={(e) => setLogForm({ ...logForm, outcome: e.target.value })}
                >
                  <option value="pending">Pending</option>
                  <option value="renewed">Renewed ✓</option>
                  <option value="ignored">Ignored</option>
                  <option value="no_answer">No Answer</option>
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">Notes</label>
                <textarea
                  className="input"
                  placeholder="What happened during the call/interaction?"
                  value={logForm.notes}
                  onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setShowLogModal(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleUpdateOutcome}>
                Save Outcome
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
