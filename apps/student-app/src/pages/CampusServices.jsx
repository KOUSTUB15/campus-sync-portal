import React, { useState } from 'react';
import { Building2, Utensils, Bus, Ambulance, ShieldAlert, Plus, Trash2 } from 'lucide-react';
import { useCampusStore, getFacilityOptions, PageHeader, EmptyState } from '@campus/shared-core';

export default function CampusServices() {
  const { db, updateDb, currentUser } = useCampusStore();
  const facOpts = getFacilityOptions(db);
  const student = db.students.find((s) => s.usn === currentUser.refId);

  const [reqForm, setReqForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    mealSlot: facOpts.mealSlots[0] || 'Breakfast',
    requestType: 'Skip / Opt-Out',
    preference: student?.mealPreference || facOpts.mealPreferences[0] || 'Pure Veg',
    notes: '',
  });

  if (!student) return null;

  const myDeptBuildings = (db.collegeBuildings || []).filter(
    (b) => !(b.departments || []).length || (b.departments || []).includes(student.dept)
  );
  const myAllottedVehicle = (db.vehicles || []).find(
    (v) =>
      (student.busVehicle && (`${v.vehicleCode} (${v.regNo})` === student.busVehicle || v.vehicleCode === student.busVehicle)) ||
      (student.busRoute && v.assignedRoute === student.busRoute)
  );
  const myHostelRoomInfo = (db.hostelRooms || []).find(
    (r) => r.hostelName === student.hostelBlock && (r.roomNo || '').toUpperCase() === (student.hostelRoomNo || '').toUpperCase()
  );
  const myMessHallInfo = (db.messHalls || []).find((m) => m.name === student.messUnit);

  const myWardens = (db.collegeWorkers || []).filter(
    (w) =>
      (w.roles || [w.role]).some((r) => /hostel/i.test(r || '')) &&
      (!w.assignedHostelBlock || !student.hostelBlock || w.assignedHostelBlock === student.hostelBlock)
  );

  const myBusDrivers = (db.collegeWorkers || []).filter(
    (w) =>
      (w.roles || [w.role]).some((r) => /bus/i.test(r || '')) &&
      (!w.assignedBusRoute || !student.busRoute || w.assignedBusRoute === student.busRoute)
  );

  const ambulanceDrivers = (db.collegeWorkers || []).filter(
    (w) => (w.roles || [w.role]).some((r) => /ambulance/i.test(r || ''))
  );

  const myMessMenus = (db.messMenuPlans || []).filter(
    (m) => !student.messUnit || m.messUnit === student.messUnit
  ).slice(0, 8);

  const myMessReqs = (db.messRequirements || []).filter(
    (r) => r.memberRefId === student.usn
  );

  const activeRules = (db.facilityRules || []).filter((r) => {
    if (r.isActive === false) return false;
    const d = (r.domain || '').toLowerCase();
    if (student.requiresHostel && d.includes('hostel')) return true;
    if (student.requiresMess && d.includes('mess')) return true;
    if (student.requiresBus && (d.includes('bus') || d.includes('transport'))) return true;
    return false;
  });

  const submitMessRequirement = (e) => {
    e.preventDefault();
    const entry = {
      id: `MREQ-${Date.now().toString().slice(-4)}`,
      date: reqForm.date,
      messUnit: student.messUnit || facOpts.messUnits[0] || 'Main Campus Mess',
      mealSlot: reqForm.mealSlot,
      requestType: reqForm.requestType,
      memberRefId: student.usn,
      memberName: `${student.name} (${student.idNumber || student.usn})`,
      countDelta: 1,
      preference: reqForm.preference,
      notes: reqForm.notes.trim(),
      status: 'Confirmed',
      loggedBy: student.name,
    };
    updateDb((prev) => ({
      ...prev,
      messRequirements: [entry, ...(prev.messRequirements || [])],
    }), `Sent ${reqForm.requestType} to Mess Desk!`);
    setReqForm((p) => ({ ...p, notes: '' }));
  };

  return (
    <div className="stack">
      <PageHeader
        title="Hostel, Mess, College Bus &amp; Emergency Services"
        subtitle="Your campus facility allotments from Admission, live requirement-based Mess meal requests, assigned wardens/drivers &amp; Master rules."
      />

      <div className="grid-3">
        {/* HOSTEL CARD */}
        <div className="card stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="row"><Building2 size={17} color="var(--accent)" /><span className="card-title">Hostel Allotment</span></div>
            <span className={`badge ${student.requiresHostel ? 'badge-success' : ''}`}>{student.requiresHostel ? 'Allotted' : 'Not Opted'}</span>
          </div>
          {student.requiresHostel ? (
            <div className="stack" style={{ gap: 6, fontSize: 13 }}>
              <div><strong>Block:</strong> {student.hostelBlock || 'Assigned by Warden'}</div>
              <div><strong>Room Type:</strong> {student.hostelRoomType || '—'}</div>
              <div><strong>Room / Bed No.:</strong> <code>{student.hostelRoomNo || 'Pending room assignment'}</code> {myHostelRoomInfo ? `(${myHostelRoomInfo.floor} • ${myHostelRoomInfo.capacity} beds)` : ''}</div>
              {myHostelRoomInfo?.amenities && <div className="card-sub">Room Amenities: {myHostelRoomInfo.amenities}</div>}
              {myWardens.length > 0 && (
                <div className="card-sub">
                  <strong>Warden / Hostel Staff:</strong> {myWardens.map((w) => `${w.name} (${w.phone})`).join(', ')}
                </div>
              )}
            </div>
          ) : (
            <div className="card-sub">You did not opt for Hostel access during admission. Contact Master/College Office to enable it.</div>
          )}
        </div>

        {/* MESS CARD */}
        <div className="card stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="row"><Utensils size={17} color="var(--accent)" /><span className="card-title">Mess Allotment</span></div>
            <span className={`badge ${student.requiresMess ? 'badge-success' : ''}`}>{student.requiresMess ? 'Allotted' : 'Not Opted'}</span>
          </div>
          {student.requiresMess ? (
            <div className="stack" style={{ gap: 6, fontSize: 13 }}>
              <div><strong>Mess Unit:</strong> {student.messUnit || 'Main Campus Mess'}</div>
              <div><strong>Plan:</strong> {student.messPlan || 'Full Meal Plan'}</div>
              <div><strong>Diet Preference:</strong> <span className="badge badge-info">{student.mealPreference || 'Pure Veg'}</span></div>
              {myMessHallInfo && <div className="card-sub">{myMessHallInfo.buildingLocation || 'Campus'} • Timings: {myMessHallInfo.timings}</div>}
              {student.messDietaryNotes && <div className="card-sub"><strong>Notes:</strong> {student.messDietaryNotes}</div>}
            </div>
          ) : (
            <div className="card-sub">You did not opt for Mess access during admission. Contact Master/College Office to enable it.</div>
          )}
        </div>

        {/* COLLEGE BUS CARD */}
        <div className="card stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="row"><Bus size={17} color="var(--accent)" /><span className="card-title">College Bus Allotment</span></div>
            <span className={`badge ${student.requiresBus ? 'badge-success' : ''}`}>{student.requiresBus ? 'Allotted' : 'Not Opted'}</span>
          </div>
          {student.requiresBus ? (
            <div className="stack" style={{ gap: 6, fontSize: 13 }}>
              <div><strong>Route:</strong> {student.busRoute || '—'}</div>
              <div><strong>Vehicle No.:</strong> <code>{student.busVehicle || '—'}</code></div>
              <div><strong>Boarding Stop:</strong> {student.busStop || '—'}</div>
              <div><strong>Bus Pass No.:</strong> <code>{student.busPassNo || 'Standard Pass'}</code></div>
              {myAllottedVehicle && <div className="card-sub">Fleet: <strong>{myAllottedVehicle.regNo}</strong> ({myAllottedVehicle.makeModel || myAllottedVehicle.vehicleType}) • Status: <span className="badge badge-success">{myAllottedVehicle.status}</span></div>}
              {myBusDrivers.length > 0 && (
                <div className="card-sub">
                  <strong>Driver:</strong> {myBusDrivers.map((d) => `${d.name} (${d.phone})`).join(', ')}
                </div>
              )}
            </div>
          ) : (
            <div className="card-sub">You did not opt for College Bus access during admission. Contact Master/College Office to enable it.</div>
          )}
        </div>
      </div>

      {/* REQUIREMENT-BASED MESS INTERACTION (ONLY WHEN MESS IS ALLOTTED) */}
      {student.requiresMess && (
        <div className="grid-2">
          <form className="card stack" onSubmit={submitMessRequirement}>
            <div className="card-title">Update My Mess Meal Requirement (Opt-Out / Special Diet)</div>
            <div className="card-sub">Our campus mess operates strictly on live requirement. Inform the Mess Desk whenever you skip a meal or need a medical/special diet.</div>
            <div className="grid-2">
              <div className="field"><label>Date</label><input type="date" className="input" value={reqForm.date} onChange={(e) => setReqForm({ ...reqForm, date: e.target.value })} required /></div>
              <div className="field">
                <label>Meal Slot</label>
                <select className="select" value={reqForm.mealSlot} onChange={(e) => setReqForm({ ...reqForm, mealSlot: e.target.value })}>
                  {facOpts.mealSlots.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Request Type</label>
                <select className="select" value={reqForm.requestType} onChange={(e) => setReqForm({ ...reqForm, requestType: e.target.value })}>
                  <option>Skip / Opt-Out</option>
                  <option>Special / Medical Diet</option>
                  <option>Guest Meal</option>
                </select>
              </div>
              <div className="field">
                <label>Meal Preference</label>
                <select className="select" value={reqForm.preference} onChange={(e) => setReqForm({ ...reqForm, preference: e.target.value })}>
                  {facOpts.mealPreferences.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            </div>
            <input className="input" placeholder="Optional note (e.g. Going home for weekend / Light khichdi needed)..." value={reqForm.notes} onChange={(e) => setReqForm({ ...reqForm, notes: e.target.value })} />
            <div><button type="submit" className="btn btn-primary"><Plus size={14} /> Send to Mess Desk</button></div>

            {myMessReqs.length > 0 && (
              <div className="table-wrap" style={{ marginTop: 8 }}>
                <table>
                  <thead><tr><th>Date &amp; Slot</th><th>Type</th><th>Notes</th><th>Action</th></tr></thead>
                  <tbody>
                    {myMessReqs.map((r) => (
                      <tr key={r.id}>
                        <td>{r.date}<div className="card-sub">{r.mealSlot}</div></td>
                        <td><span className="badge badge-info">{r.requestType}</span></td>
                        <td>{r.notes || r.preference}</td>
                        <td><button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, messRequirements: (prev.messRequirements || []).filter((x) => x.id !== r.id) }), 'Cancelled')}><Trash2 size={12} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </form>

          <div className="card stack">
            <div className="card-title">Published Mess Menu ({student.messUnit || 'Campus Mess'})</div>
            {myMessMenus.length === 0 ? (
              <EmptyState title="No Menu Published Yet" message="Daily menus posted by Mess Staff in College Worker Portal appear here." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Date &amp; Slot</th><th>Menu Items</th><th>Planned Servings</th></tr></thead>
                  <tbody>
                    {myMessMenus.map((m) => (
                      <tr key={m.id}>
                        <td><strong>{m.date}</strong><div className="card-sub">{m.mealSlot}</div></td>
                        <td>{m.menuItems}{m.notes && <div className="card-sub">{m.notes}</div>}</td>
                        <td><span className="badge badge-success">{m.plannedCount}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MASTER RULES & EMERGENCY AMBULANCE CONTACTS */}
      <div className="grid-2">
        <div className="card stack">
          <div className="row"><ShieldAlert size={16} color="var(--accent)" /><span className="card-title">Hostel, Mess &amp; Bus Rules (Master Portal)</span></div>
          {activeRules.length === 0 ? (
            <div className="card-sub">No active facility rules for your allotted services yet.</div>
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              {activeRules.map((rule) => (
                <div key={rule.id} className="emp-section stack" style={{ gap: 4 }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <strong>{rule.title}</strong>
                    <span className="badge badge-info">{rule.domain}</span>
                  </div>
                  <div className="card-sub">{rule.description}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card stack">
          <div className="row"><Ambulance size={16} color="var(--danger)" /><span className="card-title">24x7 Campus Ambulance &amp; Emergency Contacts</span></div>
          {ambulanceDrivers.length === 0 ? (
            <div className="card-sub">No ambulance drivers registered yet. Contact Master/College Office in emergencies.</div>
          ) : (
            <div className="stack" style={{ gap: 8 }}>
              {ambulanceDrivers.map((d) => (
                <div key={d.id} className="emp-section row" style={{ justifyContent: 'space-between' }}>
                  <div>
                    <strong>{d.name}</strong> <span className="badge badge-danger">{d.assignedAmbulanceNo || 'Campus Ambulance'}</span>
                    <div className="card-sub">Shift: {d.workerShift || '24x7 On-Call'}</div>
                  </div>
                  <strong>{d.phone}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* DEPARTMENT COLLEGE BUILDINGS, CLASSROOMS & LABS (FROM MASTER PORTAL) */}
      {myDeptBuildings.length > 0 && (
        <div className="card stack">
          <div className="row"><Building2 size={16} color="var(--accent)" /><span className="card-title">My Department College Buildings, Classrooms &amp; Labs</span></div>
          <div className="grid-2">
            {myDeptBuildings.map((b) => {
              const rooms = (db.buildingRooms || []).filter((r) => r.buildingId === b.id);
              return (
                <div key={b.id} className="infra-card">
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <strong>{b.name} ({b.code})</strong>
                    <span className="badge badge-info">{b.buildingType}</span>
                  </div>
                  <div className="card-sub">Floors: {b.floors} • In-Charge: {b.inchargeName || '—'}</div>
                  {rooms.length > 0 && (
                    <div className="row" style={{ gap: 5 }}>
                      {rooms.map((sp) => (
                        <span key={sp.id} className="room-chip">
                          <strong>{sp.roomNo}</strong> {sp.name} ({sp.floor})
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
