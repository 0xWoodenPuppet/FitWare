'use client';

import { useEffect, useState, useCallback } from 'react';
import styles from './page.module.css';

interface PlanData {
  _id: string;
  name: string;
  price: number;
  durationDays: number;
  description: string;
  isActive: boolean;
  activeMembers: number;
}

export default function PlansPage() {
  const [plans, setPlans] = useState<PlanData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<PlanData | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    price: '',
    durationDays: '',
    description: '',
  });

  const fetchPlans = useCallback(async () => {
    try {
      const res = await fetch('/api/plans');
      if (res.ok) {
        const data = await res.json();
        setPlans(data);
      }
    } catch (error) {
      console.error('Failed to fetch plans:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const openEditModal = (plan: PlanData) => {
    setEditingPlan(plan);
    setForm({
      name: plan.name,
      price: plan.price.toString(),
      durationDays: plan.durationDays.toString(),
      description: plan.description,
    });
    setShowModal(true);
  };

  const openNewModal = () => {
    setEditingPlan(null);
    setForm({ name: '', price: '', durationDays: '', description: '' });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = {
        name: form.name,
        price: parseFloat(form.price),
        durationDays: parseInt(form.durationDays),
        description: form.description,
      };

      let res;
      if (editingPlan) {
        res = await fetch(`/api/plans/${editingPlan._id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      } else {
        res = await fetch('/api/plans', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      }

      if (res.ok) {
        setShowModal(false);
        fetchPlans();
      }
    } catch (error) {
      console.error('Failed to save plan:', error);
    } finally {
      setSaving(false);
    }
  };

  const toggleArchive = async (plan: PlanData) => {
    try {
      await fetch(`/api/plans/${plan._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !plan.isActive }),
      });
      fetchPlans();
    } catch (error) {
      console.error('Failed to toggle plan:', error);
    }
  };

  const formatDuration = (days: number) => {
    if (days === 1) return '1 Day';
    if (days === 7) return '1 Week';
    if (days === 14) return '2 Weeks';
    if (days === 15) return '15 Days';
    if (days === 30) return '1 Month';
    if (days === 60) return '2 Months';
    if (days === 90) return '3 Months';
    if (days === 180) return '6 Months';
    if (days === 365) return '1 Year';
    return `${days} Days`;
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
          <h1 className="page-title">Membership Plans</h1>
          <p className="page-subtitle">{plans.filter(p => p.isActive).length} active plans</p>
        </div>
        <button className="btn btn-primary" onClick={openNewModal}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          New Plan
        </button>
      </div>

      {plans.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <p className="empty-state-title">No plans yet</p>
            <p className="empty-state-text">Create your first membership plan to start registering members.</p>
          </div>
        </div>
      ) : (
        <div className={`grid grid-cols-3 gap-md stagger-children`}>
          {plans.map((plan) => (
            <div key={plan._id} className={`${styles.planCard} ${!plan.isActive ? styles.archived : ''}`}>
              {plan.isActive && <div className={styles.planAccent} />}
              <div className={styles.planHeader}>
                <h3 className={styles.planName}>{plan.name}</h3>
                {!plan.isActive && <span className="badge badge-lapsed">Archived</span>}
              </div>
              <div className={styles.planPrice}>
                <span className={styles.currency}>₹</span>
                <span className={styles.amount}>{plan.price.toLocaleString('en-IN')}</span>
              </div>
              <div className={styles.planDuration}>{formatDuration(plan.durationDays)}</div>
              {plan.description && (
                <p className={styles.planDescription}>{plan.description}</p>
              )}
              <div className={styles.planMembers}>
                <span>👥</span>
                <span>{plan.activeMembers} active member{plan.activeMembers !== 1 ? 's' : ''}</span>
              </div>
              <div className={styles.planActions}>
                <button className="btn btn-ghost btn-sm" onClick={() => openEditModal(plan)}>
                  Edit
                </button>
                <button
                  className={`btn btn-sm ${plan.isActive ? 'btn-danger' : 'btn-secondary'}`}
                  onClick={() => toggleArchive(plan)}
                >
                  {plan.isActive ? 'Archive' : 'Restore'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Plan Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingPlan ? 'Edit Plan' : 'New Plan'}</h2>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setShowModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="input-group">
                  <label className="input-label">Plan Name *</label>
                  <input
                    className="input"
                    placeholder="e.g., Monthly Basic"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-md)' }}>
                  <div className="input-group">
                    <label className="input-label">Price (₹) *</label>
                    <input
                      className="input"
                      type="number"
                      min="0"
                      placeholder="1500"
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      required
                    />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Duration (days) *</label>
                    <input
                      className="input"
                      type="number"
                      min="1"
                      placeholder="30"
                      value={form.durationDays}
                      onChange={(e) => setForm({ ...form, durationDays: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="input-group">
                  <label className="input-label">Description</label>
                  <textarea
                    className="input"
                    placeholder="Plan description (optional)"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <span className="spinner" /> : editingPlan ? 'Save Changes' : 'Create Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
