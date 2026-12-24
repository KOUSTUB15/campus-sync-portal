import React, { useState } from 'react';
import {
  HardHat,
  Building2,
  Utensils,
  Bus,
  Ambulance,
  ClipboardCheck,
  User,
} from 'lucide-react';
import {
  StoreProvider,
  useCampusStore,
  getCollegeWorkerEffectiveModules,
  AppShell,
  LoginScreen,
  ProfileSection,
  EmptyState,
} from '@campus/shared-core';
import HostelDesk from './pages/HostelDesk.jsx';
import MessDesk from './pages/MessDesk.jsx';
import BusDesk from './pages/BusDesk.jsx';
import AmbulanceDesk from './pages/AmbulanceDesk.jsx';
import WorkerDutiesRules from './pages/WorkerDutiesRules.jsx';

function CollegeWorkerWorkspace() {
  const { currentUser, db } = useCampusStore();
  const [tab, setTab] = useState('');

  if (!currentUser) {
    return (
      <LoginScreen
        portalId="worker"
        heading="College Worker Portal Login"
        tagline="Dedicated workspace for Hostel Wardens/Head/Managers, Mess Staff, Bus Drivers, Ambulance Drivers & Campus Workers — roles & rules governed by Master Portal"
      />
    );
  }

  const worker = (db.collegeWorkers || []).find((w) => w.id === currentUser.refId);
  const allowedModules = worker
    ? getCollegeWorkerEffectiveModules(db, worker)
    : getCollegeWorkerEffectiveModules(db, { role: currentUser.subRole, roles: [currentUser.subRole] });

  const pendingTasks = (db.workerTasks || []).filter(
    (t) => t.status !== 'Completed' && (!t.assignedToId || t.assignedToId === currentUser.refId)
  ).length;
  const hostelCount = (db.students || []).filter((s) => s.requiresHostel).length;
  const messCount = (db.students || []).filter((s) => s.requiresMess).length;
  const busCount = (db.students || []).filter((s) => s.requiresBus).length;

  const MODULE_TABS = [
    { id: 'worker_hostel', label: 'Hostel Desk & Residents', icon: Building2, badge: hostelCount },
    { id: 'worker_mess', label: 'Mess Desk (Requirement-Based)', icon: Utensils, badge: messCount },
    { id: 'worker_bus', label: 'College Bus & Trips', icon: Bus, badge: busCount },
    { id: 'worker_ambulance', label: 'Ambulance & Emergency', icon: Ambulance },
    { id: 'worker_tasks', label: 'Duties, Shift, Gate & Rules', icon: ClipboardCheck, badge: pendingTasks },
  ];

  const visibleTabs = MODULE_TABS.filter((m) => allowedModules.includes(m.id) || m.id === 'worker_tasks');
  const defaultTab = visibleTabs[0]?.id || 'profile';
  const activeTab = (tab && (tab === 'profile' || visibleTabs.some((t) => t.id === tab))) ? tab : defaultTab;

  const roleBadge = worker?.roles?.length ? worker.roles.join(' + ') : currentUser.subRole;

  const navGroups = [
    ...(visibleTabs.length
      ? [{ label: `Allotted Worker Desk (${roleBadge})`, items: visibleTabs }]
      : []),
    {
      label: 'Account',
      items: [{ id: 'profile', label: 'My Profile & GitHub Sync', icon: User }],
    },
  ];

  return (
    <AppShell
      portalId="worker"
      roleBadge={roleBadge}
      icon={HardHat}
      navGroups={navGroups}
      activeTab={activeTab}
      onTabChange={setTab}
    >
      {visibleTabs.length === 0 && activeTab !== 'profile' && (
        <EmptyState
          title="No Worker Modules Allotted Yet"
          message="Ask Master Portal Administration to allot a College Worker Role (Hostel, Mess, Bus Driver, Ambulance Driver, or Tasks) to your account."
        />
      )}
      {activeTab === 'worker_hostel' && <HostelDesk worker={worker} />}
      {activeTab === 'worker_mess' && <MessDesk worker={worker} />}
      {activeTab === 'worker_bus' && <BusDesk worker={worker} />}
      {activeTab === 'worker_ambulance' && <AmbulanceDesk worker={worker} />}
      {activeTab === 'worker_tasks' && <WorkerDutiesRules worker={worker} />}
      {activeTab === 'profile' && <ProfileSection />}
    </AppShell>
  );
}

export default function App() {
  return (
    <StoreProvider portalRole="worker">
      <CollegeWorkerWorkspace />
    </StoreProvider>
  );
}
