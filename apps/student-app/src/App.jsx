import React, { useState } from 'react';
import { GraduationCap, BookOpen, ClipboardCheck, Award, Building2, FileCheck2, MessageSquare, User } from 'lucide-react';
import { StoreProvider, useCampusStore, isReplacementActive, AppShell, LoginScreen, ProfileSection } from '@campus/shared-core';
import SemesterHub from './pages/SemesterHub.jsx';
import QuizzesAssignments from './pages/QuizzesAssignments.jsx';
import ResultsProjectsServices from './pages/ResultsProjectsServices.jsx';
import CampusServices from './pages/CampusServices.jsx';
import StudentExtras from './pages/StudentExtras.jsx';
import CertificateRequests from './pages/CertificateRequests.jsx';

function StudentWorkspace() {
  const { currentUser, db } = useCampusStore();
  const [tab, setTab] = useState('hub');

  if (!currentUser) {
    return (
      <LoginScreen
        portalId="student"
        heading="Student Portal Login"
        tagline="Access subjects, timetable, class replacement notices, quizzes, assignments &amp; results"
      />
    );
  }

  const student = db.students.find((s) => s.usn === currentUser.refId);
  const activeQuizzes = student ? db.quizzes.filter((q) => q.semester === student.semester && q.isActive).length : 0;
  const activeReps = student
    ? (db.classReplacements || []).filter((r) => isReplacementActive(r) && (!r.semester || r.semester === student.semester) && (!r.dept || r.dept === student.dept)).length
    : 0;

  const navGroups = [
    {
      label: student ? `${student.semester} (${student.eligibilityStatus})` : 'Student Hub',
      items: [
        { id: 'hub', label: 'Subjects, Timetable & Alerts', icon: BookOpen, badge: activeReps },
        { id: 'qa', label: 'Quizzes & Assignments', icon: ClipboardCheck, badge: activeQuizzes },
        { id: 'results', label: 'Results, Projects & Requests', icon: Award },
        { id: 'facilities', label: 'Hostel, Mess & Bus', icon: Building2 },
        { id: 'certificates', label: 'Certificates & Requests', icon: FileCheck2, badge: student ? db.certificates.filter((c) => c.usn === student.usn).length : 0 },
        { id: 'extras', label: 'Events, Requests & Fees', icon: MessageSquare, badge: (db.campusEvents || []).length },
      ],
    },
    {
      label: 'Account',
      items: [{ id: 'profile', label: 'My Profile & GitHub Sync', icon: User }],
    },
  ];

  return (
    <AppShell
      portalId="student"
      roleBadge={student?.eligibilityStatus === 'Year Back' ? `Year Back • Yr ${student.academicYearLevel}` : `${student?.semester || 'Student'}`}
      icon={GraduationCap}
      navGroups={navGroups}
      activeTab={tab}
      onTabChange={setTab}
    >
      {tab === 'hub' && <SemesterHub onNavigate={setTab} />}
      {tab === 'qa' && <QuizzesAssignments />}
      {tab === 'results' && <ResultsProjectsServices />}
      {tab === 'facilities' && <CampusServices />}
      {tab === 'certificates' && <CertificateRequests />}
      {tab === 'extras' && <StudentExtras />}
      {tab === 'profile' && <ProfileSection />}
    </AppShell>
  );
}

export default function App() {
  return (
    <StoreProvider portalRole="student">
      <StudentWorkspace />
    </StoreProvider>
  );
}
