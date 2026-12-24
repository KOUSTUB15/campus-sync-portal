import React, { useState } from 'react';
import { Ambulance, ShieldAlert, Plus, CheckCircle2, Trash2, HeartPulse } from 'lucide-react';
import {
  useCampusStore,
  getFacilityOptions,
  PageHeader,
  StatCard,
  EmptyState,
} from '@campus/shared-core';

export default function AmbulanceDesk({ worker }) {
  const { db, updateDb, currentUser } = useCampusStore();
  const facOpts = getFacilityOptions(db);
  const workerRoles = worker?.roles?.length ? worker.roles : [currentUser?.subRole || 'Ambulance Driver'];

  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    time: new Date().toTimeString().slice(0, 5),
    ambulanceVehicle: worker?.assignedAmbulanceNo || facOpts.ambulanceVehicles[0] || 'AMB-01',
    entryType: 'Emergency Dispatch',
    patientName: '',
    pickupLocation: '',
    hospitalDestination: '',
    oxygenOk: true,
    stretcherOk: true,
    firstAidOk: true,
    status: 'Dispatched',
    notes: '',
  });

  const ambulanceRules = (db.facilityRules || []).filter(
    (r) => r.isActive !== false && (/ambulance|emergency/i.test(r.domain || '') || (r.applicableRoles || []).some((ar) => workerRoles.includes(ar)))
  );

  const addLog = (e) => {
    e.preventDefault();
    const entry = {
      id: `AMB-${Date.now().toString().slice(-4)}`,
      ...form,
      driverId: worker?.id || currentUser.refId,
      driverName: currentUser.name,
      loggedAt: new Date().toLocaleString(),
    };
    updateDb((prev) => ({
      ...prev,
      ambulanceLogs: [entry, ...(prev.ambulanceLogs || [])],
    }), `${form.entryType} logged!`);
    setForm((p) => ({ ...p, patientName: '', pickupLocation: '', hospitalDestination: '', notes: '' }));
  };

  const toggleCompleted = (id) => {
    updateDb((prev) => ({
      ...prev,
      ambulanceLogs: (prev.ambulanceLogs || []).map((l) =>
        l.id === id ? { ...l, status: l.status === 'Completed' ? 'Dispatched' : 'Completed' } : l
      ),
    }), 'Ambulance dispatch status updated.');
  };

  const logs = db.ambulanceLogs || [];
  const managedAmbulances = (db.vehicles || []).filter((v) => /ambulance/i.test(v.vehicleType || ''));

  return (
    <div className="stack">
      <PageHeader
        title="Ambulance &amp; Emergency Transport Desk"
        subtitle={`Assigned Vehicle: ${worker?.assignedAmbulanceNo || 'All Ambulances'} • Shift: ${worker?.workerShift || '24x7 On-Call'} • License: ${worker?.drivingLicenseNo || '—'}`}
      />

      <div className="grid-4">
        <StatCard label="Total Logs" value={logs.length} icon={Ambulance} />
        <StatCard label="Active Dispatches" value={logs.filter((l) => l.status !== 'Completed' && l.entryType === 'Emergency Dispatch').length} icon={HeartPulse} tone="danger" />
        <StatCard label="Readiness Checks" value={logs.filter((l) => l.entryType === 'Shift Readiness Check').length} icon={CheckCircle2} tone="success" />
        <StatCard label="Ambulance Rules" value={ambulanceRules.length} hint="Decided by Master" icon={ShieldAlert} />
      </div>

      {/* AMBULANCE RULES */}
      <div className="card stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row"><ShieldAlert size={16} color="var(--accent)" /><span className="card-title">Ambulance Driver Rules &amp; Emergency SOP (Decided by Master Portal)</span></div>
          {worker?.customRulesNote && <span className="badge badge-warning">Master Note: {worker.customRulesNote}</span>}
        </div>
        {ambulanceRules.length === 0 ? (
          <div className="card-sub">No custom ambulance rules published in Master Portal yet.</div>
        ) : (
          <div className="grid-2">
            {ambulanceRules.map((rule) => (
              <div key={rule.id} className="emp-section stack" style={{ gap: 4 }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <strong>{rule.title}</strong>
                  <span className={`badge ${rule.priority === 'Mandatory' ? 'badge-danger' : 'badge-info'}`}>{rule.priority}</span>
                </div>
                <div className="card-sub">{rule.description}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      
      {managedAmbulances.length > 0 && (
        <div className="card stack">
          <div className="card-title">Registered Campus Ambulance Fleet (Synced from Master Portal)</div>
          <div className="grid-2">
            {managedAmbulances.map((v) => (
              <div key={v.id} className="infra-card">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div><strong>{v.vehicleCode}</strong> <code>{v.regNo}</code></div>
                  <span className={`badge ${v.status === 'Active' ? 'badge-success' : 'badge-warning'}`}>{v.status}</span>
                </div>
                <div className="card-sub">{v.makeModel || 'Ambulance'} • Driver: {v.assignedDriverName || 'On-Call'} • Next Service: {v.nextServiceDate || '—'}</div>
                {v.notes && <div className="card-sub">Gear: {v.notes}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LOG DISPATCH OR READINESS CHECK */}
      <form className="card stack" onSubmit={addLog}>
        <div className="card-title">Log Emergency Dispatch or Shift Readiness Check</div>
        <div className="grid-4">
          <div className="field">
            <label>Entry Type</label>
            <select className="select" value={form.entryType} onChange={(e) => setForm({ ...form, entryType: e.target.value })}>
              <option>Emergency Dispatch</option>
              <option>Shift Readiness Check</option>
              <option>Fuel / Vehicle Maintenance</option>
            </select>
          </div>
          <div className="field">
            <label>Ambulance Vehicle</label>
            <select className="select" value={form.ambulanceVehicle} onChange={(e) => setForm({ ...form, ambulanceVehicle: e.target.value })}>
              {facOpts.ambulanceVehicles.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
          <div className="field"><label>Date</label><input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required /></div>
          <div className="field"><label>Time</label><input type="time" className="input" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} required /></div>
          <div className="field"><label>Patient / Caller Name</label><input className="input" placeholder="Student / Staff name (if dispatch)" value={form.patientName} onChange={(e) => setForm({ ...form, patientName: e.target.value })} /></div>
          <div className="field"><label>Campus Pickup Point</label><input className="input" placeholder="e.g. Boys Hostel Block A / Lab 3" value={form.pickupLocation} onChange={(e) => setForm({ ...form, pickupLocation: e.target.value })} /></div>
          <div className="field"><label>Destination Hospital / Clinic</label><input className="input" placeholder="Hospital name" value={form.hospitalDestination} onChange={(e) => setForm({ ...form, hospitalDestination: e.target.value })} /></div>
          <div className="field">
            <label>Status</label>
            <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option>Dispatched</option><option>Ready / Standby</option><option>Completed</option>
            </select>
          </div>
        </div>
        <div className="row" style={{ gap: 16 }}>
          <label className="row" style={{ cursor: 'pointer' }}><input type="checkbox" checked={form.oxygenOk} onChange={(e) => setForm({ ...form, oxygenOk: e.target.checked })} /> Oxygen Cylinder Ready</label>
          <label className="row" style={{ cursor: 'pointer' }}><input type="checkbox" checked={form.stretcherOk} onChange={(e) => setForm({ ...form, stretcherOk: e.target.checked })} /> Stretcher Ready</label>
          <label className="row" style={{ cursor: 'pointer' }}><input type="checkbox" checked={form.firstAidOk} onChange={(e) => setForm({ ...form, firstAidOk: e.target.checked })} /> First-Aid &amp; Fuel Ready</label>
        </div>
        <div className="custom-input-row">
          <input className="input" placeholder="Emergency details, vitals handover, or maintenance remarks..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <button type="submit" className="btn btn-primary"><Plus size={14} /> Save Log</button>
        </div>
      </form>

      <div className="card stack">
        <div className="card-title">Ambulance Dispatch &amp; Readiness Logs ({logs.length})</div>
        {logs.length === 0 ? (
          <EmptyState title="No Ambulance Logs Yet" message="Log a shift readiness check or emergency dispatch above." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date &amp; Type</th><th>Vehicle</th><th>Patient &amp; Route</th><th>Readiness</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td><strong>{l.entryType}</strong><div className="card-sub">{l.date} {l.time}</div></td>
                    <td>{l.ambulanceVehicle}<div className="card-sub">{l.driverName}</div></td>
                    <td>
                      <strong>{l.patientName || 'Readiness / Maintenance'}</strong>
                      <div className="card-sub">{l.pickupLocation ? `${l.pickupLocation} → ${l.hospitalDestination || 'Hospital'}` : l.notes}</div>
                    </td>
                    <td>
                      <span className={`badge ${l.oxygenOk && l.stretcherOk && l.firstAidOk ? 'badge-success' : 'badge-warning'}`}>
                        {l.oxygenOk && l.stretcherOk && l.firstAidOk ? 'All Gear OK' : 'Check Gear'}
                      </span>
                    </td>
                    <td><span className={`badge ${l.status === 'Completed' || l.status === 'Ready / Standby' ? 'badge-success' : 'badge-danger'}`}>{l.status}</span></td>
                    <td className="row">
                      <button type="button" className="btn btn-sm" onClick={() => toggleCompleted(l.id)}><CheckCircle2 size={13} /></button>
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, ambulanceLogs: (prev.ambulanceLogs || []).filter((x) => x.id !== l.id) }), 'Deleted')}><Trash2 size={13} /></button>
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
