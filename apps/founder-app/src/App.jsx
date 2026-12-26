import React, { useState } from 'react';
import {
  ShieldCheck,
  Compass,
  Building2,
  MessageSquare,
  Wrench,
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
import FounderRequestsManager from './pages/FounderRequestsManager.jsx';
import FounderCustomizationCenter from './pages/FounderCustomizationCenter.jsx';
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
        tagline="Central control over all onboarded colleges, licenses, Master Portal requests, customizations & live cross-college data"
      />
    );
  }

  const pendingReqs = (platform.founderUpdateRequests || []).filter((r) => /pending|review|progress/i.test(r.status || '')).length;

  const navGroups = [
    {
      label: 'Founder Control',
      items: [
        { id: 'dashboard', label: 'Platform Overview', icon: Compass },
        { id: 'colleges', label: 'Onboard & Manage Colleges', icon: Building2, badge: (platform.colleges || []).length },
        { id: 'requests', label: 'Master Portal Requests', icon: MessageSquare, badge: pendingReqs },
        { id: 'customization', label: 'Founder Customization', icon: Wrench },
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
      {tab === 'requests' && <FounderRequestsManager onNavigate={setTab} />}
      {tab === 'customization' && <FounderCustomizationCenter />}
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
