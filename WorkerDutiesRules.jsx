import React from 'react';
import { ClipboardCheck, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { useCampusStore, PageHeader, StatCard, EmptyState } from '@campus/shared-core';

export default function WorkerDutiesRules({ worker }) {
  const { db, updateDb, currentUser } = useCampusStore();
  const workerRoles = worker?.roles?.length ? worker.roles : [currentUser?.subRole || 'College Worker'];

  const myTasks = (db.workerTasks || []).filter(
    (t) => !t.assignedToId || t.assignedToId === currentUser.refId
  );

  const myRules = (db.facilityRules || []).filter(
    (r) =>
      r.isActive !== false &&
      (!(r.applicableRoles || []).length ||
        (r.applicableRoles || []).some((ar) => workerRoles.includes(ar)) ||
        /general/i.test(r.domain || ''))
  );

  const toggleTaskDone = (id) => {
    updateDb((prev) => ({
      ...prev,
      workerTasks: (prev.workerTasks || []).map((t) =>
        t.id === id ? { ...t, status: t.status === 'Completed' ? 'Pending' : 'Completed', completedAt: new Date().toLocaleString() } : t
      ),
    }), 'Task status updated!');
  };

  return (
    <div className="stack">
      <PageHeader
        title="My Campus Duties &amp; Master Rules"
        subtitle={`Role(s): ${workerRoles.join(' + ')} • Shift: ${worker?.workerShift || 'Standard'} ${worker?.dutyNotes ? `• ${worker.dutyNotes}` : ''}`}
      />

      <div className="grid-3">
        <StatCard label="Pending Tasks" value={myTasks.filter((t) => t.status !== 'Completed').length} icon={ClipboardCheck} tone="warning" />
        <StatCard label="Completed Tasks" value={myTasks.filter((t) => t.status === 'Completed').length} icon={CheckCircle2} tone="success" />
        <StatCard label="Applicable Master Rules" value={myRules.length} icon={ShieldAlert} />
      </div>

      <div className="card stack">
        <div className="card-title">Assigned Duties &amp; Tasks (From Master Portal)</div>
        {myTasks.length === 0 ? (
          <EmptyState title="No Tasks Assigned Yet" message="Tasks assigned to you by Master Portal will appear here." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Task &amp; Instructions</th><th>Area / Due</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {myTasks.map((t) => (
                  <tr key={t.id}>
                    <td><strong>{t.title}</strong><div className="card-sub">{t.notes}</div></td>
                    <td>{t.location || 'Campus'} • {t.dueDate || 'Today'}</td>
                    <td><span className={`badge ${t.status === 'Completed' ? 'badge-success' : 'badge-warning'}`}>{t.status}</span></td>
                    <td>
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => toggleTaskDone(t.id)}>
                        {t.status === 'Completed' ? 'Reopen' : 'Mark Completed'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card stack">
        <div className="card-title">Active Institutional Rules for Your Role(s)</div>
        {worker?.customRulesNote && (
          <div className="alert-panel alert-warning">
            <strong>Direct Master Instruction:</strong> {worker.customRulesNote}
          </div>
        )}
        {myRules.length === 0 ? (
          <EmptyState title="No Rules Published Yet" message="Rules published in Master Portal → College Workers, Roles & Rules will appear here." />
        ) : (
          <div className="grid-2">
            {myRules.map((rule) => (
              <div key={rule.id} className="emp-section stack" style={{ gap: 5 }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <strong>{rule.title}</strong>
                  <span className={`badge ${rule.priority === 'Mandatory' ? 'badge-danger' : 'badge-info'}`}>{rule.domain} • {rule.priority}</span>
                </div>
                <div className="card-sub">{rule.description}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
