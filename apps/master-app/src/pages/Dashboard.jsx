import React from 'react';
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
} from 'lucide-react';
import { useCampusStore, PORTAL_CONFIG, getPortalUrl, getTerminology, StatCard, PageHeader, BarChart } from '@campus/shared-core';

export default function Dashboard({ onNavigate }) {
  const { db, activeCollege } = useCampusStore();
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
            <button className="btn" onClick={() => onNavigate('vehicles')}><Bus size={15} /> Vehicles &amp; Fleet</button>
            <button className="btn" onClick={() => onNavigate('buildings')}><Building2 size={15} /> Buildings &amp; Hostels</button>
            <button className="btn" onClick={() => onNavigate('portal_requests')}><Send size={15} /> Admin Requests {pendingAdminReqs > 0 ? `(${pendingAdminReqs})` : ''}</button>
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
