import React from 'react';
import { Award } from 'lucide-react';
import { useCampusStore, getTerminology, PageHeader, EmptyState } from '@campus/shared-core';

export default function ResearchView() {
  const { db } = useCampusStore();
  const terms = getTerminology(db);

  return (
    <div className="stack">
      <PageHeader title="Faculty Research &amp; Publications" subtitle="Live research papers, conferences, clinical publications, and patents logged by Faculty." />
      <div className="card">
        {db.researchPapers.length === 0 ? (
          <EmptyState title="No Research Publications Yet" message="Publications entered by Faculty in Teachers Portal automatically appear here." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Faculty</th><th>{terms.deptLabel}</th><th>Type</th><th>Title</th><th>Venue / Year</th><th>DOI / Link</th></tr></thead>
              <tbody>
                {db.researchPapers.map((r) => {
                  const safeHref = /^https?:\/\//i.test(r.doiOrLink || '') ? r.doiOrLink : null;
                  return (
                    <tr key={r.id}>
                      <td><strong>{r.facultyName}</strong></td>
                      <td>{r.dept}</td>
                      <td><span className="badge">{r.type}</span></td>
                      <td><strong>{r.title}</strong></td>
                      <td>{r.venue} ({r.year})</td>
                      <td>{safeHref ? <a href={safeHref} target="_blank" rel="noreferrer">Open Link</a> : (r.doiOrLink || '—')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
