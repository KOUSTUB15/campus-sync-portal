import React from 'react';
import { Users, GraduationCap, Briefcase, HardHat, ExternalLink, Cloud, Layers, Wrench, FileText, MessageSquare } from 'lucide-react';
import { useCampusStore, PORTAL_CONFIG, getPortalUrl, getTerminology, StatCard, PageHeader, BarChart } from '@campus/shared-core';

export default function Dashboard({ onNavigate }) {
  const { db, ghConfig } = useCampusStore();
  const terms = getTerminology(db);
  const hodCount = db.teachers.filter((t) => t.designation === 'HOD').length;
  const facCount = db.teachers.filter((t) => t.designation === 'Faculty').length;
  const cwCount = (db.collegeWorkers || []).length;
  const hostelStu = (db.students || []).filter((s) => s.requiresHostel).length;
  const messStu = (db.students || []).filter((s) => s.requiresMess).length;
  const busStu = (db.students || []).filter((s) => s.requiresBus).length;

  return (
    <div className="stack">
      <PageHeader
        title={db.masterSettings.institutionName || 'Master Control Hub'}
        subtitle={`Field: ${db.masterSettings.educationField || 'Engineering'} • Academic Year ${db.masterSettings.academicYear} • Active ${terms.termLabel}: ${db.masterSettings.activeSemester}`}
        actions={
          <>
            <button className="btn" onClick={() => onNavigate('customization')}><Wrench size={15} /> Customization</button>
            <button className="btn" onClick={() => onNavigate('worker_mgmt')}><HardHat size={15} /> Workers &amp; Rules</button>
            <button className="btn" onClick={() => onNavigate('command')}><MessageSquare size={15} /> Helpdesk &amp; Events</button>
            <button className="btn" onClick={() => onNavigate('reports')}><FileText size={15} /> Reports &amp; PDF</button>
            <button className="btn btn-primary" onClick={() => onNavigate('sync')}>
              <Cloud size={15} /> {ghConfig.gistId ? 'GitHub Cloud Active' : 'Connect GitHub Sync'}
            </button>
          </>
        }
      />

      <div className="grid-4">
        <StatCard label="Teachers (HOD + Faculty)" value={db.teachers.length} hint={`${hodCount} HOD • ${facCount} Faculty`} icon={Users} />
        <StatCard label="Students Enrolled" value={db.students.length} hint={`Hostel: ${hostelStu} • Mess: ${messStu} • Bus: ${busStu}`} icon={GraduationCap} />
        <StatCard label="Office Workers" value={db.officeWorkers.length} hint={`${(db.officeRoles || []).length} custom office roles`} icon={Briefcase} />
        <StatCard label="College Workers" value={cwCount} hint={`${(db.workerRoles || []).length} roles • ${(db.facilityRules || []).length} rules`} icon={HardHat} />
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
                <a className="btn btn-sm btn-primary" href={getPortalUrl(pid, 'master')} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
                  Open <ExternalLink size={13} />
                </a>
              </div>
            ))}
            <button className="btn" onClick={() => onNavigate('allops')}>
              <Layers size={15} /> Open Master All-Portal Control Center
            </button>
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
              { label: `${terms.subjectLabel}s Allotted`, value: db.subjects.length },
              { label: 'Library Books (Titles)', value: db.libraryBooks.length },
              { label: 'Helpdesk Tickets (Open)', value: (db.grievances || []).filter((g) => g.status !== 'Resolved').length },
              { label: 'Campus Events & Drives', value: (db.campusEvents || []).length },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
