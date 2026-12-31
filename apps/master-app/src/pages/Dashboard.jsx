import React, { useState } from 'react';
import {
  Users,
  GraduationCap,
  Briefcase,
  HardHat,
  ExternalLink,
  Layers,
  Wrench,
  FileText,
  MessageSquare,
  Bus,
  Building2,
  Send,
  Search,
  BookOpen,
} from 'lucide-react';
import { useCampusStore, PORTAL_CONFIG, getPortalUrl, getTerminology, StatCard, PageHeader, BarChart } from '@campus/shared-core';

export default function Dashboard({ onNavigate }) {
  const { db, activeCollege } = useCampusStore();
  const [quickQuery, setQuickQuery] = useState('');
  const pendingCertReqs = (db.certificateRequests || []).filter((r) => r.status === 'Pending' || r.status === 'Processing').length;
  const pendingHostelLeaves = (db.hostelHolidayLeaves || []).filter((l) => l.status === 'Pending Hostel').length;
  const q = quickQuery.trim().toLowerCase();
  const quickMatches = q.length >= 2
    ? [
        ...(db.students || []).map((s) => ({ kind: 'Student', id: s.idNumber || s.usn, name: s.name, meta: `${s.dept || '—'} • ${s.semester || ''}`, phone: s.phone || '—' })),
        ...(db.teachers || []).map((t) => ({ kind: 'Teacher', id: t.idNumber || t.id, name: t.name, meta: `${t.designation || 'Faculty'} • ${t.dept || ''}`, phone: t.phone || '—' })),
        ...(db.officeWorkers || []).map((w) => ({ kind: 'Office Staff', id: w.idNumber || w.id, name: w.name, meta: (w.roles || [w.role]).join(', '), phone: w.phone || '—' })),
        ...(db.collegeWorkers || []).map((w) => ({ kind: 'College Worker', id: w.idNumber || w.id, name: w.name, meta: (w.roles || [w.role]).join(', '), phone: w.phone || '—' })),
      ].filter((x) => `${x.id} ${x.name} ${x.meta} ${x.phone}`.toLowerCase().includes(q)).slice(0, 8)
    : [];
  const terms = getTerminology(db);
  const hodCount = db.teachers.filter((t) => t.designation === 'HOD').length;
  const facCount = db.teachers.filter((t) => t.designation === 'Faculty').length;
  const cwCount = (db.collegeWorkers || []).length;
  const hostelStu = (db.students || []).filter((s) => s.requiresHostel).length;
  const messStu = (db.students || []).filter((s) => s.requiresMess).length;
  const busStu = (db.students || []).filter((s) => s.requiresBus).length;
  const pendingAdminReqs = (db.portalUpdateRequests || []).filter((r) => r.targetTier === 'master' && /pending|escalated/i.test(r.status)).length;
  const logoUrl = db.masterSettings?.institutionLogoDataUrl || '';

  return (
    <div className="stack">
      <PageHeader
        title={db.masterSettings.institutionName || 'Master Control Hub'}
        subtitle={`Field: ${db.masterSettings.educationField || 'Engineering'} • Academic Year ${db.masterSettings.academicYear} • Active ${terms.termLabel}: ${db.masterSettings.activeSemester}`}
        actions={
          <>
            <button className="btn" onClick={() => onNavigate('subjects_master')}><BookOpen size={15} /> Subjects Master</button>
            <button className="btn" onClick={() => onNavigate('vehicles')}><Bus size={15} /> Vehicles &amp; Fleet</button>
            <button className="btn" onClick={() => onNavigate('buildings')}><Building2 size={15} /> Buildings &amp; Hostels</button>
            <button className="btn" onClick={() => onNavigate('portal_requests')}><Send size={15} /> Requests / Founder {pendingAdminReqs > 0 ? `(${pendingAdminReqs})` : ''}</button>
            <button className="btn" onClick={() => onNavigate('customization')}><Wrench size={15} /> Customization</button>
            <button className="btn btn-primary" onClick={() => onNavigate('reports')}><FileText size={15} /> Reports &amp; PDF</button>
          </>
        }
      />

      {logoUrl && (
        <div className="card row" style={{ gap: 14, padding: '12px 16px' }}>
          <img src={logoUrl} alt="College Logo" className="login-logo-img" />
          <div>
            <strong style={{ fontSize: 15 }}>{db.masterSettings.institutionName}</strong>
            <div className="card-sub">
              {db.masterSettings.institutionTagline || 'Official Institutional Branding Active Across All 5 Portals'}
              {db.masterSettings.institutionAddress ? ` • ${db.masterSettings.institutionAddress}` : ''}
            </div>
          </div>
        </div>
      )}

      
      {/* QUICK UNIVERSAL SEARCH ACROSS STUDENTS, TEACHERS, OFFICE & COLLEGE WORKERS */}
      <div className="card stack" style={{ padding: '13px 16px' }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="report-search-wrap" style={{ flex: 1, maxWidth: 460 }}>
            <Search size={14} className="report-search-icon" />
            <input
              className="input report-search-input"
              placeholder="Quick find any Student, Teacher, Staff or College Worker by name, ID or phone..."
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
            />
          </div>
          <div className="row">
            {pendingCertReqs > 0 && <span className="badge badge-warning">Pending Cert Requests: {pendingCertReqs}</span>}
            {pendingHostelLeaves > 0 && (
              <button type="button" className="btn btn-sm" onClick={() => onNavigate('worker_mgmt')}>
                Pending Hostel Leaves: {pendingHostelLeaves}
              </button>
            )}
          </div>
        </div>
        {quickMatches.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Type</th><th>ID</th><th>Name</th><th>Details</th><th>Phone</th></tr></thead>
              <tbody>
                {quickMatches.map((m, i) => (
                  <tr key={`${m.kind}-${m.id}-${i}`}>
                    <td><span className="badge badge-info">{m.kind}</span></td>
                    <td><code>{m.id}</code></td>
                    <td><strong>{m.name}</strong></td>
                    <td>{m.meta}</td>
                    <td>{m.phone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid-4">
        <StatCard label="Teachers (HOD + Faculty)" value={db.teachers.length} hint={`${hodCount} HOD • ${facCount} Faculty`} icon={Users} />
        <StatCard label="Students Enrolled" value={db.students.length} hint={`Hostel: ${hostelStu} • Mess: ${messStu} • Bus: ${busStu}`} icon={GraduationCap} />
        <StatCard label="Fleet &amp; Buildings" value={`${(db.vehicles || []).length} / ${(db.hostelBuildings || []).length + (db.collegeBuildings || []).length}`} hint={`${(db.hostelRooms || []).length} hostel rooms • ${(db.messHalls || []).length} mess halls`} icon={Building2} />
        <StatCard label="College Workers &amp; Reqs" value={cwCount} hint={`${pendingAdminReqs} pending Master request(s)`} icon={HardHat} />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div className="card-title">Launch Connected Portals (5-App Suite)</div>
            <div className="card-sub">All 5 portals sync live and adapt automatically to your {db.masterSettings.educationField} configuration</div>
          </div>
          <div className="stack" style={{ gap: 10 }}>
            {['college', 'teacher', 'student', 'worker'].map((pid) => (
              <div key={pid} className="row" style={{ justifyContent: 'space-between', padding: 12, borderRadius: 5, background: 'var(--surface-elevated)', border: '1px solid var(--border)' }}>
                <div>
                  <strong>{PORTAL_CONFIG[pid].title}</strong>
                  <div className="card-sub">{PORTAL_CONFIG[pid].subtitle} • {db.users.filter((u) => u.portal === pid).length} login(s)</div>
                </div>
                <a className="btn btn-sm btn-primary" href={getPortalUrl(pid, 'master', activeCollege?.code || db.masterSettings?.institutionCode || '')} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                  Open <ExternalLink size={13} />
                </a>
              </div>
            ))}
            <div className="row">
              <button className="btn" onClick={() => onNavigate('allops')}>
                <Layers size={15} /> All-Portal Ops
              </button>
              <button className="btn" onClick={() => onNavigate('command')}>
                <MessageSquare size={15} /> Helpdesk &amp; Events
              </button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">Institution Data Overview</div>
            <button className="btn btn-sm" onClick={() => onNavigate('people')}>Manage People</button>
          </div>
          <BarChart
            items={[
              { label: 'Students', value: db.students.length },
              { label: 'Teachers (HOD & Faculty)', value: db.teachers.length },
              { label: 'Office Workers', value: db.officeWorkers.length },
              { label: 'College Workers (Hostel/Mess/Bus/Amb)', value: cwCount },
              { label: 'Fleet Vehicles', value: (db.vehicles || []).length },
              { label: 'Hostels, Mess Halls & Dept Buildings', value: (db.hostelBuildings || []).length + (db.messHalls || []).length + (db.collegeBuildings || []).length },
              { label: 'Portal Update Requests (All)', value: (db.portalUpdateRequests || []).length },
              { label: 'Campus Events & Drives', value: (db.campusEvents || []).length },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
