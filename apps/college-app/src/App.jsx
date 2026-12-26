import React, { useState, useEffect } from 'react';
import { Building2, UserPlus, FileCheck2, Calendar, Award, Wallet, ClipboardCheck, BookOpen, Send, User } from 'lucide-react';
import {
  StoreProvider,
  useCampusStore,
  getWorkerEffectiveModules,
  AppShell,
  LoginScreen,
  ProfileSection,
  PortalUpdateRequestDesk,
  EmptyState,
} from '@campus/shared-core';
import AccountantPortal from './pages/AccountantPortal.jsx';
import PeonPortal from './pages/PeonPortal.jsx';
import LibrarianPortal from './pages/LibrarianPortal.jsx';
import AdmissionsCredentials from './pages/AdmissionsCredentials.jsx';
import CertificatesManager from './pages/CertificatesManager.jsx';
import AdminOperations from './pages/AdminOperations.jsx';
import ExamOutcomes from './pages/ExamOutcomes.jsx';
import ResearchView from './pages/ResearchView.jsx';

function CollegeWorkspace() {
  const { currentUser, db } = useCampusStore();
  const [tab, setTab] = useState('');

  if (!currentUser) {
    return (
      <LoginScreen
        portalId="college"
        heading="College Office & Staff Login"
        tagline="Dynamic role-based portal — each staff member gets the exact work modules allotted by Master"
      />
    );
  }

  const worker = db.officeWorkers.find((w) => w.id === currentUser.refId);
  const allowedModules = worker
    ? getWorkerEffectiveModules(db, worker)
    : getWorkerEffectiveModules(db, { role: currentUser.subRole, roles: [currentUser.subRole] });

  const pendingIncomingReqs = (db.portalUpdateRequests || []).filter(
    (r) => r.sourcePortal !== 'college' && r.status === 'Pending College Admin'
  ).length;
  const pendingDuties = db.officeTasks.filter(
    (t) => t.status !== 'Completed' && (t.assignedToId === currentUser.refId || !t.assignedToId)
  ).length;

  const MODULE_TABS = [
    { id: 'admissions', label: 'Admissions, Students & Staff', icon: UserPlus, badge: db.students.length },
    { id: 'finance', label: 'Accountant — Fees & Ledger', icon: Wallet, badge: db.financeRecords.length },
    { id: 'duties', label: 'Campus Duties (Peon / Support)', icon: ClipboardCheck, badge: pendingDuties },
    { id: 'library', label: 'Library Books & Issues', icon: BookOpen },
    { id: 'certificates', label: 'Certificates & Requests', icon: FileCheck2, badge: (db.certificateRequests || []).filter((r) => r.status === 'Pending' || r.status === 'Processing').length },
    { id: 'academics', label: 'Subjects, Meetings & Calendar', icon: Calendar },
    { id: 'outcomes', label: 'Passed, Backlogs & Year Back', icon: Award },
    { id: 'research', label: 'Faculty Research', icon: Award },
    { id: 'requests', label: 'Portal Update Requests', icon: Send, badge: pendingIncomingReqs },
  ];

  const hasRequestsAccess = allowedModules.includes('requests') || allowedModules.includes('academics') || allowedModules.includes('admissions');
  const visibleTabs = MODULE_TABS.filter((m) => allowedModules.includes(m.id) || (m.id === 'requests' && hasRequestsAccess));
  const defaultTab = visibleTabs[0]?.id || 'profile';
  const activeTab = (tab && (tab === 'profile' || visibleTabs.some((t) => t.id === tab))) ? tab : defaultTab;

  const roleBadge = worker?.roles?.length ? worker.roles.join(' + ') : currentUser.subRole;

  const navGroups = [
    ...(visibleTabs.length
      ? [{ label: `My Allotted Work (${roleBadge})`, items: visibleTabs }]
      : []),
    {
      label: 'Account',
      items: [{ id: 'profile', label: 'My Profile & GitHub Sync', icon: User }],
    },
  ];

  return (
    <AppShell portalId="college" roleBadge={roleBadge} icon={Building2} navGroups={navGroups} activeTab={activeTab} onTabChange={setTab}>
      {visibleTabs.length === 0 && activeTab !== 'profile' && (
        <EmptyState title="No Work Modules Allotted Yet" message="Ask Master Portal to allot an Office Role or Work Module to your account." />
      )}
      {activeTab === 'admissions' && <AdmissionsCredentials />}
      {activeTab === 'finance' && <AccountantPortal />}
      {activeTab === 'duties' && <PeonPortal />}
      {activeTab === 'library' && <LibrarianPortal />}
      {activeTab === 'certificates' && <CertificatesManager />}
      {activeTab === 'academics' && <AdminOperations />}
      {activeTab === 'outcomes' && <ExamOutcomes />}
      {activeTab === 'research' && <ResearchView />}
      {activeTab === 'requests' && <PortalUpdateRequestDesk mode="college-admin" />}
      {activeTab === 'profile' && <ProfileSection />}
    </AppShell>
  );
}

export default function App() {
  return (
    <StoreProvider portalRole="college">
      <CollegeWorkspace />
    </StoreProvider>
  );
}
