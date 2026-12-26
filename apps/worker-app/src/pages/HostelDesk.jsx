import React, { useState, useMemo } from 'react';
import { Building2, Users, ClipboardCheck, ShieldAlert, Plus, CheckCircle2, Trash2, Calendar, XCircle } from 'lucide-react';
import {
  useCampusStore,
  getFacilityOptions,
  PageHeader,
  StatCard,
  EmptyState,
} from '@campus/shared-core';

export default function HostelDesk({ worker }) {
  const { db, updateDb, currentUser } = useCampusStore();
  const facOpts = getFacilityOptions(db);

  const workerRoles = worker?.roles?.length ? worker.roles : [currentUser?.subRole || 'Hostel Warden'];
  const isHostelHeadOrManager = workerRoles.some((r) => /head|manager/i.test(r));

  const [blockFilter, setBlockFilter] = useState(
    !isHostelHeadOrManager && worker?.assignedHostelBlock ? worker.assignedHostelBlock : ''
  );
  const [search, setSearch] = useState('');
  const [roomEdit, setRoomEdit] = useState({});
  const [leaveRemarks, setLeaveRemarks] = useState({});
  const [logForm, setLogForm] = useState({
    category: 'Night Roll Call',
    block: worker?.assignedHostelBlock || facOpts.hostelBlocks[0] || '',
    residentRef: '',
    date: new Date().toISOString().slice(0, 10),
    notes: '',
    status: 'Open',
  });

  // All hostel-allotted residents (students + teachers/office staff who opted into hostel)
  const residents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = [
      ...(db.students || [])
        .filter((s) => s.requiresHostel)
        .map((s) => ({
          kind: 'Student',
          refId: s.usn,
          idDisplay: s.idNumber || s.usn,
          name: s.name,
          dept: `${s.dept || '—'} • ${s.semester || ''}`,
          phone: s.phone || '—',
          parentPhone: s.parentPhone || '—',
          hostelBlock: s.hostelBlock || 'Unassigned Block',
          hostelRoomType: s.hostelRoomType || '—',
          hostelRoomNo: s.hostelRoomNo || '',
          requiresMess: Boolean(s.requiresMess),
          messUnit: s.messUnit || '',
        })),
      ...(db.teachers || [])
        .filter((t) => t.requiresHostel)
        .map((t) => ({
          kind: 'Teacher',
          refId: t.id,
          idDisplay: t.idNumber || t.id,
          name: t.name,
          dept: t.dept || 'Faculty',
          phone: t.phone || '—',
          parentPhone: '—',
          hostelBlock: t.hostelBlock || 'Unassigned Block',
          hostelRoomType: t.hostelRoomType || '—',
          hostelRoomNo: t.hostelRoomNo || '',
          requiresMess: Boolean(t.requiresMess),
          messUnit: t.messUnit || '',
        })),
      ...(db.officeWorkers || [])
        .filter((w) => w.requiresHostel)
        .map((w) => ({
          kind: 'Staff',
          refId: w.id,
          idDisplay: w.idNumber || w.id,
          name: w.name,
          dept: w.role || 'Office',
          phone: w.phone || '—',
          parentPhone: '—',
          hostelBlock: w.hostelBlock || 'Unassigned Block',
          hostelRoomType: w.hostelRoomType || '—',
          hostelRoomNo: w.hostelRoomNo || '',
          requiresMess: Boolean(w.requiresMess),
          messUnit: w.messUnit || '',
        })),
    ];

    return list.filter((r) => {
      if (blockFilter && r.hostelBlock !== blockFilter) return false;
      if (q && !`${r.idDisplay} ${r.name} ${r.hostelBlock} ${r.hostelRoomNo} ${r.phone}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [db.students, db.teachers, db.officeWorkers, blockFilter, search]);

  const hostelRules = (db.facilityRules || []).filter(
    (r) => r.isActive !== false && (/hostel/i.test(r.domain || '') || (r.applicableRoles || []).some((ar) => workerRoles.includes(ar)))
  );

  const saveRoomAssignment = (resident) => {
    const draft = roomEdit[resident.refId];
    if (!draft) return;
    updateDb((prev) => {
      if (resident.kind === 'Student') {
        return {
          ...prev,
          students: prev.students.map((s) =>
            s.usn === resident.refId
              ? { ...s, hostelBlock: draft.block ?? s.hostelBlock, hostelRoomNo: draft.room ?? s.hostelRoomNo }
              : s
          ),
        };
      }
      if (resident.kind === 'Teacher') {
        return {
          ...prev,
          teachers: prev.teachers.map((t) =>
            t.id === resident.refId
              ? { ...t, hostelBlock: draft.block ?? t.hostelBlock, hostelRoomNo: draft.room ?? t.hostelRoomNo }
              : t
          ),
        };
      }
      return {
        ...prev,
        officeWorkers: prev.officeWorkers.map((w) =>
          w.id === resident.refId
            ? { ...w, hostelBlock: draft.block ?? w.hostelBlock, hostelRoomNo: draft.room ?? w.hostelRoomNo }
            : w
        ),
      };
    }, `Updated hostel room for ${resident.name}`);
  };

  const addHostelLog = (e) => {
    e.preventDefault();
    if (!logForm.notes.trim()) return;
    const entry = {
      id: `HLOG-${Date.now().toString().slice(-4)}`,
      ...logForm,
      loggedBy: currentUser.name,
      loggedByRole: workerRoles.join(' + '),
      createdAt: new Date().toLocaleString(),
    };
    updateDb((prev) => ({
      ...prev,
      hostelLogs: [entry, ...(prev.hostelLogs || [])],
    }), `${logForm.category} recorded in Hostel Register!`);
    setLogForm((p) => ({ ...p, residentRef: '', notes: '' }));
  };

  const toggleLogStatus = (id) => {
    updateDb((prev) => ({
      ...prev,
      hostelLogs: (prev.hostelLogs || []).map((l) =>
        l.id === id ? { ...l, status: l.status === 'Closed' ? 'Open' : 'Closed' } : l
      ),
    }), 'Hostel log status updated.');
  };


  const holidayLeaves = (db.hostelHolidayLeaves || []).filter(
    (lv) => !blockFilter || lv.hostelBlock === blockFilter
  );

  const actOnHolidayLeave = (id, status) => {
    const remark = (leaveRemarks[id] || '').trim();
    updateDb((prev) => ({
      ...prev,
      hostelHolidayLeaves: (prev.hostelHolidayLeaves || []).map((lv) =>
        lv.id === id
          ? {
              ...lv,
              status,
              hostelRemarks: remark || lv.hostelRemarks || `${status} by ${currentUser.name}`,
              hostelActionBy: currentUser.name,
              hostelActionAt: new Date().toLocaleString(),
            }
          : lv
      ),
    }), `Hostel Holiday Leave marked "${status}"!`);
  };

  const setLeaveCheckout = (id, checkoutStatus) => {
    updateDb((prev) => ({
      ...prev,
      hostelHolidayLeaves: (prev.hostelHolidayLeaves || []).map((lv) =>
        lv.id === id ? { ...lv, checkoutStatus } : lv
      ),
    }), `Updated student gate status to "${checkoutStatus}"!`);
  };

  const hostelLogs = (db.hostelLogs || []).filter((l) => !blockFilter || l.block === blockFilter);

  return (
    <div className="stack">
      <PageHeader
        title="Hostel Operations Desk"
        subtitle={`Logged in as ${workerRoles.join(' + ')} ${worker?.assignedHostelBlock ? `• Assigned Block: ${worker.assignedHostelBlock}` : '• All Hostel Blocks'} • Shift: ${worker?.workerShift || 'Standard'}`}
      />

      <div className="grid-4">
        <StatCard label="Hostel Residents" value={residents.length} hint={blockFilter || 'All Blocks'} icon={Users} />
        <StatCard label="Rooms Assigned" value={residents.filter((r) => r.hostelRoomNo).length} icon={Building2} tone="success" />
        <StatCard label="Open Outpasses / Logs" value={hostelLogs.filter((l) => l.status !== 'Closed').length} icon={ClipboardCheck} tone="warning" />
        <StatCard label="Active Hostel Rules" value={hostelRules.length} hint="Governed by Master" icon={ShieldAlert} />
      </div>

      {/* MASTER-DEFINED HOSTEL RULES */}
      <div className="card stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row"><ShieldAlert size={16} color="var(--accent)" /><span className="card-title">Hostel Rules &amp; Policies (Set by Master Portal)</span></div>
          {worker?.customRulesNote && <span className="badge badge-warning">Master Note: {worker.customRulesNote}</span>}
        </div>
        {hostelRules.length === 0 ? (
          <div className="card-sub">No custom hostel rules published in Master Portal yet.</div>
        ) : (
          <div className="grid-2">
            {hostelRules.map((rule) => (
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

      
      
      {/* HOSTELLER HOLIDAY LEAVE REQUESTS (SYNCED WITH STUDENT & MASTER PORTALS) */}
      <div className="card stack">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div className="row">
            <Calendar size={16} color="var(--accent)" />
            <span className="card-title">Hosteller Holiday Leave Requests ({holidayLeaves.length})</span>
          </div>
          <span className="badge badge-warning">{holidayLeaves.filter((l) => l.status === 'Pending Hostel').length} Pending</span>
        </div>

        {holidayLeaves.length === 0 ? (
          <EmptyState title="No Hosteller Holiday Leave Requests" message="Holiday leave requests raised by hostellers in Student Portal appear here and in Master Portal." />
        ) : (
          <div className="stack">
            {holidayLeaves.map((lv) => (
              <div key={lv.id} className="ticket-row-card">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div className="row">
                    <code>{lv.id}</code>
                    <strong>{lv.studentName}</strong>
                    <span className="badge badge-info">{lv.hostelBlock} {lv.hostelRoomNo ? `• ${lv.hostelRoomNo}` : ''}</span>
                    <span className="badge">{lv.leaveType}</span>
                    {lv.autoSkipMess && <span className="badge badge-warning">Mess Auto-Skipped</span>}
                  </div>
                  <div className="row">
                    <span className={`badge ${/approved/i.test(lv.status) ? 'badge-success' : /rejected/i.test(lv.status) ? 'badge-danger' : 'badge-warning'}`}>{lv.status}</span>
                    <span className="badge badge-info">{lv.checkoutStatus || 'Not Left'}</span>
                  </div>
                </div>
                <div className="card-sub">
                  Dates: <strong>{lv.fromDate} ({lv.fromTime}) &rarr; {lv.toDate} ({lv.returnTime})</strong> &middot; Going to: <strong>{lv.destination || '—'}</strong> &middot; Parent Phone: {lv.emergencyContact || lv.parentPhone || '—'}
                </div>
                <div style={{ fontSize: 13 }}>Reason: {lv.reason}</div>
                {lv.masterRemarks && (
                  <div className="alert-panel alert-info" style={{ padding: '6px 10px', fontSize: 12.5 }}>
                    <strong>Master Portal Note:</strong> {lv.masterRemarks}
                  </div>
                )}
                <div className="custom-input-row">
                  <input
                    className="input"
                    placeholder="Warden / Hostel Manager remarks..."
                    value={leaveRemarks[lv.id] ?? ''}
                    onChange={(e) => setLeaveRemarks((p) => ({ ...p, [lv.id]: e.target.value }))}
                  />
                  <button type="button" className="btn btn-sm btn-success" onClick={() => actOnHolidayLeave(lv.id, 'Approved by Hostel')}>
                    <CheckCircle2 size={13} /> Approve
                  </button>
                  <button type="button" className="btn btn-sm btn-danger" onClick={() => actOnHolidayLeave(lv.id, 'Rejected')}>
                    <XCircle size={13} /> Reject
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => setLeaveCheckout(lv.id, 'Left Hostel')}>Left Hostel</button>
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => setLeaveCheckout(lv.id, 'Returned')}>Returned</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MANAGED HOSTEL BUILDINGS & ROOMS INVENTORY (FROM MASTER PORTAL) */}
      {(db.hostelBuildings || []).length > 0 && (
        <div className="card stack">
          <div className="card-title">Hostel Buildings &amp; Rooms Occupancy (Synced from Master Portal)</div>
          <div className="grid-2">
            {(db.hostelBuildings || [])
              .filter((h) => !blockFilter || h.name === blockFilter)
              .map((h) => {
                const rooms = (db.hostelRooms || []).filter((r) => r.hostelId === h.id);
                return (
                  <div key={h.id} className="infra-card">
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <div><strong>{h.name}</strong> <code>{h.code}</code> <span className="badge badge-info">{h.category}</span></div>
                      <span className="badge">{rooms.length} Room(s)</span>
                    </div>
                    <div className="card-sub">Warden: {h.wardenName || '—'} • {h.floors} floor(s) • {(h.amenities || []).join(', ')}</div>
                    {rooms.length > 0 && (
                      <div className="row" style={{ gap: 6 }}>
                        {rooms.map((rm) => {
                          const occ = (db.students || []).filter((s) => s.requiresHostel && s.hostelBlock === h.name && (s.hostelRoomNo || '').toUpperCase() === rm.roomNo.toUpperCase()).length;
                          return (
                            <span key={rm.id} className="room-chip">
                              <strong>{rm.roomNo}</strong> ({rm.floor})
                              <span className={`badge ${occ >= rm.capacity ? 'badge-danger' : 'badge-success'}`}>{occ}/{rm.capacity}</span>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* RESIDENTS ROSTER & ROOM ALLOTMENT */}
      <div className="card stack">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <span className="card-title">Hostel-Allotted Students &amp; Staff ({residents.length})</span>
          <div className="row">
            <select className="select" style={{ width: 210 }} value={blockFilter} onChange={(e) => setBlockFilter(e.target.value)}>
              <option value="">All Hostel Blocks</option>
              {facOpts.hostelBlocks.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <input className="input" style={{ width: 200 }} placeholder="Search resident / room..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {residents.length === 0 ? (
          <EmptyState title="No Hostel Residents Found" message="Students who choose 'Yes — Allot Hostel' during Admission will appear here automatically." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID &amp; Type</th>
                  <th>Resident Name</th>
                  <th>Hostel Block</th>
                  <th>Room Type &amp; No.</th>
                  <th>Mess Linked</th>
                  <th>Contact / Parent</th>
                  <th>Update Room</th>
                </tr>
              </thead>
              <tbody>
                {residents.map((r) => {
                  const draft = roomEdit[r.refId] || { block: r.hostelBlock, room: r.hostelRoomNo };
                  return (
                    <tr key={`${r.kind}-${r.refId}`}>
                      <td>
                        <code>{r.idDisplay}</code>
                        <div><span className="badge badge-info">{r.kind}</span></div>
                      </td>
                      <td><strong>{r.name}</strong><div className="card-sub">{r.dept}</div></td>
                      <td>
                        <select
                          className="select"
                          style={{ minWidth: 165, padding: '5px 8px', fontSize: 12 }}
                          value={draft.block}
                          onChange={(e) => setRoomEdit((p) => ({ ...p, [r.refId]: { ...draft, block: e.target.value } }))}
                        >
                          {facOpts.hostelBlocks.map((b) => <option key={b} value={b}>{b}</option>)}
                          {!facOpts.hostelBlocks.includes(draft.block) && <option value={draft.block}>{draft.block}</option>}
                        </select>
                      </td>
                      <td>
                        <div className="card-sub">{r.hostelRoomType}</div>
                        <input
                          className="input"
                          style={{ width: 110, padding: '5px 8px', fontSize: 12 }}
                          placeholder="Room No."
                          value={draft.room}
                          onChange={(e) => setRoomEdit((p) => ({ ...p, [r.refId]: { ...draft, room: e.target.value } }))}
                        />
                      </td>
                      <td>
                        {r.requiresMess
                          ? <span className="badge badge-success">{r.messUnit || 'Mess Active'}</span>
                          : <span className="card-sub">No Mess</span>}
                      </td>
                      <td>
                        <div>{r.phone}</div>
                        {r.parentPhone !== '—' && <div className="card-sub">Parent: {r.parentPhone}</div>}
                      </td>
                      <td>
                        <button type="button" className="btn btn-sm btn-primary" onClick={() => saveRoomAssignment(r)}>Save Room</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* HOSTEL REGISTER: ROLL CALL, OUTPASS, VISITORS, MAINTENANCE */}
      <form className="card stack" onSubmit={addHostelLog}>
        <div className="card-title">Log Roll Call, Outpass, Visitor or Maintenance Issue</div>
        <div className="grid-4">
          <div className="field">
            <label>Entry Type</label>
            <select className="select" value={logForm.category} onChange={(e) => setLogForm({ ...logForm, category: e.target.value })}>
              <option>Night Roll Call</option>
              <option>Student Outpass / Gate Pass</option>
              <option>Visitor Entry</option>
              <option>Room Maintenance / Repair</option>
              <option>Discipline / Incident Report</option>
            </select>
          </div>
          <div className="field">
            <label>Hostel Block</label>
            <select className="select" value={logForm.block} onChange={(e) => setLogForm({ ...logForm, block: e.target.value })}>
              {facOpts.hostelBlocks.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
          <div className="field">
            <label>Resident (Optional)</label>
            <input className="input" placeholder="Student USN / Name" value={logForm.residentRef} onChange={(e) => setLogForm({ ...logForm, residentRef: e.target.value })} />
          </div>
          <div className="field">
            <label>Date</label>
            <input type="date" className="input" value={logForm.date} onChange={(e) => setLogForm({ ...logForm, date: e.target.value })} />
          </div>
        </div>
        <div className="custom-input-row">
          <input className="input" placeholder="Enter roll call summary, outpass return time, visitor ID, or repair details..." value={logForm.notes} onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })} required />
          <button type="submit" className="btn btn-primary"><Plus size={14} /> Log Entry</button>
        </div>
      </form>

      <div className="card stack">
        <div className="card-title">Hostel Register Logs ({hostelLogs.length})</div>
        {hostelLogs.length === 0 ? (
          <EmptyState title="No Hostel Register Entries Yet" message="Log a night roll call, outpass, visitor, or room maintenance request above." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date &amp; Type</th><th>Block &amp; Resident</th><th>Details</th><th>Logged By</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {hostelLogs.map((l) => (
                  <tr key={l.id}>
                    <td><strong>{l.category}</strong><div className="card-sub">{l.date}</div></td>
                    <td>{l.block}<div className="card-sub">{l.residentRef || 'All Residents'}</div></td>
                    <td>{l.notes}</td>
                    <td>{l.loggedBy}<div className="card-sub">{l.loggedByRole}</div></td>
                    <td><span className={`badge ${l.status === 'Closed' ? 'badge-success' : 'badge-warning'}`}>{l.status}</span></td>
                    <td className="row">
                      <button type="button" className="btn btn-sm" onClick={() => toggleLogStatus(l.id)}><CheckCircle2 size={13} /></button>
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, hostelLogs: (prev.hostelLogs || []).filter((x) => x.id !== l.id) }), 'Entry deleted')}><Trash2 size={13} /></button>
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
