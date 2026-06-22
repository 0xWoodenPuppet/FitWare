'use client';

import { useEffect, useState, useCallback } from 'react';
import styles from './page.module.css';

interface MemberResult {
  _id: string;
  name: string;
  phone: string;
  status: string;
}

interface CheckInEntry {
  _id: string;
  memberId: string;
  checkInAt: string;
  checkOutAt: string | null;
  member?: { name: string; phone: string };
}

export default function CheckInPage() {
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<MemberResult[]>([]);
  const [todayLog, setTodayLog] = useState<CheckInEntry[]>([]);
  const [searching, setSearching] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<{ name: string; action: string } | null>(null);

  const fetchTodayLog = useCallback(async () => {
    try {
      const res = await fetch('/api/check-in');
      if (res.ok) {
        const data = await res.json();
        setTodayLog(data);
      }
    } catch (error) {
      console.error('Failed to fetch check-ins:', error);
    }
  }, []);

  useEffect(() => {
    fetchTodayLog();
  }, [fetchTodayLog]);

  // Search members
  useEffect(() => {
    if (!search.trim()) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/members?search=${encodeURIComponent(search)}&limit=8`);
        if (res.ok) {
          const data = await res.json();
          setResults(data.members);
        }
      } catch (error) {
        console.error('Search failed:', error);
      } finally {
        setSearching(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [search]);

  const handleCheckIn = async (member: MemberResult) => {
    setProcessing(member._id);
    try {
      const res = await fetch('/api/check-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId: member._id }),
      });
      if (res.ok) {
        const data = await res.json();
        setLastAction({
          name: member.name,
          action: data.action === 'checkin' ? 'checked in' : 'checked out',
        });
        fetchTodayLog();
        setSearch('');
        setResults([]);

        // Clear the notification after 3 seconds
        setTimeout(() => setLastAction(null), 3000);
      }
    } catch (error) {
      console.error('Check-in failed:', error);
    } finally {
      setProcessing(null);
    }
  };

  const isCheckedIn = (memberId: string) => {
    return todayLog.some(
      (entry) => entry.memberId === memberId && !entry.checkOutAt
    );
  };

  const formatTime = (time: string) =>
    new Date(time).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Check-in Desk</h1>
          <p className="page-subtitle">
            {todayLog.length} check-in{todayLog.length !== 1 ? 's' : ''} today
          </p>
        </div>
        <div className={styles.liveBadge}>
          <span className={styles.liveDot} />
          LIVE
        </div>
      </div>

      {/* Success notification */}
      {lastAction && (
        <div className={styles.successToast}>
          <span>✓</span>
          <strong>{lastAction.name}</strong> {lastAction.action} successfully
        </div>
      )}

      {/* Search */}
      <div className={styles.searchSection}>
        <div className={styles.searchWrapper}>
          <div className="search-bar">
            <span className="search-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
            </span>
            <input
              className="input input-lg"
              placeholder="Search member by name or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />
          </div>

          {/* Search results */}
          {(results.length > 0 || searching) && (
            <div className={styles.searchResults}>
              {searching ? (
                <div className={styles.searchLoading}>
                  <div className="spinner" />
                  <span>Searching...</span>
                </div>
              ) : (
                results.map((member) => {
                  const checkedIn = isCheckedIn(member._id);
                  return (
                    <button
                      key={member._id}
                      className={styles.resultCard}
                      onClick={() => handleCheckIn(member)}
                      disabled={processing === member._id}
                    >
                      <div className="avatar">{member.name[0].toUpperCase()}</div>
                      <div className={styles.resultInfo}>
                        <span className={styles.resultName}>{member.name}</span>
                        <span className={styles.resultPhone}>{member.phone}</span>
                      </div>
                      <div
                        className={`${styles.checkInBtn} ${checkedIn ? styles.checkOutBtn : ''}`}
                      >
                        {processing === member._id ? (
                          <span className="spinner" />
                        ) : checkedIn ? (
                          '← Check Out'
                        ) : (
                          '→ Check In'
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* Today's log */}
      <div className="card" style={{ marginTop: 'var(--space-xl)' }}>
        <h2 style={{ fontSize: 'var(--font-size-md)', fontWeight: 600, marginBottom: 'var(--space-md)', display: 'flex', alignItems: 'center', gap: 'var(--space-sm)' }}>
          📋 Today&apos;s Log
        </h2>
        {todayLog.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🏋️</div>
            <p className="empty-state-title">No check-ins yet</p>
            <p className="empty-state-text">Search for a member above to check them in.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {todayLog.map((entry) => (
                  <tr key={entry._id}>
                    <td>
                      <div className="flex items-center gap-md">
                        <div className="avatar avatar-sm">
                          {(entry.member?.name || '?')[0].toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 500 }}>{entry.member?.name || 'Unknown'}</div>
                          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-secondary)' }}>
                            {entry.member?.phone}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>{formatTime(entry.checkInAt)}</td>
                    <td>{entry.checkOutAt ? formatTime(entry.checkOutAt) : '—'}</td>
                    <td>
                      {entry.checkOutAt ? (
                        <span className="badge badge-info">Completed</span>
                      ) : (
                        <span className="badge badge-active">Active</span>
                      )}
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
