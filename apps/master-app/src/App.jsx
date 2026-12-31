import React, { useState } from 'react';
import {
  Shield,
  Compass,
  Sliders,
  Wrench,
  Users,
  Briefcase,
  HardHat,
  Bus,
  Building2,
  Send,
  MessageSquare,
  Layers,
  FileText,
  BookOpen,
  Cloud,
  User,
} from 'lucide-react';
import {
  StoreProvider,
  useCampusStore,
  AppShell,
  LoginScreen,
  ProfileSection,
  PortalUpdateRequestDesk,
} from '@campus/shared-core';
import Dashboard from './pages/Dashboard.jsx';
import InstitutionSettings from './pages/InstitutionSettings.jsx';
import CustomizationCenter from './pages/CustomizationCenter.jsx';
import PeopleManager from './pages/PeopleManager.jsx';
import SubjectMasterManager from './pages/SubjectMasterManager.jsx';
import OfficeRolesManager from './pages/OfficeRolesManager.jsx';
import WorkerRolesRulesManager from './pages/WorkerRolesRulesManager.jsx';
import VehicleFleetManager from './pages/VehicleFleetManager.jsx';
import BuildingInfrastructureManager from './pages/BuildingInfrastructureManager.jsx';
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

  const pendingMasterRequests = (db.portalUpdateRequests || []).filter(
    (r) => r.targetTier === 'master' && /pending|escalated/i.test(r.status)
  ).length;

  const navGroups = [
    {
      label: 'Master Control',
      items: [
        { id: 'dashboard', label: 'Portal Hub & Overview', icon: Compass },
        { id: 'settings', label: 'Institution, Logo & Field', icon: Sliders },
        { id: 'customization', label: 'Customization Center', icon: Wrench },
        { id: 'people', label: 'Students, Teachers & Workers', icon: Users, badge: db.users.length },
        { id: 'subjects_master', label: 'Subjects & Allotment', icon: BookOpen, badge: (db.subjectCatalog || []).length },
        { id: 'roles', label: 'Office & Teacher Roles', icon: Briefcase, badge: (db.officeRoles || []).length + (db.teacherRoles || []).length },
        { id: 'worker_mgmt', label: 'College Workers & Rules', icon: HardHat, badge: (db.collegeWorkers || []).length },
        { id: 'vehicles', label: 'Vehicles & Maintenance', icon: Bus, badge: (db.vehicles || []).length },
        { id: 'buildings', label: 'Buildings, Hostels & Mess', icon: Building2, badge: (db.hostelBuildings || []).length + (db.collegeBuildings || []).length },
        { id: 'portal_requests', label: 'Requests (Admin ↔ Founder)', icon: Send, badge: pendingMasterRequests },
        { id: 'command', label: 'Helpdesk, Events & Gate', icon: MessageSquare, badge: (db.grievances || []).filter((g) => g.status !== 'Resolved').length },
        { id: 'allops', label: 'All-Portal Operations', icon: Layers },
        { id: 'reports', label: 'Reports & PDF View', icon: FileText },
        { id: 'library', label: 'Library Available Books', icon: BookOpen },
        { id: 'sync', label: 'Notices & Backups', icon: Cloud },
      ],
    },
    {
      label: 'Account',
      items: [
        { id: 'profile', label: 'My Profile & GitHub Sync', icon: User },
      ],
    },
  ];

  return (
    <AppShell portalId="master" icon={Shield} navGroups={navGroups} activeTab={tab} onTabChange={setTab}>
      {tab === 'dashboard' && <Dashboard onNavigate={setTab} />}
      {tab === 'settings' && <InstitutionSettings onNavigate={setTab} />}
      {tab === 'customization' && <CustomizationCenter />}
      {tab === 'people' && <PeopleManager />}
      {tab === 'subjects_master' && <SubjectMasterManager />}
      {tab === 'roles' && <OfficeRolesManager />}
      {tab === 'worker_mgmt' && <WorkerRolesRulesManager />}
      {tab === 'vehicles' && <VehicleFleetManager />}
      {tab === 'buildings' && <BuildingInfrastructureManager />}
      {tab === 'portal_requests' && <PortalUpdateRequestDesk mode="master" />}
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
