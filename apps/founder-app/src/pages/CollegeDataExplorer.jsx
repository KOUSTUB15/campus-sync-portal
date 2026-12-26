import React, { useState } from 'react';
import {
  Layers,
  ExternalLink,
  GraduationCap,
  Users,
  HardHat,
  Bus,
  Building2,
  Utensils,
  Download,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import {
  useCampusStore,
  PORTAL_CONFIG,
  getPortalUrl,
  getFacilityOptions,
  getStudentMessStatusForSlot,
  PageHeader,
  StatCard,
  EmptyState,
  exportToCSV,
} from '@campus/shared-core';

export default function CollegeDataExplorer() {
  const { platform, activeCollege, activeCollegeId, selectCollege, updatePlatform } = useCampusStore();
  const [subTab, setSubTab] = useState('overview'); // overview | people | hostel_mess | infra | requests
  const [messDate, setMessDate] = useState(new Date().toISOString().slice(0, 10));

  const colleges = platform.colleges || [];
  if (!colleges.length) {
    return (
      <div className="stack">
        <PageHeader title="Inspect College Data" subtitle="Onboard a college first to inspect all 5 portals and records." />
        <EmptyState title="No Colleges Available" message="Go to 'Onboard & Manage Colleges' to provision your first college." />
      </div>
    );
  }

  const col = activeCollege || colleges[0];
  const cdb = platform.collegeDbs?.[col.id] || {};
  const facOpts = getFacilityOptions(cdb);

  const students = cdb.students || [];
  const teachers = cdb.teachers || [];
  const officeWorkers = cdb.officeWorkers || [];
  const collegeWorkers = cdb.collegeWorkers || [];
  const users = cdb.users || [];
  const holidayLeaves = cdb.hostelHolidayLeaves || [];
  const messStudents = students.filter((s) => s.requiresMess);

  const toggleUserActive = (userId) => {
    updatePlatform((prev) => {
      const targetDb = prev.collegeDbs?.[col.id];
      if (!targetDb) return prev;
      return {
        ...prev,
        collegeDbs: {
          ...prev.collegeDbs,
          [col.id]: {
            ...targetDb,
            users: (targetDb.users || []).map((u) => (u.id === userId ? { ...u, isActive: u.isActive === false } : u)),
          },
        },
      };
    }, 'Updated user account status!');
  };

  return (
    <div className="stack">
      <PageHeader
        title={`College Data Inspector — ${col.name} (${col.code})`}
        subtitle="Founder full visibility across all 5 portals of the selected college — students, staff, hostel holiday leaves, mess attendance, fleet, buildings & requests."
        actions={
          <div className="row">
            <select className="select" style={{ width: 250 }} value={activeCollegeId || col.id} onChange={(e) => selectCollege(e.target.value)}>
              {colleges.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
            </select>
          </div>
        }
      />

      {/* DIRECT 5-PORTAL LAUNCH BAR FOR SELECTED COLLEGE */}
      <div className="card stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row">
            {col.logoDataUrl && <img src={col.logoDataUrl} alt={col.name} className="brand-logo-img" />}
            <div>
              <strong>Direct 5-Portal Access for {col.name}</strong>
              <div className="card-sub">Master Login: <strong>{col.masterEmail}</strong> • Pass: <code>{col.masterPassword}</code></div>
            </div>
          </div>
          <div className="row">
            {['master', 'college', 'teacher', 'student', 'worker'].map((pid) => (
              <a
                key={pid}
                className={`btn btn-sm ${pid === 'master' ? 'btn-primary' : ''}`}
                href={getPortalUrl(pid, 'founder', col.code)}
                target="_blank"
                rel="noreferrer"
                style={{ textDecoration: 'none' }}
              >
                {PORTAL_CONFIG[pid].title.replace(' Portal', '')} <ExternalLink size={11} />
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="grid-4">
        <StatCard label="Students" value={students.length} hint={`Hostel: ${students.filter((s) => s.requiresHostel).length} • Mess: ${messStudents.length}`} icon={GraduationCap} />
        <StatCard label="Teachers &amp; Office" value={teachers.length + officeWorkers.length} hint={`${teachers.length} TCH • ${officeWorkers.length} OFF`} icon={Users} />
        <StatCard label="College Workers" value={collegeWorkers.length} hint={`${(cdb.vehicles || []).length} vehicles`} icon={HardHat} />
        <StatCard label="Hostel Holiday Leaves" value={holidayLeaves.length} hint={`${holidayLeaves.filter((l) => l.status === 'Pending Hostel').length} pending`} icon={Building2} />
      </div>

      <div className="report-tabs">
        <button type="button" className={`tab-btn ${subTab === 'overview' ? 'active' : ''}`} onClick={() => setSubTab('overview')}>
          All Portal Logins ({users.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'people' ? 'active' : ''}`} onClick={() => setSubTab('people')}>
          Students &amp; Staff ({students.length + teachers.length + officeWorkers.length + collegeWorkers.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'hostel_mess' ? 'active' : ''}`} onClick={() => setSubTab('hostel_mess')}>
          Hostel Leaves &amp; Daily Mess ({holidayLeaves.length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'infra' ? 'active' : ''}`} onClick={() => setSubTab('infra')}>
          Fleet &amp; Buildings ({(cdb.vehicles || []).length + (cdb.hostelBuildings || []).length + (cdb.collegeBuildings || []).length})
        </button>
        <button type="button" className={`tab-btn ${subTab === 'requests' ? 'active' : ''}`} onClick={() => setSubTab('requests')}>
          Portal Update Requests ({(cdb.portalUpdateRequests || []).length})
        </button>
      </div>

      {subTab === 'overview' && (
        <div className="card stack">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <span className="card-title">All User Accounts in {col.code} ({users.length})</span>
            {users.length > 0 && (
              <button type="button" className="btn btn-sm" onClick={() => exportToCSV(`${col.code}-users.csv`, users.map((u) => ({ Portal: u.portal, Role: u.subRole, Name: u.name, Email: u.email, Dept: u.dept || '', Active: u.isActive !== false })))}>
                <Download size={13} /> Export CSV
              </button>
            )}
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Portal</th><th>Name &amp; Role</th><th>Login Email</th><th>Password</th><th>Status</th><th>Founder Control</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><span className="badge badge-info">{u.portal.toUpperCase()}</span></td>
                    <td><strong>{u.name}</strong><div className="card-sub">{u.subRole}</div></td>
                    <td>{u.email}</td>
                    <td><code>{u.password}</code></td>
                    <td><span className={`badge ${u.isActive === false ? 'badge-danger' : 'badge-success'}`}>{u.isActive === false ? 'Off' : 'Active'}</span></td>
                    <td>
                      <button type="button" className="btn btn-sm" onClick={() => toggleUserActive(u.id)}>
                        {u.isActive === false ? <><CheckCircle2 size={12} /> Enable</> : <><XCircle size={12} /> Disable</>}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'people' && (
        <div className="card stack">
          <div className="card-title">Students ({students.length})</div>
          {students.length === 0 ? (
            <EmptyState title="No Students Admitted Yet" message="Students admitted in this college appear here." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>ID</th><th>Name</th><th>Dept &amp; Sem</th><th>Hostel / Mess / Bus</th><th>Fees</th></tr></thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.usn}>
                      <td><code>{s.idNumber || s.usn}</code></td>
                      <td><strong>{s.name}</strong><div className="card-sub">{s.email}</div></td>
                      <td>{s.dept} • {s.semester}</td>
                      <td>
                        <div className="row" style={{ gap: 4 }}>
                          {s.requiresHostel && <span className="badge badge-success">Hostel: {s.hostelBlock}</span>}
                          {s.requiresMess && <span className="badge badge-info">Mess: {s.messUnit}</span>}
                          {s.requiresBus && <span className="badge badge-warning">Bus: {s.busRoute}</span>}
                        </div>
                      </td>
                      <td>₹{(Number(s.feePaid) || 0).toLocaleString()} / ₹{(Number(s.feeTotal) || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {subTab === 'hostel_mess' && (
        <div className="stack">
          <div className="card stack">
            <div className="card-title">Hostel Holiday Leave Requests ({holidayLeaves.length})</div>
            {holidayLeaves.length === 0 ? (
              <EmptyState title="No Hostel Holiday Leaves" message="Holiday leave requests raised by hostellers appear here." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Student &amp; Hostel</th><th>Holiday Dates</th><th>Destination &amp; Reason</th><th>Mess Skip</th><th>Status</th></tr></thead>
                  <tbody>
                    {holidayLeaves.map((l) => (
                      <tr key={l.id}>
                        <td><strong>{l.studentName}</strong><div className="card-sub">{l.hostelBlock} {l.hostelRoomNo ? `(${l.hostelRoomNo})` : ''}</div></td>
                        <td>{l.fromDate} &rarr; {l.toDate}<div className="card-sub">{l.leaveType}</div></td>
                        <td>{l.destination || '—'}<div className="card-sub">{l.reason}</div></td>
                        <td>{l.autoSkipMess ? <span className="badge badge-warning">Auto-Skip Mess</span> : 'No'}</td>
                        <td><span className={`badge ${/approved/i.test(l.status) ? 'badge-success' : /rejected/i.test(l.status) ? 'badge-danger' : 'badge-warning'}`}>{l.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card stack">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <div className="row"><Utensils size={16} color="var(--accent)" /><span className="card-title">Daily Mess Coming vs. Not Coming Summary</span></div>
              <input type="date" className="input" style={{ width: 170 }} value={messDate} onChange={(e) => setMessDate(e.target.value)} />
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Meal Slot</th><th>Allotted</th><th>Coming</th><th>Not Coming (No / Holiday / Opt-Out)</th></tr></thead>
                <tbody>
                  {facOpts.mealSlots.map((slot) => {
                    const statuses = messStudents.map((s) => getStudentMessStatusForSlot(cdb, s.usn, messDate, slot));
                    const coming = statuses.filter((st) => st.attending).length;
                    const notComing = statuses.filter((st) => !st.attending).length;
                    return (
                      <tr key={slot}>
                        <td><strong>{slot}</strong></td>
                        <td>{messStudents.length}</td>
                        <td><span className="badge badge-success">{coming} Coming</span></td>
                        <td><span className="badge badge-warning">{notComing} Not Coming</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'infra' && (
        <div className="grid-2">
          <div className="card stack">
            <div className="row"><Bus size={16} color="var(--accent)" /><span className="card-title">Fleet Vehicles ({(cdb.vehicles || []).length})</span></div>
            {(cdb.vehicles || []).length === 0 ? (
              <EmptyState title="No Vehicles" message="Vehicles added in this college's Master Portal appear here." />
            ) : (
              (cdb.vehicles || []).map((v) => (
                <div key={v.id} className="emp-section row" style={{ justifyContent: 'space-between' }}>
                  <div><strong>{v.vehicleCode}</strong> <code>{v.regNo}</code> <span className="badge badge-info">{v.vehicleType}</span></div>
                  <span className={`badge ${v.status === 'Active' ? 'badge-success' : 'badge-warning'}`}>{v.status}</span>
                </div>
              ))
            )}
          </div>
          <div className="card stack">
            <div className="row"><Building2 size={16} color="var(--accent)" /><span className="card-title">Hostels, Mess Halls &amp; Buildings</span></div>
            <div className="card-sub">
              Hostels: <strong>{(cdb.hostelBuildings || []).length}</strong> ({(cdb.hostelRooms || []).length} rooms) &middot;
              Mess Halls: <strong>{(cdb.messHalls || []).length}</strong> &middot;
              Dept Buildings: <strong>{(cdb.collegeBuildings || []).length}</strong> ({(cdb.buildingRooms || []).length} classrooms/labs)
            </div>
          </div>
        </div>
      )}

      {subTab === 'requests' && (
        <div className="card stack">
          <div className="card-title">Portal Update Requests ({(cdb.portalUpdateRequests || []).length})</div>
          {(cdb.portalUpdateRequests || []).length === 0 ? (
            <EmptyState title="No Portal Requests" message="Requests from Teachers, Students, Workers & College Admin appear here." />
          ) : (
            (cdb.portalUpdateRequests || []).map((r) => (
              <div key={r.id} className="ticket-row-card">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <div><code>{r.id}</code> <strong>{r.title}</strong> <span className="badge">{r.sourcePortalLabel}</span></div>
                  <span className="badge badge-info">{r.status}</span>
                </div>
                <div className="card-sub">{r.description}</div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
