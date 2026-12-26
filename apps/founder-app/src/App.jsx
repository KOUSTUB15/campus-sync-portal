import React, { useState } from 'react';
import {
  ShieldCheck,
  Compass,
  Building2,
  Layers,
  Send,
  User,
} from 'lucide-react';
import {
  StoreProvider,
  useCampusStore,
  AppShell,
  LoginScreen,
  ProfileSection,
} from '@campus/shared-core';
import FounderDashboard from './pages/FounderDashboard.jsx';
import CollegeOnboardingManager from './pages/CollegeOnboardingManager.jsx';
import CollegeDataExplorer from './pages/CollegeDataExplorer.jsx';
import PlatformBroadcastAudit from './pages/PlatformBroadcastAudit.jsx';

function FounderWorkspace() {
  const { currentUser, platform } = useCampusStore();
  const [tab, setTab] = useState('dashboard');

  if (!currentUser) {
    return (
      <LoginScreen
        portalId="founder"
        heading="Founder Super-Admin Login"
        tagline="Central control over all onboarded colleges, licenses, Master Portal credentials & live cross-college data"
      />
    );
  }

  const navGroups = [
    {
      label: 'Founder Control',
      items: [
        { id: 'dashboard', label: 'Platform Overview', icon: Compass },
        { id: 'colleges', label: 'Onboard & Manage Colleges', icon: Building2, badge: (platform.colleges || []).length },
        { id: 'explorer', label: 'Inspect College Data', icon: Layers },
        { id: 'broadcast', label: 'Notices, Audit & Backups', icon: Send, badge: (platform.platformAuditLogs || []).length },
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
    <AppShell
      portalId="founder"
      roleBadge="Platform Founder"
      icon={ShieldCheck}
      navGroups={navGroups}
      activeTab={tab}
      onTabChange={setTab}
    >
      {tab === 'dashboard' && <FounderDashboard onNavigate={setTab} />}
      {tab === 'colleges' && <CollegeOnboardingManager onNavigate={setTab} />}
      {tab === 'explorer' && <CollegeDataExplorer />}
      {tab === 'broadcast' && <PlatformBroadcastAudit />}
      {tab === 'profile' && <ProfileSection />}
    </AppShell>
  );
}

export default function App() {
  return (
    <StoreProvider portalRole="founder">
      <FounderWorkspace />
    </StoreProvider>
  );
}
