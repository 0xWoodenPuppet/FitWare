'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import styles from './page.module.css';

interface Metrics {
  totalActiveMembers: number;
  todayCheckIns: number;
  lapsingCount: number;
  renewalRate: number;
  monthRevenue: number;
  expiringSubs: number;
}

interface LapsingMember {
  _id: string;
  name: string;
  phone: string;
  lastCheckIn: string | null;
  daysSinceLastVisit: number | null;
}

interface ActivityItem {
  type: 'checkin' | 'checkout' | 'payment';
  memberName: string;
  time: string;
  amount?: number;
  method?: string;
}

function AnimatedCounter({ value, duration = 1000, isCurrency = false, isPercentage = false }: { value: number; duration?: number; isCurrency?: boolean; isPercentage?: boolean }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTimestamp: number | null = null;
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      
      // Easing out quad
      const easedProgress = progress * (2 - progress);
      
      setCount(Math.floor(easedProgress * value));
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  }, [value, duration]);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

  if (isCurrency) {
    return <>{formatCurrency(count)}</>;
  }

  if (isPercentage) {
    return <>{count}%</>;
  }

  return <>{count}</>;
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [lapsingMembers, setLapsingMembers] = useState<LapsingMember[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await fetch('/api/dashboard/metrics');
      if (res.ok) {
        const data = await res.json();
        setMetrics(data.metrics);
        setLapsingMembers(data.lapsingMembers);
        setActivity(data.activity);
      }
    } catch (error) {
      console.error('Failed to fetch dashboard:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

  const formatTime = (time: string) => {
    const date = new Date(time);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 12) return 'Good Morning';
    if (hours < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const getOwnerFirstName = () => {
    const fullName = session?.user?.name || 'Owner';
    return fullName.split(' ')[0];
  };

  const getFormattedDate = () => {
    return new Date().toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className="spinner spinner-lg" />
        <p className="text-secondary">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">{getGreeting()}, {getOwnerFirstName()} 👋</h1>
          <p className="page-subtitle">Here&apos;s what&apos;s happening at your gym today.</p>
          <p className="text-secondary" style={{ fontSize: 'var(--font-size-xs)', marginTop: 'var(--space-xs)' }}>
            {getFormattedDate()}
          </p>
        </div>
      </div>


      {/* Metric Cards */}
      <div className={`grid grid-cols-5 gap-md stagger-children ${styles.metricsGrid}`}>
        <div className="metric-card">
          <div className="metric-icon" style={{ background: 'rgba(6, 182, 212, 0.15)', color: 'var(--accent-cyan)' }}>
            👥
          </div>
          <div className="metric-value">
            <AnimatedCounter value={metrics?.totalActiveMembers || 0} />
          </div>
          <div className="metric-label">Active Members</div>
        </div>

        <div className="metric-card">
          <div className="metric-icon" style={{ background: 'rgba(34, 197, 94, 0.15)', color: 'var(--success)' }}>
            ✓
          </div>
          <div className="metric-value">
            <AnimatedCounter value={metrics?.todayCheckIns || 0} />
          </div>
          <div className="metric-label">Check-ins Today</div>
        </div>

        <div className="metric-card">
          <div className="metric-icon" style={{ background: 'rgba(245, 158, 11, 0.15)', color: 'var(--warning)' }}>
            ⚠
          </div>
          <div className="metric-value">
            <AnimatedCounter value={metrics?.lapsingCount || 0} />
          </div>
          <div className="metric-label">Lapsing Members</div>
        </div>

        <div className="metric-card">
          <div className="metric-icon" style={{ background: 'rgba(139, 92, 246, 0.15)', color: 'var(--accent-violet)' }}>
            📊
          </div>
          <div className="metric-value">
            <AnimatedCounter value={metrics?.renewalRate || 0} isPercentage />
          </div>
          <div className="metric-label">Renewal Rate</div>
        </div>

        <div className="metric-card">
          <div className="metric-icon" style={{ background: 'rgba(6, 182, 212, 0.15)', color: 'var(--accent-cyan)' }}>
            💰
          </div>
          <div className="metric-value">
            <AnimatedCounter value={metrics?.monthRevenue || 0} isCurrency />
          </div>
          <div className="metric-label">Revenue This Month</div>
        </div>
      </div>


      {/* Expiring alert */}
      {metrics && metrics.expiringSubs > 0 && (
        <div className={styles.alertBanner}>
          <span>⏰</span>
          <span>
            <strong>{metrics.expiringSubs} subscription{metrics.expiringSubs > 1 ? 's' : ''}</strong>{' '}
            expiring in the next 7 days
          </span>
        </div>
      )}

      <div className={styles.gridTwoCol}>
        {/* At Risk Members */}
        <div className="card-accent card">
          <h2 className={styles.sectionTitle}>
            <span style={{ color: 'var(--warning)' }}>⚠</span> At Risk Members
          </h2>
          {lapsingMembers.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">🎉</div>
              <p className="empty-state-title">All members are active!</p>
              <p className="empty-state-text">No members are at risk of lapsing right now.</p>
            </div>
          ) : (
            <div className={styles.memberList}>
              {lapsingMembers.map((member) => (
                <div key={member._id} className={styles.memberRow}>
                  <div className="avatar avatar-sm">
                    {member.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                  </div>
                  <div className={styles.memberInfo}>
                    <span className={styles.memberName}>{member.name}</span>
                    <span className={styles.memberMeta}>
                      {member.daysSinceLastVisit
                        ? `Last visit: ${member.daysSinceLastVisit} days ago`
                        : 'Never checked in'}
                    </span>
                  </div>
                  <span className="badge badge-expiring">
                    {member.daysSinceLastVisit ? `${member.daysSinceLastVisit}d` : 'New'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="card-accent card">
          <h2 className={styles.sectionTitle}>
            <span>📋</span> Recent Activity
          </h2>
          {activity.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📭</div>
              <p className="empty-state-title">No activity yet</p>
              <p className="empty-state-text">Check-ins and payments will show up here.</p>
            </div>
          ) : (
            <div className={styles.activityList}>
              {activity.map((item, i) => (
                <div key={i} className={styles.activityRow}>
                  <div className={`${styles.activityIcon} ${styles[`activity_${item.type}`]}`}>
                    {item.type === 'checkin' ? '→' : item.type === 'checkout' ? '←' : '₹'}
                  </div>
                  <div className={styles.activityInfo}>
                    <span className={styles.activityText}>
                      <strong>{item.memberName}</strong>{' '}
                      {item.type === 'checkin'
                        ? 'checked in'
                        : item.type === 'checkout'
                        ? 'checked out'
                        : `paid ${formatCurrency(item.amount || 0)}`}
                    </span>
                    <span className={styles.activityTime}>{formatTime(item.time)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
