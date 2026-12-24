import React, { useState } from 'react';
import {
  Shield,
  Compass,
  Sliders,
  Wrench,
  Users,
  Briefcase,
  HardHat,
  MessageSquare,
  Layers,
  FileText,
  BookOpen,
  Cloud,
  User,
} from 'lucide-react';
import { StoreProvider, useCampusStore, AppShell, LoginScreen, ProfileSection } from '@campus/shared-core';
import Dashboard from './pages/Dashboard.jsx';
import InstitutionSettings from './pages/InstitutionSettings.jsx';
import CustomizationCenter from './pages/CustomizationCenter.jsx';
import PeopleManager from './pages/PeopleManager.jsx';
import OfficeRolesManager from './pages/OfficeRolesManager.jsx';
import WorkerRolesRulesManager from './pages/WorkerRolesRulesManager.jsx';
import CampusCommandHub from './pages/CampusCommandHub.jsx';
import MasterAllOps from './pages/MasterAllOps.jsx';
import ReportsManager from './pages/ReportsManager.jsx';
import LibraryMaster from './pages/LibraryMaster.jsx';
import NoticesSync from './pages/NoticesSync.jsx';

function MasterWorkspace() {
  const { currentUser, db } = useCampusStore();
  const [tab, setTab] = useState('dashboard');

  if (!currentUser) {
    return (
      <LoginScreen
        portalId="master"
        heading="Master Portal Login"
        tagline="Full institutional control across all 5 portals — Master, College, Teachers, Student & College Worker"
      />
    );
  }

  const navGroups = [
    {
      label: 'Master Control',
      items: [
        { id: 'dashboard', label: 'Portal Hub & Overview', icon: Compass },
        { id: 'settings', label: 'Institution & Field', icon: Sliders },
        { id: 'customization', label: 'Customization Center', icon: Wrench },
        { id: 'people', label: 'Students, Teachers & Workers', icon: Users, badge: db.users.length },
        { id: 'roles', label: 'Office & Teacher Roles', icon: Briefcase, badge: (db.officeRoles || []).length + (db.teacherRoles || []).length },
        { id: 'worker_mgmt', label: 'College Workers & Rules', icon: HardHat, badge: (db.collegeWorkers || []).length },
        { id: 'command', label: 'Helpdesk, Events & Gate', icon: MessageSquare, badge: (db.grievances || []).filter((g) => g.status !== 'Resolved').length },
        { id: 'allops', label: 'All-Portal Operations', icon: Layers },
        { id: 'reports', label: 'Reports & PDF View', icon: FileText },
        { id: 'library', label: 'Library Available Books', icon: BookOpen },
        { id: 'sync', label: 'Notices & GitHub Sync', icon: Cloud },
      ],
    },
    {
      label: 'Account',
      items: [
        { id: 'profile', label: 'My Profile', icon: User },
      ],
    },
  ];

  return (
    <AppShell portalId="master" icon={Shield} navGroups={navGroups} activeTab={tab} onTabChange={setTab}>
      {tab === 'dashboard' && <Dashboard onNavigate={setTab} />}
      {tab === 'settings' && <InstitutionSettings onNavigate={setTab} />}
      {tab === 'customization' && <CustomizationCenter />}
      {tab === 'people' && <PeopleManager />}
      {tab === 'roles' && <OfficeRolesManager />}
      {tab === 'worker_mgmt' && <WorkerRolesRulesManager />}
      {tab === 'command' && <CampusCommandHub />}
      {tab === 'allops' && <MasterAllOps />}
      {tab === 'reports' && <ReportsManager />}
      {tab === 'library' && <LibraryMaster />}
      {tab === 'sync' && <NoticesSync />}
      {tab === 'profile' && <ProfileSection />}
    </AppShell>
  );
}

export default function App() {
  return (
    <StoreProvider portalRole="master">
      <MasterWorkspace />
    </StoreProvider>
  );
}
