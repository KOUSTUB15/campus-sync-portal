import React from 'react';
import {
  Building2,
  GraduationCap,
  Users,
  HardHat,
  Plus,
  ExternalLink,
  Layers,
  Send,
  Wrench,
  MessageSquare,
  AlertTriangle,
} from 'lucide-react';
import {
  useCampusStore,
  getPortalUrl,
  PageHeader,
  StatCard,
  EmptyState,
  BarChart,
} from '@campus/shared-core';

export default function FounderDashboard({ onNavigate }) {
  const { platform, selectCollege } = useCampusStore();
  const colleges = platform.colleges || [];
  const dbs = platform.collegeDbs || {};

  const totals = colleges.reduce(
    (acc, col) => {
      const cdb = dbs[col.id] || {};
      acc.students += (cdb.students || []).length;
      acc.teachers += (cdb.teachers || []).length;
      acc.office += (cdb.officeWorkers || []).length;
      acc.workers += (cdb.collegeWorkers || []).length;
      acc.vehicles += (cdb.vehicles || []).length;
      acc.buildings += (cdb.hostelBuildings || []).length + (cdb.collegeBuildings || []).length + (cdb.messHalls || []).length;
      acc.pendingLeaves += (cdb.hostelHolidayLeaves || []).filter((l) => l.status === 'Pending Hostel').length;
      return acc;
    },
    { students: 0, teachers: 0, office: 0, workers: 0, vehicles: 0, buildings: 0, pendingLeaves: 0 }
  );

  const activeColleges = colleges.filter((c) => c.status !== 'Suspended').length;
  const pendingFounderReqs = (platform.founderUpdateRequests || []).filter((r) => /pending|review|progress/i.test(r.status || '')).length;
  const today = new Date().toISOString().slice(0, 10);
  const expiringColleges = colleges.filter((c) => {
    if (!c.validUpto) return false;
    const diff = (new Date(c.validUpto) - new Date(today)) / (1000 * 60 * 60 * 24);
    return diff <= 30;
  });

  return (
    <div className="stack">
      <PageHeader
        title={`${platform.platformName || 'Campus Sync Platform'} — Founder Hub`}
        subtitle="Central command for every onboarded college across all 5 portals (Master, College, Teachers, Student & College Worker)."
        actions={
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('colleges')}>
              <Plus size={15} /> Onboard New College
            </button>
            <button type="button" className="btn" onClick={() => onNavigate('explorer')}>
              <Layers size={15} /> Inspect College Data
            </button>
            <button type="button" className="btn" onClick={() => onNavigate('requests')}>
              <MessageSquare size={15} /> Master Requests {pendingFounderReqs > 0 ? `(${pendingFounderReqs})` : ''}
            </button>
            <button type="button" className="btn" onClick={() => onNavigate('customization')}>
              <Wrench size={15} /> Customization
            </button>
            <button type="button" className="btn" onClick={() => onNavigate('broadcast')}>
              <Send size={15} /> Broadcast
            </button>
          </div>
        }
      />

      {expiringColleges.length > 0 && (
        <div className="alert-panel alert-warning">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="row">
              <AlertTriangle size={17} />
              <div>
                <strong>License Renewal Alert ({expiringColleges.length} college(s) expiring within 30 days):</strong>{' '}
                {expiringColleges.map((c) => `${c.name} (${c.code}: ${c.validUpto})`).join(', ')}
              </div>
            </div>
            <button type="button" className="btn btn-sm" onClick={() => onNavigate('colleges')}>Manage Licenses</button>
          </div>
        </div>
      )}

      <div className="grid-4">
        <StatCard label="Total Colleges" value={colleges.length} hint={`${activeColleges} active • ${colleges.length - activeColleges} suspended`} icon={Building2} />
        <StatCard label="Total Students (All)" value={totals.students} hint="Across every onboarded college" icon={GraduationCap} tone="success" />
        <StatCard label="Teachers &amp; Staff" value={totals.teachers + totals.office} hint={`${totals.teachers} Teachers • ${totals.office} Office`} icon={Users} />
        <StatCard label="Workers, Fleet &amp; Bldgs" value={`${totals.workers} / ${totals.vehicles}`} hint={`${totals.buildings} hostels/mess/blocks`} icon={HardHat} />
      </div>

      {/* ALL COLLEGES LIVE PORTFOLIO TABLE */}
      <div className="card stack">
        <div className="card-header" style={{ marginBottom: 0 }}>
          <div>
            <div className="card-title">All Managed Colleges ({colleges.length})</div>
            <div className="card-sub">Click Inspect to view any college's complete live data, or Open Master to jump directly into its Master Portal.</div>
          </div>
          <button type="button" className="btn btn-sm btn-primary" onClick={() => onNavigate('colleges')}>
            <Plus size={13} /> Add College
          </button>
        </div>

        {colleges.length === 0 ? (
          <EmptyState
            title="No Colleges Onboarded Yet"
            message="Go to 'Onboard & Manage Colleges' to register your first college after collecting their physical details and issue their Master Portal login."
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>College &amp; Code</th>
                  <th>Field &amp; Contact</th>
                  <th>Master Login</th>
                  <th>Live Metrics</th>
                  <th>Plan &amp; Status</th>
                  <th>Quick Actions</th>
                </tr>
              </thead>
              <tbody>
                {colleges.map((c) => {
                  const cdb = dbs[c.id] || {};
                  const stuCnt = (cdb.students || []).length;
                  const staffCnt = (cdb.teachers || []).length + (cdb.officeWorkers || []).length + (cdb.collegeWorkers || []).length;
                  return (
                    <tr key={c.id}>
                      <td>
                        <div className="row" style={{ flexWrap: 'nowrap' }}>
                          {c.logoDataUrl && <img src={c.logoDataUrl} alt={c.name} className="brand-logo-img" />}
                          <div>
                            <strong>{c.name}</strong>
                            <div><code>{c.code}</code> {c.city ? <span className="card-sub">• {c.city}</span> : null}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-info">{c.educationField}</span>
                        <div className="card-sub">{c.contactPerson || '—'} • {c.contactPhone || '—'}</div>
                      </td>
                      <td>
                        <div><strong>{c.masterEmail || '—'}</strong></div>
                        <div className="card-sub">Pass: <code>{c.masterPassword || '—'}</code></div>
                      </td>
                      <td>
                        <div><strong>{stuCnt}</strong> students • <strong>{staffCnt}</strong> staff</div>
                        <div className="card-sub">{(cdb.vehicles || []).length} vehicles • {(cdb.hostelBuildings || []).length} hostels</div>
                      </td>
                      <td>
                        <span className="badge">{c.plan || 'Standard'}</span>
                        <div>
                          <span className={`badge ${c.status === 'Suspended' ? 'badge-danger' : c.status === 'Trial' ? 'badge-warning' : 'badge-success'}`}>
                            {c.status || 'Active'}
                          </span>
                        </div>
                        {c.validUpto && <div className="card-sub">Valid: {c.validUpto}</div>}
                      </td>
                      <td className="row">
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => { selectCollege(c.id); onNavigate('explorer'); }}
                        >
                          <Layers size={13} /> Inspect
                        </button>
                        <a
                          className="btn btn-sm btn-primary"
                          href={getPortalUrl('master', 'founder', c.code)}
                          target="_blank"
                          rel="noreferrer"
                          style={{ textDecoration: 'none' }}
                        >
                          Master <ExternalLink size={12} />
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid-2">
        <div className="card stack">
          <div className="card-title">Students Distribution by College</div>
          <BarChart
            items={colleges.map((c) => ({
              label: `${c.name} (${c.code})`,
              value: (dbs[c.id]?.students || []).length,
            }))}
          />
        </div>

        <div className="card stack">
          <div className="card-title">Recent Founder Activity ({(platform.platformAuditLogs || []).length})</div>
          {(platform.platformAuditLogs || []).length === 0 ? (
            <EmptyState title="No Activity Logged Yet" message="College onboardings, license toggles, and password resets are logged automatically." />
          ) : (
            <div className="stack" style={{ gap: 7 }}>
              {(platform.platformAuditLogs || []).slice(0, 8).map((log) => (
                <div key={log.id} className="emp-section row" style={{ justifyContent: 'space-between', padding: '8px 12px' }}>
                  <div>
                    <strong>{log.action}</strong> — {log.target}
                    <div className="card-sub">By {log.by}</div>
                  </div>
                  <span className="card-sub">{log.at}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
