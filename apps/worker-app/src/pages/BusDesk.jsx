import React, { useState, useMemo } from 'react';
import { Bus, Users, MapPin, ShieldAlert, Plus, Trash2, CheckCircle2, Wrench } from 'lucide-react';
import {
  useCampusStore,
  getFacilityOptions,
  PageHeader,
  StatCard,
  EmptyState,
} from '@campus/shared-core';

export default function BusDesk({ worker }) {
  const { db, updateDb, currentUser } = useCampusStore();
  const facOpts = getFacilityOptions(db);
  const workerRoles = worker?.roles?.length ? worker.roles : [currentUser?.subRole || 'College Bus Driver'];

  const [routeFilter, setRouteFilter] = useState(worker?.assignedBusRoute || '');
  const [maintForm, setMaintForm] = useState({ vehicleId: '', maintenanceType: facOpts.maintenanceTypes[0] || 'Routine Service', odometerKm: '', notes: '' });
  const managedBuses = (db.vehicles || []).filter((v) => !/ambulance/i.test(v.vehicleType || ''));
  const reportBusMaintenance = (e) => {
    e.preventDefault();
    const veh = managedBuses.find((v) => v.id === maintForm.vehicleId);
    if (!veh) return;
    const entry = {
      id: `VM-${Date.now().toString().slice(-4)}`,
      vehicleId: veh.id,
      vehicleCode: veh.vehicleCode,
      vehicleRegNo: veh.regNo,
      vehicleType: veh.vehicleType,
      date: new Date().toISOString().slice(0, 10),
      maintenanceType: maintForm.maintenanceType,
      vendorName: 'Driver Reported',
      cost: 0,
      odometerKm: maintForm.odometerKm || veh.odometerKm || '',
      nextServiceDueDate: '',
      status: 'Scheduled',
      notes: maintForm.notes.trim(),
      loggedBy: `${currentUser.name} (Bus Driver)`,
    };
    updateDb((prev) => ({
      ...prev,
      vehicleMaintenance: [entry, ...(prev.vehicleMaintenance || [])],
    }), `Maintenance report sent to Master Portal for ${veh.vehicleCode}!`);
    setMaintForm((p) => ({ ...p, odometerKm: '', notes: '' }));
  };
  const [tripForm, setTripForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    route: worker?.assignedBusRoute || facOpts.busRoutes[0] || '',
    vehicleNo: worker?.assignedVehicleNo || facOpts.busVehicles[0] || '',
    tripType: 'Morning Pickup',
    departureTime: '07:45',
    arrivalTime: '08:45',
    passengerCount: '',
    odometerKm: '',
    safetyChecked: true,
    notes: '',
  });

  const passengers = useMemo(() => {
    const all = [
      ...(db.students || []).filter((s) => s.requiresBus).map((s) => ({
        kind: 'Student',
        refId: s.usn,
        idDisplay: s.idNumber || s.usn,
        name: s.name,
        dept: `${s.dept || '—'} • ${s.semester || ''}`,
        busRoute: s.busRoute || 'Unassigned Route',
        busVehicle: s.busVehicle || '—',
        busStop: s.busStop || '—',
        busPassNo: s.busPassNo || '—',
        phone: s.phone || '—',
      })),
      ...(db.teachers || []).filter((t) => t.requiresBus).map((t) => ({
        kind: 'Teacher',
        refId: t.id,
        idDisplay: t.idNumber || t.id,
        name: t.name,
        dept: t.dept || 'Faculty',
        busRoute: t.busRoute || 'Unassigned Route',
        busVehicle: t.busVehicle || '—',
        busStop: t.busStop || '—',
        busPassNo: 'STAFF-PASS',
        phone: t.phone || '—',
      })),
      ...(db.officeWorkers || []).filter((w) => w.requiresBus).map((w) => ({
        kind: 'Staff',
        refId: w.id,
        idDisplay: w.idNumber || w.id,
        name: w.name,
        dept: w.role || 'Office',
        busRoute: w.busRoute || 'Unassigned Route',
        busVehicle: w.busVehicle || '—',
        busStop: w.busStop || '—',
        busPassNo: 'STAFF-PASS',
        phone: w.phone || '—',
      })),
    ];
    return routeFilter ? all.filter((p) => p.busRoute === routeFilter) : all;
  }, [db.students, db.teachers, db.officeWorkers, routeFilter]);

  const stopCounts = useMemo(() => {
    const map = {};
    passengers.forEach((p) => {
      map[p.busStop] = (map[p.busStop] || 0) + 1;
    });
    return Object.entries(map);
  }, [passengers]);

  const busRules = (db.facilityRules || []).filter(
    (r) => r.isActive !== false && (/bus|driver|transport/i.test(r.domain || '') || (r.applicableRoles || []).some((ar) => workerRoles.includes(ar)))
  );

  const addTrip = (e) => {
    e.preventDefault();
    const entry = {
      id: `TRIP-${Date.now().toString().slice(-4)}`,
      ...tripForm,
      passengerCount: tripForm.passengerCount !== '' ? Number(tripForm.passengerCount) : passengers.length,
      driverId: worker?.id || currentUser.refId,
      driverName: currentUser.name,
      loggedAt: new Date().toLocaleString(),
    };
    updateDb((prev) => ({
      ...prev,
      busTripLogs: [entry, ...(prev.busTripLogs || [])],
    }), 'College Bus trip logged!');
    setTripForm((p) => ({ ...p, passengerCount: '', odometerKm: '', notes: '' }));
  };

  const tripLogs = (db.busTripLogs || []).filter((l) => !routeFilter || l.route === routeFilter);

  return (
    <div className="stack">
      <PageHeader
        title="College Bus Driver Desk"
        subtitle={`Assigned Route: ${worker?.assignedBusRoute || 'All Routes'} • Vehicle: ${worker?.assignedVehicleNo || 'Unassigned'} • License: ${worker?.drivingLicenseNo || '—'}`}
        actions={
          <select className="select" style={{ width: 220 }} value={routeFilter} onChange={(e) => setRouteFilter(e.target.value)}>
            <option value="">All Bus Routes</option>
            {facOpts.busRoutes.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        }
      />

      <div className="grid-4">
        <StatCard label="Bus Pass Holders" value={passengers.length} hint={routeFilter || 'All Routes'} icon={Users} />
        <StatCard label="Boarding Stops" value={stopCounts.length} icon={MapPin} />
        <StatCard label="Trips Logged" value={tripLogs.length} icon={Bus} tone="success" />
        <StatCard label="Driver Rules" value={busRules.length} hint="Decided by Master" icon={ShieldAlert} />
      </div>

      {/* MASTER-DEFINED COLLEGE BUS DRIVER RULES */}
      <div className="card stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row"><ShieldAlert size={16} color="var(--accent)" /><span className="card-title">College Bus Driver Rules &amp; Safety Policies (Decided by Master Portal)</span></div>
          {worker?.customRulesNote && <span className="badge badge-warning">Master Note: {worker.customRulesNote}</span>}
        </div>
        {busRules.length === 0 ? (
          <div className="card-sub">No custom bus driver rules published in Master Portal yet.</div>
        ) : (
          <div className="grid-2">
            {busRules.map((rule) => (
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

      
      {/* MANAGED BUS FLEET & DRIVER MAINTENANCE REPORT (SYNCED WITH MASTER PORTAL) */}
      {managedBuses.length > 0 && (
        <div className="card stack">
          <div className="row"><Wrench size={16} color="var(--accent)" /><span className="card-title">Assigned Fleet Vehicles &amp; Maintenance Report (Master Synced)</span></div>
          <div className="grid-2">
            {managedBuses.map((v) => (
              <div key={v.id} className="infra-card">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div><strong>{v.vehicleCode}</strong> <code>{v.regNo}</code> <span className="badge badge-info">{v.vehicleType}</span></div>
                  <span className={`badge ${v.status === 'Active' ? 'badge-success' : 'badge-warning'}`}>{v.status}</span>
                </div>
                <div className="card-sub">
                  {v.makeModel || 'Bus'} • {v.capacity} seats • Route: {v.assignedRoute || '—'} • Driver: {v.assignedDriverName || '—'}
                </div>
                <div className="card-sub">
                  Insurance: {v.insuranceExpiry || '—'} • Fitness: {v.fitnessExpiry || '—'} • Next Service: {v.nextServiceDate || '—'}
                </div>
              </div>
            ))}
          </div>
          <form className="grid-4" onSubmit={reportBusMaintenance} style={{ paddingTop: 8, borderTop: '1px solid var(--border)' }}>
            <select className="select" value={maintForm.vehicleId} onChange={(e) => setMaintForm({ ...maintForm, vehicleId: e.target.value })} required>
              <option value="">Report Issue on Vehicle...</option>
              {managedBuses.map((v) => <option key={v.id} value={v.id}>{v.vehicleCode} ({v.regNo})</option>)}
            </select>
            <select className="select" value={maintForm.maintenanceType} onChange={(e) => setMaintForm({ ...maintForm, maintenanceType: e.target.value })}>
              {facOpts.maintenanceTypes.map((mt) => <option key={mt} value={mt}>{mt}</option>)}
            </select>
            <input className="input" placeholder="Issue details / Odometer..." value={maintForm.notes} onChange={(e) => setMaintForm({ ...maintForm, notes: e.target.value })} required />
            <button type="submit" className="btn btn-primary"><Wrench size={13} /> Report to Master</button>
          </form>
        </div>
      )}

      {/* LOG TRIP & SAFETY CHECK */}
      <form className="card stack" onSubmit={addTrip}>
        <div className="card-title">Log Daily Bus Trip &amp; Pre-Trip Safety Inspection</div>
        <div className="grid-4">
          <div className="field"><label>Date</label><input type="date" className="input" value={tripForm.date} onChange={(e) => setTripForm({ ...tripForm, date: e.target.value })} required /></div>
          <div className="field">
            <label>Bus Route</label>
            <select className="select" value={tripForm.route} onChange={(e) => setTripForm({ ...tripForm, route: e.target.value })}>
              {facOpts.busRoutes.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Vehicle No.</label>
            <select className="select" value={tripForm.vehicleNo} onChange={(e) => setTripForm({ ...tripForm, vehicleNo: e.target.value })}>
              {facOpts.busVehicles.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Trip Slot</label>
            <select className="select" value={tripForm.tripType} onChange={(e) => setTripForm({ ...tripForm, tripType: e.target.value })}>
              <option>Morning Pickup</option>
              <option>Afternoon Shift</option>
              <option>Evening Drop</option>
              <option>Special / Event Trip</option>
            </select>
          </div>
          <div className="field"><label>Departure Time</label><input type="time" className="input" value={tripForm.departureTime} onChange={(e) => setTripForm({ ...tripForm, departureTime: e.target.value })} /></div>
          <div className="field"><label>Arrival Time</label><input type="time" className="input" value={tripForm.arrivalTime} onChange={(e) => setTripForm({ ...tripForm, arrivalTime: e.target.value })} /></div>
          <div className="field"><label>Passengers Onboard</label><input type="number" className="input" placeholder={`Default ${passengers.length}`} value={tripForm.passengerCount} onChange={(e) => setTripForm({ ...tripForm, passengerCount: e.target.value })} /></div>
          <div className="field"><label>Odometer / Fuel Notes</label><input className="input" placeholder="e.g. 42,150 km • Fuel OK" value={tripForm.odometerKm} onChange={(e) => setTripForm({ ...tripForm, odometerKm: e.target.value })} /></div>
        </div>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <label className="row" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={tripForm.safetyChecked} onChange={(e) => setTripForm({ ...tripForm, safetyChecked: e.target.checked })} />
            <span>Pre-trip brakes, tires, first-aid kit, and fire extinguisher checked</span>
          </label>
          <div className="row" style={{ flex: 1, maxWidth: 420 }}>
            <input className="input" placeholder="Route / traffic / maintenance remarks..." value={tripForm.notes} onChange={(e) => setTripForm({ ...tripForm, notes: e.target.value })} />
            <button type="submit" className="btn btn-primary"><Plus size={14} /> Log Trip</button>
          </div>
        </div>
      </form>

      {/* PASSENGER ROSTER */}
      <div className="card stack">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <span className="card-title">Allotted Bus Passengers ({passengers.length})</span>
          <div className="row">
            {stopCounts.map(([stop, cnt]) => (
              <span key={stop} className="badge badge-info">{stop}: {cnt}</span>
            ))}
          </div>
        </div>
        {passengers.length === 0 ? (
          <EmptyState title="No Bus Passengers on Selected Route" message="Students who opt into College Bus access during Admission appear here automatically." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>ID &amp; Pass No.</th><th>Passenger</th><th>Route &amp; Bus</th><th>Boarding Stop</th><th>Contact</th></tr></thead>
              <tbody>
                {passengers.map((p) => (
                  <tr key={`${p.kind}-${p.refId}`}>
                    <td><code>{p.idDisplay}</code><div className="card-sub">Pass: {p.busPassNo}</div></td>
                    <td><strong>{p.name}</strong> <span className="badge">{p.kind}</span><div className="card-sub">{p.dept}</div></td>
                    <td>{p.busRoute}<div className="card-sub">{p.busVehicle}</div></td>
                    <td><span className="badge badge-info">{p.busStop}</span></td>
                    <td>{p.phone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* TRIP LOGS */}
      <div className="card stack">
        <div className="card-title">Trip History ({tripLogs.length})</div>
        {tripLogs.length === 0 ? (
          <EmptyState title="No Trips Logged Yet" message="Submit a bus trip log above." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date &amp; Trip</th><th>Route &amp; Vehicle</th><th>Timings</th><th>Onboard &amp; Safety</th><th>Driver &amp; Notes</th><th>Action</th></tr></thead>
              <tbody>
                {tripLogs.map((t) => (
                  <tr key={t.id}>
                    <td><strong>{t.tripType}</strong><div className="card-sub">{t.date}</div></td>
                    <td>{t.route}<div className="card-sub">{t.vehicleNo}</div></td>
                    <td>{t.departureTime} &rarr; {t.arrivalTime}</td>
                    <td>
                      <strong>{t.passengerCount} pax</strong>
                      <div>{t.safetyChecked ? <span className="badge badge-success"><CheckCircle2 size={11} /> Safety OK</span> : <span className="badge badge-warning">Pending Check</span>}</div>
                    </td>
                    <td>{t.driverName}<div className="card-sub">{t.odometerKm} {t.notes ? `• ${t.notes}` : ''}</div></td>
                    <td><button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, busTripLogs: (prev.busTripLogs || []).filter((x) => x.id !== t.id) }), 'Trip deleted')}><Trash2 size={13} /></button></td>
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
