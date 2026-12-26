import React, { useState } from 'react';
import {
  Building2,
  Utensils,
  Bus,
  Ambulance,
  ShieldAlert,
  Plus,
  Trash2,
  Calendar,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import {
  useCampusStore,
  getFacilityOptions,
  getStudentMessStatusForSlot,
  PageHeader,
  EmptyState,
} from '@campus/shared-core';

export default function CampusServices() {
  const { db, updateDb, currentUser, showToast } = useCampusStore();
  const facOpts = getFacilityOptions(db);
  const student = db.students.find((s) => s.usn === currentUser.refId);

  const todayStr = new Date().toISOString().slice(0, 10);
  const tomorrowStr = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  // 1. Hostel Holiday Leave Request Form (Hostellers Only)
  const [leaveForm, setLeaveForm] = useState({
    leaveType: facOpts.holidayLeaveTypes[0] || 'Festival / Holiday Leave',
    fromDate: todayStr,
    fromTime: '17:00',
    toDate: tomorrowStr,
    returnTime: '19:00',
    destination: '',
    emergencyContact: student?.parentPhone || '',
    reason: '',
    autoSkipMess: Boolean(student?.requiresMess),
  });

  // 2. Daily Mess Attendance (Coming / Not Coming) Date & Note
  const [messDate, setMessDate] = useState(todayStr);
  const [messNote, setMessNote] = useState('');

  // 3. Existing Meal Requirement (Opt-Out / Special Diet / Guest Meal) Form
  const [reqForm, setReqForm] = useState({
    date: todayStr,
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

  const myHolidayLeaves = (db.hostelHolidayLeaves || []).filter((l) => l.usn === student.usn);
  const myMessMenus = (db.messMenuPlans || []).filter((m) => !student.messUnit || m.messUnit === student.messUnit).slice(0, 8);
  const myMessReqs = (db.messRequirements || []).filter((r) => r.memberRefId === student.usn);

  const activeRules = (db.facilityRules || []).filter((r) => {
    if (r.isActive === false) return false;
    const d = (r.domain || '').toLowerCase();
    if (student.requiresHostel && d.includes('hostel')) return true;
    if (student.requiresMess && d.includes('mess')) return true;
    if (student.requiresBus && (d.includes('bus') || d.includes('transport'))) return true;
    return false;
  });

  // Submit Hostel Holiday Leave Request (Reflected in Hostel Desk + Master Portal + Mess Desk if autoSkipMess)
  const submitHolidayLeave = (e) => {
    e.preventDefault();
    if (!leaveForm.fromDate || !leaveForm.toDate || !leaveForm.reason.trim()) return;
    if (leaveForm.toDate < leaveForm.fromDate) {
      showToast('Return date must be on or after departure date.', 'error');
      return;
    }
    const entry = {
      id: `HHL-${Date.now().toString().slice(-4)}`,
      usn: student.usn,
      studentIdNumber: student.idNumber || student.usn,
      studentName: student.name,
      dept: student.dept || '',
      semester: student.semester || '',
      phone: student.phone || '',
      parentPhone: student.parentPhone || '',
      hostelBlock: student.hostelBlock || 'Unassigned Block',
      hostelRoomNo: student.hostelRoomNo || '',
      messUnit: student.messUnit || facOpts.messUnits[0] || '',
      ...leaveForm,
      autoSkipMess: Boolean(student.requiresMess && leaveForm.autoSkipMess),
      destination: leaveForm.destination.trim(),
      reason: leaveForm.reason.trim(),
      status: 'Pending Hostel',
      checkoutStatus: 'Not Left',
      hostelRemarks: '',
      masterRemarks: '',
      createdAt: new Date().toLocaleString(),
    };
    updateDb((prev) => ({
      ...prev,
      hostelHolidayLeaves: [entry, ...(prev.hostelHolidayLeaves || [])],
    }), `Hostel Holiday Leave ${entry.id} sent to Hostel Warden & Master Portal!`);
    setLeaveForm((p) => ({ ...p, destination: '', reason: '' }));
  };

  // Set Daily Mess Coming / Not Coming (per Meal Slot or Full Day 'ALL')
  const setMessComingStatus = (mealSlot, attending) => {
    updateDb((prev) => {
      const existing = prev.messAttendance || [];
      const filtered = mealSlot === 'ALL'
        ? existing.filter((a) => !(a.memberRefId === student.usn && a.date === messDate))
        : existing.filter((a) => !(a.memberRefId === student.usn && a.date === messDate && a.mealSlot === mealSlot));
      const rec = {
        id: `MATT-${Date.now().toString().slice(-5)}`,
        date: messDate,
        mealSlot,
        memberRefId: student.usn,
        memberIdDisplay: student.idNumber || student.usn,
        memberName: student.name,
        messUnit: student.messUnit || facOpts.messUnits[0] || 'Main Campus Mess',
        mealPreference: student.mealPreference || 'Pure Veg',
        attending: Boolean(attending),
        notes: messNote.trim(),
        updatedAt: new Date().toLocaleString(),
      };
      return {
        ...prev,
        messAttendance: [rec, ...filtered],
      };
    }, `${mealSlot === 'ALL' ? 'Full Day' : mealSlot} (${messDate}) marked ${attending ? 'COMING' : 'NOT COMING'} — synced to Mess & Master!`);
  };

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

  const leaveStatusBadge = (st = '') => {
    if (/approved/i.test(st)) return 'badge-success';
    if (/rejected/i.test(st)) return 'badge-danger';
    return 'badge-warning';
  };

  return (
    <div className="stack">
      <PageHeader
        title="Hostel, Mess, College Bus &amp; Emergency Services"
        subtitle="Hostel allotments & Holiday Leave requests, Daily Mess Coming/Not Coming confirmation, College Bus details & Master rules."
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

      {/* ==================== HOSTEL HOLIDAY LEAVE REQUEST (HOSTELLERS) ==================== */}
      {student.requiresHostel && (
        <div className="card stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="row">
              <Calendar size={17} color="var(--accent)" />
              <div>
                <div className="card-title">Hosteller Holiday / Home Leave Request</div>
                <div className="card-sub">Request permission to leave hostel for holidays or home visits — reflects live in Hostel Warden Desk &amp; Master Portal.</div>
              </div>
            </div>
            <span className="badge badge-info">{student.hostelBlock} {student.hostelRoomNo ? `• ${student.hostelRoomNo}` : ''}</span>
          </div>

          <form className="stack" onSubmit={submitHolidayLeave}>
            <div className="grid-4">
              <div className="field">
                <label>Holiday / Leave Type</label>
                <select className="select" value={leaveForm.leaveType} onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}>
                  {facOpts.holidayLeaveTypes.map((lt) => <option key={lt} value={lt}>{lt}</option>)}
                </select>
              </div>
              <div className="field"><label>From Date *</label><input type="date" className="input" value={leaveForm.fromDate} onChange={(e) => setLeaveForm({ ...leaveForm, fromDate: e.target.value })} required /></div>
              <div className="field"><label>Departure Time</label><input type="time" className="input" value={leaveForm.fromTime} onChange={(e) => setLeaveForm({ ...leaveForm, fromTime: e.target.value })} /></div>
              <div className="field"><label>To / Return Date *</label><input type="date" className="input" value={leaveForm.toDate} onChange={(e) => setLeaveForm({ ...leaveForm, toDate: e.target.value })} required /></div>
              <div className="field"><label>Expected Return Time</label><input type="time" className="input" value={leaveForm.returnTime} onChange={(e) => setLeaveForm({ ...leaveForm, returnTime: e.target.value })} /></div>
              <div className="field"><label>Going Place / Destination *</label><input className="input" placeholder="e.g. Hometown — Belagavi / Family Home" value={leaveForm.destination} onChange={(e) => setLeaveForm({ ...leaveForm, destination: e.target.value })} required /></div>
              <div className="field"><label>Parent / Guardian Phone *</label><input className="input" placeholder="+91 ..." value={leaveForm.emergencyContact} onChange={(e) => setLeaveForm({ ...leaveForm, emergencyContact: e.target.value })} required /></div>
              <div className="field"><label>Reason / Holiday Details *</label><input className="input" placeholder="e.g. Festival Holiday / Weekend Visit" value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} required /></div>
            </div>

            <div className="row" style={{ justifyContent: 'space-between' }}>
              {student.requiresMess ? (
                <label className="row" style={{ cursor: 'pointer', fontSize: 13 }}>
                  <input type="checkbox" checked={leaveForm.autoSkipMess} onChange={(e) => setLeaveForm({ ...leaveForm, autoSkipMess: e.target.checked })} />
                  <span>Automatically mark me <strong>NOT COMING to Mess</strong> during these holiday dates (updates Mess Desk headcount)</span>
                </label>
              ) : <span />}
              <button type="submit" className="btn btn-primary"><Plus size={14} /> Submit Hostel Holiday Leave</button>
            </div>
          </form>

          {myHolidayLeaves.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Leave Type &amp; Dates</th>
                    <th>Destination &amp; Reason</th>
                    <th>Mess Auto-Skip</th>
                    <th>Approval Status &amp; Remarks</th>
                    <th>Gate Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {myHolidayLeaves.map((lv) => (
                    <tr key={lv.id}>
                      <td>
                        <strong>{lv.leaveType}</strong>
                        <div className="card-sub">{lv.fromDate} ({lv.fromTime}) &rarr; {lv.toDate} ({lv.returnTime})</div>
                      </td>
                      <td>
                        <strong>{lv.destination || '—'}</strong>
                        <div className="card-sub">{lv.reason}</div>
                      </td>
                      <td>
                        {lv.autoSkipMess
                          ? <span className="badge badge-warning">Mess Skipped</span>
                          : <span className="card-sub">No</span>}
                      </td>
                      <td>
                        <span className={`badge ${leaveStatusBadge(lv.status)}`}>{lv.status}</span>
                        {lv.hostelRemarks && <div className="card-sub">Hostel: {lv.hostelRemarks}</div>}
                        {lv.masterRemarks && <div className="card-sub">Master: {lv.masterRemarks}</div>}
                      </td>
                      <td><span className="badge badge-info">{lv.checkoutStatus || 'Not Left'}</span></td>
                      <td>
                        {lv.status === 'Pending Hostel' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => updateDb((prev) => ({ ...prev, hostelHolidayLeaves: (prev.hostelHolidayLeaves || []).filter((x) => x.id !== lv.id) }), 'Holiday leave cancelled')}
                          >
                            <Trash2 size={12} /> Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== MESS COMING / NOT COMING CONFIRMATION + REQUIREMENTS ==================== */}
      {student.requiresMess && (
        <div className="stack">
          {/* DAILY MESS COMING / NOT COMING CARD */}
          <div className="card stack">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div className="row">
                <Utensils size={17} color="var(--accent)" />
                <div>
                  <div className="card-title">Daily Mess Confirmation — Will You Come for Mess?</div>
                  <div className="card-sub">Inform the Mess Desk whether you are Coming or Not Coming for each meal slot — reflects immediately in Mess Desk &amp; Master Portal.</div>
                </div>
              </div>
              <div className="row">
                <button type="button" className={`btn btn-sm ${messDate === todayStr ? 'btn-primary' : ''}`} onClick={() => setMessDate(todayStr)}>Today</button>
                <button type="button" className={`btn btn-sm ${messDate === tomorrowStr ? 'btn-primary' : ''}`} onClick={() => setMessDate(tomorrowStr)}>Tomorrow</button>
                <input type="date" className="input" style={{ width: 160 }} value={messDate} onChange={(e) => setMessDate(e.target.value)} />
              </div>
            </div>

            <div className="row" style={{ justifyContent: 'space-between', padding: '10px 12px', borderRadius: 5, background: 'var(--surface-elevated)', border: '1px solid var(--border)' }}>
              <div className="row" style={{ flex: 1, minWidth: 220 }}>
                <strong style={{ fontSize: 13 }}>Quick Full-Day ({messDate}):</strong>
                <input className="input" style={{ maxWidth: 280 }} placeholder="Optional note (e.g. Going out / Fasting)" value={messNote} onChange={(e) => setMessNote(e.target.value)} />
              </div>
              <div className="row">
                <button type="button" className="btn btn-sm btn-success" onClick={() => setMessComingStatus('ALL', true)}>
                  <CheckCircle2 size={13} /> Coming All Meals (Yes)
                </button>
                <button type="button" className="btn btn-sm btn-danger" onClick={() => setMessComingStatus('ALL', false)}>
                  <XCircle size={13} /> Not Coming All Day (No)
                </button>
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Meal Slot ({messDate})</th>
                    <th>Your Current Status</th>
                    <th>Confirm Coming / Not Coming</th>
                  </tr>
                </thead>
                <tbody>
                  {facOpts.mealSlots.map((slot) => {
                    const st = getStudentMessStatusForSlot(db, student.usn, messDate, slot);
                    return (
                      <tr key={slot}>
                        <td><strong>{slot}</strong></td>
                        <td>
                          <span className={`badge ${st.attending ? 'badge-success' : 'badge-danger'}`}>
                            {st.attending ? 'Coming' : 'Not Coming'}
                          </span>
                          <span className="card-sub" style={{ marginLeft: 8 }}>{st.source}{st.notes ? ` • ${st.notes}` : ''}</span>
                        </td>
                        <td>
                          <div className="status-bar" style={{ maxWidth: 240 }}>
                            <button
                              type="button"
                              className={`status-bar-btn ${st.attending ? 'active-on' : ''}`}
                              style={{ padding: '5px 8px', fontSize: 12 }}
                              onClick={() => setMessComingStatus(slot, true)}
                            >
                              <CheckCircle2 size={12} /> Coming (Yes)
                            </button>
                            <button
                              type="button"
                              className={`status-bar-btn ${!st.attending ? 'active-off' : ''}`}
                              style={{ padding: '5px 8px', fontSize: 12 }}
                              onClick={() => setMessComingStatus(slot, false)}
                            >
                              <XCircle size={12} /> Not Coming (No)
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* EXISTING MEAL REQUIREMENT (SPECIAL DIET / GUEST MEAL / OPT-OUT) + PUBLISHED MENU */}
          <div className="grid-2">
            <form className="card stack" onSubmit={submitMessRequirement}>
              <div className="card-title">Special Diet / Guest Meal / Specific Opt-Out Request</div>
              <div className="card-sub">Submit special dietary needs (e.g. sick diet / khichdi) or guest meal requests to the Mess Desk.</div>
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
              <input className="input" placeholder="Optional note (e.g. Light khichdi needed / Parent visiting)..." value={reqForm.notes} onChange={(e) => setReqForm({ ...reqForm, notes: e.target.value })} />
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

      {/* DEPARTMENT COLLEGE BUILDINGS, CLASSROOMS & LABS */}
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
