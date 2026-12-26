import React, { useState, useMemo } from 'react';
import { Utensils, Users, ClipboardList, ShieldAlert, Plus, CheckCircle2, Trash2, Package } from 'lucide-react';
import {
  useCampusStore,
  getFacilityOptions,
  getStudentMessStatusForSlot,
  PageHeader,
  StatCard,
  EmptyState,
} from '@campus/shared-core';

export default function MessDesk({ worker }) {
  const { db, updateDb, currentUser } = useCampusStore();
  const facOpts = getFacilityOptions(db);
  const workerRoles = worker?.roles?.length ? worker.roles : [currentUser?.subRole || 'Mess Manager'];

  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [unitFilter, setUnitFilter] = useState(worker?.assignedMessUnit || '');
  const [rosterSlot, setRosterSlot] = useState(facOpts.mealSlots[0] || '');
  const [rosterFilter, setRosterFilter] = useState('all'); // all | coming | not_coming

  const [menuForm, setMenuForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    messUnit: worker?.assignedMessUnit || facOpts.messUnits[0] || '',
    mealSlot: facOpts.mealSlots[0] || 'Breakfast',
    menuItems: '',
    plannedCount: '',
    notes: '',
  });

  const [reqForm, setReqForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    messUnit: worker?.assignedMessUnit || facOpts.messUnits[0] || '',
    mealSlot: facOpts.mealSlots[0] || 'Breakfast',
    requestType: 'Extra / Event Guests',
    memberName: '',
    countDelta: 1,
    preference: facOpts.mealPreferences[0] || 'Pure Veg',
    notes: '',
  });

  const [rationForm, setRationForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    messUnit: worker?.assignedMessUnit || facOpts.messUnits[0] || '',
    itemName: '',
    quantity: '',
    basedOnHeadcount: '',
    status: 'Requested',
  });

  // All Mess-allotted members (students + teachers + office staff)
  const messMembers = useMemo(() => {
    const all = [
      ...(db.students || []).filter((s) => s.requiresMess).map((s) => ({
        kind: 'Student',
        refId: s.usn,
        idDisplay: s.idNumber || s.usn,
        name: s.name,
        messUnit: s.messUnit || facOpts.messUnits[0] || 'Main Campus Mess',
        messPlan: s.messPlan || 'Full Meal Plan',
        mealPreference: s.mealPreference || 'Pure Veg',
        dietaryNotes: s.messDietaryNotes || '',
        phone: s.phone || '—',
      })),
      ...(db.teachers || []).filter((t) => t.requiresMess).map((t) => ({
        kind: 'Teacher',
        refId: t.id,
        idDisplay: t.idNumber || t.id,
        name: t.name,
        messUnit: t.messUnit || facOpts.messUnits[0] || 'Main Campus Mess',
        messPlan: t.messPlan || 'Full Meal Plan',
        mealPreference: t.mealPreference || 'Pure Veg',
        dietaryNotes: '',
        phone: t.phone || '—',
      })),
      ...(db.officeWorkers || []).filter((w) => w.requiresMess).map((w) => ({
        kind: 'Staff',
        refId: w.id,
        idDisplay: w.idNumber || w.id,
        name: w.name,
        messUnit: w.messUnit || facOpts.messUnits[0] || 'Main Campus Mess',
        messPlan: w.messPlan || 'Full Meal Plan',
        mealPreference: w.mealPreference || 'Pure Veg',
        dietaryNotes: '',
        phone: w.phone || '—',
      })),
    ];
    return unitFilter ? all.filter((m) => m.messUnit === unitFilter) : all;
  }, [db.students, db.teachers, db.officeWorkers, unitFilter, facOpts.messUnits]);

  // Preference breakdown of allotted members
  const preferenceCounts = useMemo(() => {
    const map = {};
    messMembers.forEach((m) => {
      map[m.mealPreference] = (map[m.mealPreference] || 0) + 1;
    });
    return Object.entries(map);
  }, [messMembers]);

  // Live requirement requests for selectedDate
  const dateRequirements = (db.messRequirements || []).filter(
    (r) => r.date === selectedDate && (!unitFilter || r.messUnit === unitFilter)
  );

  // Requirement-based calculation per Meal Slot (combines Coming/Not Coming marks + Hostel Holiday Auto-Skip + Opt-Outs + Guests)
  const slotRequirements = useMemo(() => {
    return facOpts.mealSlots.map((slot) => {
      const memberStatuses = messMembers.map((m) => getStudentMessStatusForSlot(db, m.refId, selectedDate, slot));
      const confirmedComing = memberStatuses.filter((st) => st.attending && st.explicit).length;
      const notComing = memberStatuses.filter((st) => !st.attending).length;
      const defaultComing = memberStatuses.filter((st) => st.attending && !st.explicit).length;

      const slotReqs = dateRequirements.filter((r) => r.mealSlot === slot);
      const extras = slotReqs
        .filter((r) => r.requestType === 'Extra / Event Guests' || r.requestType === 'Guest Meal')
        .reduce((acc, r) => acc + Math.abs(Number(r.countDelta) || 1), 0);
      const specialDiets = slotReqs.filter((r) => r.requestType === 'Special / Medical Diet').length;
      const netRequired = Math.max(0, confirmedComing + defaultComing + extras);
      return { slot, base: messMembers.length, confirmedComing, notComing, defaultComing, extras, specialDiets, netRequired };
    });
  }, [db, facOpts.mealSlots, dateRequirements, messMembers, selectedDate]);

  const activeRosterSlot = rosterSlot || facOpts.mealSlots[0] || '';
  const memberAttendanceRows = useMemo(() => {
    return messMembers
      .map((m) => ({
        ...m,
        statusInfo: getStudentMessStatusForSlot(db, m.refId, selectedDate, activeRosterSlot),
      }))
      .filter((row) => {
        if (rosterFilter === 'coming') return row.statusInfo.attending;
        if (rosterFilter === 'not_coming') return !row.statusInfo.attending;
        return true;
      });
  }, [db, messMembers, selectedDate, activeRosterSlot, rosterFilter]);

  const messRules = (db.facilityRules || []).filter(
    (r) => r.isActive !== false && (/mess/i.test(r.domain || '') || (r.applicableRoles || []).some((ar) => workerRoles.includes(ar)))
  );

  const saveMenu = (e) => {
    e.preventDefault();
    if (!menuForm.menuItems.trim()) return;
    const slotCalc = slotRequirements.find((s) => s.slot === menuForm.mealSlot);
    const entry = {
      id: `MENU-${Date.now().toString().slice(-4)}`,
      ...menuForm,
      plannedCount: menuForm.plannedCount !== '' ? Number(menuForm.plannedCount) : (slotCalc?.netRequired ?? messMembers.length),
      createdBy: currentUser.name,
    };
    updateDb((prev) => ({
      ...prev,
      messMenuPlans: [entry, ...(prev.messMenuPlans || [])],
    }), `Requirement-based menu saved for ${menuForm.mealSlot}!`);
    setMenuForm((p) => ({ ...p, menuItems: '', plannedCount: '', notes: '' }));
  };

  const addRequirement = (e) => {
    e.preventDefault();
    const entry = {
      id: `MREQ-${Date.now().toString().slice(-4)}`,
      ...reqForm,
      countDelta: Number(reqForm.countDelta) || 1,
      memberName: reqForm.memberName.trim() || currentUser.name,
      status: 'Confirmed',
      loggedBy: currentUser.name,
    };
    updateDb((prev) => ({
      ...prev,
      messRequirements: [entry, ...(prev.messRequirements || [])],
    }), `Recorded ${reqForm.requestType} requirement!`);
    setReqForm((p) => ({ ...p, memberName: '', countDelta: 1, notes: '' }));
  };

  const addRation = (e) => {
    e.preventDefault();
    if (!rationForm.itemName.trim() || !rationForm.quantity.trim()) return;
    const entry = {
      id: `RAT-${Date.now().toString().slice(-4)}`,
      ...rationForm,
      basedOnHeadcount: rationForm.basedOnHeadcount || messMembers.length,
      requestedBy: currentUser.name,
    };
    updateDb((prev) => ({
      ...prev,
      messRationRequests: [entry, ...(prev.messRationRequests || [])],
    }), `Ration requirement "${rationForm.itemName}" added!`);
    setRationForm((p) => ({ ...p, itemName: '', quantity: '' }));
  };

  const toggleRationStatus = (id) => {
    updateDb((prev) => ({
      ...prev,
      messRationRequests: (prev.messRationRequests || []).map((r) =>
        r.id === id ? { ...r, status: r.status === 'Procured' ? 'Requested' : 'Procured' } : r
      ),
    }), 'Ration status updated.');
  };

  const totalOptOutsToday = dateRequirements.filter((r) => r.requestType === 'Skip / Opt-Out').length;

  return (
    <div className="stack">
      <PageHeader
        title="Mess Operations Desk (Requirement-Based)"
        subtitle={`100% live requirement-driven meal planning • ${workerRoles.join(' + ')} ${worker?.assignedMessUnit ? `• Assigned: ${worker.assignedMessUnit}` : ''}`}
        actions={
          <div className="row">
            <select className="select" style={{ width: 200 }} value={unitFilter} onChange={(e) => setUnitFilter(e.target.value)}>
              <option value="">All Mess Units</option>
              {facOpts.messUnits.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
            <input type="date" className="input" style={{ width: 165 }} value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
          </div>
        }
      />

      <div className="grid-4">
        <StatCard label="Allotted Mess Members" value={messMembers.length} hint={unitFilter || 'All Mess Units'} icon={Users} />
        <StatCard label="Opt-Outs on Date" value={totalOptOutsToday} hint={selectedDate} icon={Utensils} tone="warning" />
        <StatCard label="Live Requests on Date" value={dateRequirements.length} icon={ClipboardList} tone="success" />
        <StatCard label="Active Mess Rules" value={messRules.length} hint="Set by Master Portal" icon={ShieldAlert} />
      </div>

      {/* LIVE REQUIREMENT-BASED HEADCOUNT MATRIX */}
      <div className="card stack">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <div className="card-title">Live Requirement-Based Meal Headcount ({selectedDate})</div>
            <div className="card-sub">Calculated automatically: Allotted Members − Opt-Outs + Extra/Event Requirements</div>
          </div>
          <div className="row">
            {preferenceCounts.map(([pref, cnt]) => (
              <span key={pref} className="badge badge-info">{pref}: {cnt}</span>
            ))}
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Meal Slot (Master Customizable)</th>
                <th>Base Allotted</th>
                <th>Confirmed Coming</th>
                <th>Not Coming (No / Holiday / Opt-Out)</th>
                <th>Unmarked (Default)</th>
                <th>Extra / Guests</th>
                <th>Net Meals Required to Cook</th>
              </tr>
            </thead>
            <tbody>
              {slotRequirements.map((row) => (
                <tr key={row.slot}>
                  <td><strong>{row.slot}</strong></td>
                  <td>{row.base}</td>
                  <td><span className="badge badge-success">{row.confirmedComing} Yes</span></td>
                  <td><span className="badge badge-danger">-{row.notComing} No</span></td>
                  <td>{row.defaultComing}</td>
                  <td><span className="badge badge-info">+{row.extras}</span> {row.specialDiets > 0 ? <span className="card-sub">({row.specialDiets} special)</span> : null}</td>
                  <td><span className="badge badge-success" style={{ fontSize: 13 }}>{row.netRequired} Meals</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      
      
      {/* STUDENT-WISE COMING VS NOT COMING ROSTER (LIVE FROM STUDENT PORTAL & HOSTEL HOLIDAYS) */}
      <div className="card stack">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <div className="card-title">Student Mess Attendance — Coming vs. Not Coming ({selectedDate})</div>
            <div className="card-sub">Shows each allotted student's live confirmation (including Hostel Holiday Leave auto-skips).</div>
          </div>
          <div className="row">
            <select className="select" style={{ width: 210 }} value={activeRosterSlot} onChange={(e) => setRosterSlot(e.target.value)}>
              {facOpts.mealSlots.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            {['all', 'coming', 'not_coming'].map((f) => (
              <button key={f} type="button" className={`btn btn-sm ${rosterFilter === f ? 'btn-primary' : ''}`} onClick={() => setRosterFilter(f)}>
                {f === 'all' ? 'All' : f === 'coming' ? 'Coming Only' : 'Not Coming Only'}
              </button>
            ))}
          </div>
        </div>
        {memberAttendanceRows.length === 0 ? (
          <EmptyState title="No Members in Filter" message="Allotted mess members matching this filter appear here." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>ID</th><th>Member Name</th><th>Mess Unit &amp; Diet</th><th>Coming / Not Coming</th><th>Reason / Source</th></tr></thead>
              <tbody>
                {memberAttendanceRows.map((row) => (
                  <tr key={`att-${row.kind}-${row.refId}`}>
                    <td><code>{row.idDisplay}</code> <span className="badge">{row.kind}</span></td>
                    <td><strong>{row.name}</strong><div className="card-sub">{row.phone}</div></td>
                    <td>{row.messUnit} • <span className="badge badge-info">{row.mealPreference}</span></td>
                    <td>
                      <span className={`badge ${row.statusInfo.attending ? 'badge-success' : 'badge-danger'}`}>
                        {row.statusInfo.attending ? 'Coming (Yes)' : 'Not Coming (No)'}
                      </span>
                    </td>
                    <td>{row.statusInfo.source}{row.statusInfo.notes ? ` • ${row.statusInfo.notes}` : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MANAGED MESS HALLS & SEATING CAPACITY (FROM MASTER PORTAL) */}
      {(db.messHalls || []).length > 0 && (
        <div className="card stack">
          <div className="card-title">Campus Mess Halls &amp; Capacity (Synced from Master Portal)</div>
          <div className="grid-2">
            {(db.messHalls || [])
              .filter((mh) => !unitFilter || mh.name === unitFilter)
              .map((mh) => {
                const count = (db.students || []).filter((s) => s.requiresMess && s.messUnit === mh.name).length;
                return (
                  <div key={mh.id} className="infra-card">
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <div><strong>{mh.name}</strong> <code>{mh.code}</code></div>
                      <span className="badge badge-success">{count} / {mh.seatingCapacity} Seats</span>
                    </div>
                    <div className="card-sub">{mh.buildingLocation || 'Campus'} • Timings: {mh.timings}</div>
                    <div className="row" style={{ gap: 5 }}>
                      {(mh.mealTypes || []).map((t) => <span key={t} className="badge badge-info">{t}</span>)}
                      {(mh.linkedHostels || []).map((lh) => <span key={lh} className="badge">{lh}</span>)}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* MASTER-DEFINED MESS RULES */}
      <div className="card stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row"><ShieldAlert size={16} color="var(--accent)" /><span className="card-title">Mess Rules &amp; Hygiene Policies (Set by Master Portal)</span></div>
          {worker?.customRulesNote && <span className="badge badge-warning">Master Note: {worker.customRulesNote}</span>}
        </div>
        {messRules.length === 0 ? (
          <div className="card-sub">No custom mess rules published in Master Portal yet.</div>
        ) : (
          <div className="grid-2">
            {messRules.map((rule) => (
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

      {/* LOG REQUIREMENT ADJUSTMENT + PLAN DAILY MENU */}
      <div className="grid-2">
        <form className="card stack" onSubmit={addRequirement}>
          <div className="card-title">Record Meal Requirement (Opt-Out / Extra Guests / Special Diet)</div>
          <div className="grid-2">
            <div className="field"><label>Date</label><input type="date" className="input" value={reqForm.date} onChange={(e) => setReqForm({ ...reqForm, date: e.target.value })} required /></div>
            <div className="field">
              <label>Meal Slot</label>
              <select className="select" value={reqForm.mealSlot} onChange={(e) => setReqForm({ ...reqForm, mealSlot: e.target.value })}>
                {facOpts.mealSlots.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Requirement Type</label>
              <select className="select" value={reqForm.requestType} onChange={(e) => setReqForm({ ...reqForm, requestType: e.target.value })}>
                <option>Skip / Opt-Out</option>
                <option>Extra / Event Guests</option>
                <option>Special / Medical Diet</option>
              </select>
            </div>
            <div className="field">
              <label>Meal Preference</label>
              <select className="select" value={reqForm.preference} onChange={(e) => setReqForm({ ...reqForm, preference: e.target.value })}>
                {facOpts.mealPreferences.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="field"><label>Member / Event Name</label><input className="input" placeholder="Student name or Seminar guests" value={reqForm.memberName} onChange={(e) => setReqForm({ ...reqForm, memberName: e.target.value })} /></div>
            <div className="field"><label>Headcount</label><input type="number" min="1" className="input" value={reqForm.countDelta} onChange={(e) => setReqForm({ ...reqForm, countDelta: e.target.value })} /></div>
          </div>
          <input className="input" placeholder="Dietary instructions or reason..." value={reqForm.notes} onChange={(e) => setReqForm({ ...reqForm, notes: e.target.value })} />
          <div><button type="submit" className="btn btn-primary"><Plus size={14} /> Update Meal Requirement</button></div>
        </form>

        <form className="card stack" onSubmit={saveMenu}>
          <div className="card-title">Publish Daily Menu Plan (Synced to Student Portal)</div>
          <div className="grid-2">
            <div className="field"><label>Date</label><input type="date" className="input" value={menuForm.date} onChange={(e) => setMenuForm({ ...menuForm, date: e.target.value })} required /></div>
            <div className="field">
              <label>Mess Unit</label>
              <select className="select" value={menuForm.messUnit} onChange={(e) => setMenuForm({ ...menuForm, messUnit: e.target.value })}>
                {facOpts.messUnits.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Meal Slot</label>
              <select className="select" value={menuForm.mealSlot} onChange={(e) => setMenuForm({ ...menuForm, mealSlot: e.target.value })}>
                {facOpts.mealSlots.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="field"><label>Planned Servings (blank = auto)</label><input type="number" className="input" placeholder="Auto from headcount" value={menuForm.plannedCount} onChange={(e) => setMenuForm({ ...menuForm, plannedCount: e.target.value })} /></div>
          </div>
          <input className="input" placeholder="Menu items (e.g. Idli, Sambar, Chutney, Tea/Coffee)..." value={menuForm.menuItems} onChange={(e) => setMenuForm({ ...menuForm, menuItems: e.target.value })} required />
          <input className="input" placeholder="Preparation notes..." value={menuForm.notes} onChange={(e) => setMenuForm({ ...menuForm, notes: e.target.value })} />
          <div><button type="submit" className="btn btn-primary"><Plus size={14} /> Publish Menu</button></div>
        </form>
      </div>

      {/* ACTIVE REQUIREMENT REQUESTS & MENUS */}
      <div className="grid-2">
        <div className="card stack">
          <div className="card-title">Meal Requirement Requests ({dateRequirements.length} on {selectedDate})</div>
          {dateRequirements.length === 0 ? (
            <EmptyState title="No Adjustments on Selected Date" message="Student opt-outs or extra meal requirements will appear here." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Slot &amp; Type</th><th>Member / Count</th><th>Diet &amp; Notes</th><th>Action</th></tr></thead>
                <tbody>
                  {dateRequirements.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.mealSlot}</strong><div><span className={`badge ${r.requestType === 'Skip / Opt-Out' ? 'badge-warning' : 'badge-info'}`}>{r.requestType}</span></div></td>
                      <td><strong>{r.memberName}</strong><div className="card-sub">Qty: {r.countDelta}</div></td>
                      <td>{r.preference}<div className="card-sub">{r.notes || '—'}</div></td>
                      <td><button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, messRequirements: (prev.messRequirements || []).filter((x) => x.id !== r.id) }), 'Removed')}><Trash2 size={13} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card stack">
          <div className="row"><Package size={16} color="var(--accent)" /><span className="card-title">Requirement-Based Ration &amp; Stock Indent</span></div>
          <form className="grid-3" onSubmit={addRation}>
            <input className="input" placeholder="Item (e.g. Rice, Dal, Milk)" value={rationForm.itemName} onChange={(e) => setRationForm({ ...rationForm, itemName: e.target.value })} required />
            <input className="input" placeholder="Qty (e.g. 25 kg / 40 L)" value={rationForm.quantity} onChange={(e) => setRationForm({ ...rationForm, quantity: e.target.value })} required />
            <button type="submit" className="btn btn-primary"><Plus size={14} /> Add Indent</button>
          </form>
          {(db.messRationRequests || []).length === 0 ? (
            <EmptyState title="No Ration Indents Yet" message="Log raw material requirements based on daily headcount above." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Item</th><th>Qty</th><th>Headcount</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  {(db.messRationRequests || []).map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.itemName}</strong><div className="card-sub">{r.date}</div></td>
                      <td>{r.quantity}</td>
                      <td>{r.basedOnHeadcount}</td>
                      <td><span className={`badge ${r.status === 'Procured' ? 'badge-success' : 'badge-warning'}`}>{r.status}</span></td>
                      <td className="row">
                        <button type="button" className="btn btn-sm" onClick={() => toggleRationStatus(r.id)}><CheckCircle2 size={13} /></button>
                        <button type="button" className="btn btn-sm btn-danger" onClick={() => updateDb((prev) => ({ ...prev, messRationRequests: (prev.messRationRequests || []).filter((x) => x.id !== r.id) }), 'Removed')}><Trash2 size={13} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ALLOTTED MESS MEMBERS TABLE */}
      <div className="card stack">
        <div className="card-title">Mess-Allotted Members Roster ({messMembers.length})</div>
        {messMembers.length === 0 ? (
          <EmptyState title="No Members Allotted to Mess Yet" message="Students who opt into Mess during Admission appear here automatically." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>ID</th><th>Name</th><th>Mess Unit</th><th>Plan</th><th>Meal Preference</th><th>Dietary Notes</th></tr></thead>
              <tbody>
                {messMembers.map((m) => (
                  <tr key={`${m.kind}-${m.refId}`}>
                    <td><code>{m.idDisplay}</code> <span className="badge">{m.kind}</span></td>
                    <td><strong>{m.name}</strong><div className="card-sub">{m.phone}</div></td>
                    <td>{m.messUnit}</td>
                    <td>{m.messPlan}</td>
                    <td><span className="badge badge-info">{m.mealPreference}</span></td>
                    <td>{m.dietaryNotes || '—'}</td>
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
