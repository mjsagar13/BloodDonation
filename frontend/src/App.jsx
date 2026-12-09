import React, { useEffect, useState, useCallback } from 'react';
import {
  Droplets,
  Calendar,
  MapPin,
  Users,
  Clock,
  CheckCircle2,
  UserCheck,
  Plus,
  ArrowUpCircle,
} from 'lucide-react';
import { api } from './api';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const initialDonorForm = {
  donorName: '',
  email: '',
  phone: '',
  bloodGroup: 'O+',
  age: 25,
  notes: '',
};

const initialSlotForm = {
  label: '',
  startTime: '15:00',
  endTime: '16:00',
  capacity: 4,
};

const initialCampForm = {
  title: '',
  date: new Date().toISOString().slice(0, 10),
  location: '',
  organiserName: '',
  organiserContact: '',
  description: '',
};

export default function App() {
  const [activeTab, setActiveTab] = useState('donor');
  const [camps, setCamps] = useState([]);
  const [selectedCampId, setSelectedCampId] = useState('');
  const [campDetails, setCampDetails] = useState(null);
  const [slots, setSlots] = useState([]);
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [registrations, setRegistrations] = useState([]);

  const [donorForm, setDonorForm] = useState(initialDonorForm);
  const [slotForm, setSlotForm] = useState(initialSlotForm);
  const [campForm, setCampForm] = useState(initialCampForm);
  const [showNewCampForm, setShowNewCampForm] = useState(false);

  const [filters, setFilters] = useState({ slotId: '', status: '', search: '' });
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadCamps = useCallback(async () => {
    try {
      const data = await api.getCamps();
      setCamps(data.camps);
      if (data.camps.length > 0 && !selectedCampId) {
        setSelectedCampId(data.camps[0]._id);
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  }, [selectedCampId]);

  const loadCampData = useCallback(async () => {
    if (!selectedCampId) return;
    try {
      const [detailData, regData] = await Promise.all([
        api.getCampDetails(selectedCampId),
        api.getRegistrations(selectedCampId, filters),
      ]);
      setCampDetails(detailData.camp);
      setSlots(detailData.slots);
      setRegistrations(regData.registrations);
      if (
        detailData.slots.length > 0 &&
        !detailData.slots.some((s) => s._id === selectedSlotId)
      ) {
        setSelectedSlotId(detailData.slots[0]._id);
      }
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  }, [selectedCampId, filters, selectedSlotId]);

  useEffect(() => {
    loadCamps();
  }, [loadCamps]);

  useEffect(() => {
    loadCampData();
  }, [loadCampData]);

  async function handleDonorSubmit(e) {
    e.preventDefault();
    if (!selectedSlotId) {
      setFeedback({ type: 'error', message: 'Please select a time slot.' });
      return;
    }
    setLoading(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await api.registerDonor(selectedCampId, {
        ...donorForm,
        slotId: selectedSlotId,
        age: Number(donorForm.age),
      });
      setFeedback({ type: 'success', message: res.message });
      setDonorForm(initialDonorForm);
      await loadCampData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateSlot(e) {
    e.preventDefault();
    setLoading(true);
    setFeedback({ type: '', message: '' });
    try {
      await api.createSlot(selectedCampId, {
        ...slotForm,
        capacity: Number(slotForm.capacity),
      });
      setFeedback({ type: 'success', message: 'Time slot added successfully.' });
      setSlotForm(initialSlotForm);
      await loadCampData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateCamp(e) {
    e.preventDefault();
    setLoading(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await api.createCamp(campForm);
      setFeedback({ type: 'success', message: 'Camp created!' });
      setCampForm(initialCampForm);
      setShowNewCampForm(false);
      await loadCamps();
      setSelectedCampId(res.camp._id);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(id, status) {
    setFeedback({ type: '', message: '' });
    try {
      await api.updateRegistrationStatus(id, status);
      setFeedback({ type: 'success', message: `Status updated to ${status.replace('_', ' ')}.` });
      await loadCampData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  }

  async function handlePromote(id, force = false) {
    setFeedback({ type: '', message: '' });
    try {
      const res = await api.promoteWaitlisted(id, force);
      setFeedback({ type: 'success', message: res.message });
      await loadCampData();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    }
  }

  const totalCapacity = slots.reduce((sum, s) => sum + s.capacity, 0);
  const totalOccupied = slots.reduce((sum, s) => sum + s.occupiedCount, 0);
  const totalWaitlisted = slots.reduce((sum, s) => sum + s.waitlistedCount, 0);
  const totalDonated = slots.reduce((sum, s) => sum + s.donatedCount, 0);

  return (
    <div>
      <header className="header">
        <div className="header-inner">
          <div className="brand">
            <span className="brand-icon">
              <Droplets size={22} />
            </span>
            <span>BloodDonation Camp Portal</span>
          </div>

          <div className="tabs">
            <button
              type="button"
              className={`tab-btn ${activeTab === 'donor' ? 'active' : ''}`}
              onClick={() => setActiveTab('donor')}
            >
              <Users size={16} /> Donor Registration
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'organiser' ? 'active' : ''}`}
              onClick={() => setActiveTab('organiser')}
            >
              <UserCheck size={16} /> Organiser Dashboard
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        {feedback.message && (
          <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
            {feedback.message}
          </div>
        )}

        {/* Camp Selector Bar */}
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <div className="toolbar" style={{ marginBottom: campDetails ? '0.85rem' : 0 }}>
            <div style={{ flex: '1 1 260px' }}>
              <label htmlFor="camp-select">Active Blood Donation Camp</label>
              <select
                id="camp-select"
                value={selectedCampId}
                onChange={(e) => setSelectedCampId(e.target.value)}
              >
                {camps.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.title} ({c.date})
                  </option>
                ))}
              </select>
            </div>
            {activeTab === 'organiser' && (
              <button
                type="button"
                className="btn btn-outline"
                style={{ marginTop: '1.35rem' }}
                onClick={() => setShowNewCampForm((v) => !v)}
              >
                <Plus size={16} /> {showNewCampForm ? 'Close' : 'New Camp'}
              </button>
            )}
          </div>

          {campDetails && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', color: 'var(--muted)', fontSize: '0.9rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <Calendar size={15} /> {campDetails.date}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                <MapPin size={15} /> {campDetails.location}
              </span>
              <span>Organiser: <strong>{campDetails.organiserName}</strong></span>
            </div>
          )}
        </div>

        {/* New Camp Form */}
        {activeTab === 'organiser' && showNewCampForm && (
          <div className="card" style={{ marginBottom: '1.25rem' }}>
            <h3 style={{ marginTop: 0 }}>Create New Camp</h3>
            <form onSubmit={handleCreateCamp} className="form-grid">
              <div className="form-row">
                <div>
                  <label>Camp Title</label>
                  <input
                    required
                    value={campForm.title}
                    onChange={(e) => setCampForm({ ...campForm, title: e.target.value })}
                    placeholder="e.g. Red Cross Spring Drive"
                  />
                </div>
                <div>
                  <label>Date</label>
                  <input
                    type="date"
                    required
                    value={campForm.date}
                    onChange={(e) => setCampForm({ ...campForm, date: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-row">
                <div>
                  <label>Location</label>
                  <input
                    required
                    value={campForm.location}
                    onChange={(e) => setCampForm({ ...campForm, location: e.target.value })}
                    placeholder="Venue address"
                  />
                </div>
                <div>
                  <label>Organiser Name</label>
                  <input
                    required
                    value={campForm.organiserName}
                    onChange={(e) => setCampForm({ ...campForm, organiserName: e.target.value })}
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                Create Camp
              </button>
            </form>
          </div>
        )}

        {/* Summary Stats */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Capacity</div>
            <div className="stat-value">{totalCapacity}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Booked / Active</div>
            <div className="stat-value">{totalOccupied}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Waitlisted</div>
            <div className="stat-value" style={{ color: 'var(--warning)' }}>{totalWaitlisted}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Donated</div>
            <div className="stat-value" style={{ color: 'var(--success)' }}>{totalDonated}</div>
          </div>
        </div>

        {activeTab === 'donor' ? (
          <div className="grid-2">
            {/* Slot Selection */}
            <div className="card">
              <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>1. Choose a Time Slot</h2>
              <p style={{ color: 'var(--muted)', fontSize: '0.88rem', marginTop: '-0.3rem' }}>
                Slots are capacity-limited to prevent overcrowding. Full slots automatically place you on the organiser-controlled waitlist.
              </p>
              <div className="slot-list">
                {slots.map((slot) => {
                  const pct = Math.min(100, Math.round((slot.occupiedCount / slot.capacity) * 100));
                  return (
                    <div
                      key={slot._id}
                      className={`slot-card ${selectedSlotId === slot._id ? 'selected' : ''}`}
                      onClick={() => setSelectedSlotId(slot._id)}
                    >
                      <div className="slot-top">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                          <Clock size={16} /> {slot.label}
                        </span>
                        <span className={`badge ${slot.isFull ? 'badge-waitlisted' : 'badge-confirmed'}`}>
                          {slot.isFull
                            ? `Full (${slot.waitlistedCount} waitlisted)`
                            : `${slot.availableSpots} of ${slot.capacity} left`}
                        </span>
                      </div>
                      <div className="progress-bar">
                        <div
                          className={`progress-fill ${slot.isFull ? 'full' : ''}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
                {slots.length === 0 && (
                  <p style={{ color: 'var(--muted)' }}>No time slots configured for this camp yet.</p>
                )}
              </div>
            </div>

            {/* Donor Registration Form */}
            <div className="card">
              <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>2. Donor Details</h2>
              <form onSubmit={handleDonorSubmit} className="form-grid">
                <div>
                  <label>Full Name</label>
                  <input
                    required
                    value={donorForm.donorName}
                    onChange={(e) => setDonorForm({ ...donorForm, donorName: e.target.value })}
                    placeholder="e.g. Ananya Rao"
                  />
                </div>
                <div className="form-row">
                  <div>
                    <label>Email</label>
                    <input
                      type="email"
                      required
                      value={donorForm.email}
                      onChange={(e) => setDonorForm({ ...donorForm, email: e.target.value })}
                      placeholder="you@example.com"
                    />
                  </div>
                  <div>
                    <label>Phone</label>
                    <input
                      required
                      value={donorForm.phone}
                      onChange={(e) => setDonorForm({ ...donorForm, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div>
                    <label>Blood Group</label>
                    <select
                      value={donorForm.bloodGroup}
                      onChange={(e) => setDonorForm({ ...donorForm, bloodGroup: e.target.value })}
                    >
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label>Age (18–65)</label>
                    <input
                      type="number"
                      min={18}
                      max={65}
                      required
                      value={donorForm.age}
                      onChange={(e) => setDonorForm({ ...donorForm, age: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label>Medical / Eligibility Notes (Optional)</label>
                  <textarea
                    rows={2}
                    value={donorForm.notes}
                    onChange={(e) => setDonorForm({ ...donorForm, notes: e.target.value })}
                    placeholder="Any relevant notes for the screening team"
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={loading || !selectedSlotId}>
                  <CheckCircle2 size={17} /> {loading ? 'Submitting...' : 'Confirm Registration'}
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '1.25rem' }}>
            {/* Add Time Slot */}
            <div className="card">
              <h3 style={{ marginTop: 0 }}>Add Time Slot</h3>
              <form onSubmit={handleCreateSlot} className="toolbar" style={{ marginBottom: 0 }}>
                <input
                  required
                  style={{ flex: '2 1 200px' }}
                  placeholder="Label (e.g. 03:00 PM - 04:00 PM)"
                  value={slotForm.label}
                  onChange={(e) => setSlotForm({ ...slotForm, label: e.target.value })}
                />
                <input
                  type="time"
                  required
                  style={{ flex: '1 1 110px' }}
                  value={slotForm.startTime}
                  onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })}
                />
                <input
                  type="time"
                  required
                  style={{ flex: '1 1 110px' }}
                  value={slotForm.endTime}
                  onChange={(e) => setSlotForm({ ...slotForm, endTime: e.target.value })}
                />
                <input
                  type="number"
                  min={1}
                  max={500}
                  required
                  style={{ flex: '1 1 90px' }}
                  placeholder="Capacity"
                  value={slotForm.capacity}
                  onChange={(e) => setSlotForm({ ...slotForm, capacity: e.target.value })}
                />
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  <Plus size={16} /> Add Slot
                </button>
              </form>
            </div>

            {/* Attendance & Waitlist Table */}
            <div className="card">
              <h3 style={{ marginTop: 0 }}>Registrations, Waitlist & Attendance</h3>
              <div className="toolbar">
                <input
                  style={{ flex: '2 1 200px' }}
                  placeholder="Search donor name, email, or phone..."
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                />
                <select
                  style={{ flex: '1 1 160px' }}
                  value={filters.slotId}
                  onChange={(e) => setFilters({ ...filters, slotId: e.target.value })}
                >
                  <option value="">All Time Slots</option>
                  {slots.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <select
                  style={{ flex: '1 1 150px' }}
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                >
                  <option value="">All Statuses</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="waitlisted">Waitlisted</option>
                  <option value="checked_in">Checked In</option>
                  <option value="donated">Donated</option>
                  <option value="no_show">No Show</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Donor</th>
                      <th>Blood</th>
                      <th>Time Slot</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {registrations.map((reg) => (
                      <tr key={reg._id}>
                        <td>
                          <strong>{reg.donorName}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                            {reg.email} • {reg.phone}
                          </div>
                        </td>
                        <td><strong>{reg.bloodGroup}</strong></td>
                        <td>{reg.slotId?.label || '—'}</td>
                        <td>
                          <span className={`badge badge-${reg.status}`}>
                            {reg.status.replace('_', ' ')}
                            {reg.status === 'waitlisted' && reg.waitlistPosition
                              ? ` #${reg.waitlistPosition}`
                              : ''}
                          </span>
                        </td>
                        <td>
                          <div className="actions-cell">
                            {reg.status === 'waitlisted' && (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => handlePromote(reg._id)}
                                title="Promote from waitlist"
                              >
                                <ArrowUpCircle size={14} /> Promote
                              </button>
                            )}
                            {reg.status === 'confirmed' && (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => handleStatusChange(reg._id, 'checked_in')}
                              >
                                Check In
                              </button>
                            )}
                            {(reg.status === 'confirmed' || reg.status === 'checked_in') && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleStatusChange(reg._id, 'donated')}
                              >
                                Mark Donated
                              </button>
                            )}
                            {(reg.status === 'confirmed' || reg.status === 'checked_in') && (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => handleStatusChange(reg._id, 'no_show')}
                              >
                                No Show
                              </button>
                            )}
                            {reg.status !== 'cancelled' && reg.status !== 'donated' && (
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => handleStatusChange(reg._id, 'cancelled')}
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {registrations.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', color: 'var(--muted)' }}>
                          No registrations match the current filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
