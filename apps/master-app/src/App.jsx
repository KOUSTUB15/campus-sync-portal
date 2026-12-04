import React, { useState } from 'react';
import {
  Shield,
  Compass,
  Sliders,
  Wrench,
  Users,
  Briefcase,
  Layers,
  BookOpen,
  Cloud,
  User,
  Wallet,
  FileBarChart2,
} from 'lucide-react';
import { StoreProvider, useCampusStore, AppShell, LoginScreen, ProfileSection } from '@campus/shared-core';
import Dashboard from './pages/Dashboard.jsx';
import InstitutionSettings from './pages/InstitutionSettings.jsx';
import CustomizationMaster from './pages/CustomizationMaster.jsx';
import PeopleManager from './pages/PeopleManager.jsx';
import OfficeRolesManager from './pages/OfficeRolesManager.jsx';
import AccountantMaster from './pages/AccountantMaster.jsx';
import ReportsMaster from './pages/ReportsMaster.jsx';
import MasterAllOps from './pages/MasterAllOps.jsx';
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
        tagline="Full institutional control across all 4 portals, roles, people, customization, accountant, reports, academics &amp; library"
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
        { id: 'people', label: 'Teachers, Students & Staff', icon: Users, badge: db.users.length },
        { id: 'roles', label: 'Office & Teacher Roles', icon: Briefcase, badge: (db.officeRoles || []).length + (db.teacherRoles || []).length },
        { id: 'accountant', label: 'Accountant & Finance', icon: Wallet, badge: (db.financeRecords || []).length + (db.payrollRecords || []).length },
        { id: 'reports', label: 'Reports & Filters', icon: FileBarChart2 },
        { id: 'allops', label: 'All-Portal Operations', icon: Layers },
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
      {tab === 'customization' && <CustomizationMaster onNavigate={setTab} />}
      {tab === 'people' && <PeopleManager />}
      {tab === 'roles' && <OfficeRolesManager />}
      {tab === 'accountant' && <AccountantMaster />}
      {tab === 'reports' && <ReportsMaster onNavigate={setTab} />}
      {tab === 'allops' && <MasterAllOps />}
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
