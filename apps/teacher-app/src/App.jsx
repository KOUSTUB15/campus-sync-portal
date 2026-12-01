import React, { useState } from 'react';
import { Users, BookOpen, Award, ClipboardCheck, FileSpreadsheet, FolderGit2, RefreshCw, User } from 'lucide-react';
import { StoreProvider, useCampusStore, isReplacementActive, AppShell, LoginScreen, ProfileSection } from '@campus/shared-core';
import HodSubjectsTimetable from './hod/HodSubjectsTimetable.jsx';
import HodExamsEligibility from './hod/HodExamsEligibility.jsx';
import HodOperations from './hod/HodOperations.jsx';
import FacultySubjectsWork from './faculty/FacultySubjectsWork.jsx';
import FacultyQuizzesAssignments from './faculty/FacultyQuizzesAssignments.jsx';
import FacultyProjectsResearch from './faculty/FacultyProjectsResearch.jsx';
import ClassReplacementCenter from './shared/ClassReplacementCenter.jsx';

function TeacherWorkspace() {
  const { currentUser, db } = useCampusStore();
  const [tab, setTab] = useState('default');

  if (!currentUser) {
    return (
      <LoginScreen
        portalId="teacher"
        heading="Teachers Portal Login (HOD &amp; Faculty)"
        tagline="HODs receive department control; Faculty receive their allotted subject workspace &amp; replacement duties"
      />
    );
  }

  const incomingReps = (db.classReplacements || []).filter(
    (r) => r.replacementFacultyId === currentUser.refId && (r.status === 'Pending Colleague' || isReplacementActive(r))
  ).length;

  // STRICT SPLIT: HOD vs FACULTY
  if (currentUser.subRole === 'HOD') {
    const active = tab === 'default' ? 'subjects' : tab;
    const pendingHodApprovals =
      db.leaves.filter((l) => l.status === 'Pending' && !l.replacementId).length +
      (db.classReplacements || []).filter((r) => r.status === 'Pending HOD').length;

    const navGroups = [
      {
        label: 'HOD Control Panel',
        items: [
          { id: 'subjects', label: 'Subjects & Editable Timetable', icon: BookOpen },
          { id: 'exams', label: 'Eligibility, Year Back & Exams', icon: FileSpreadsheet },
          { id: 'ops', label: 'Leaves, Projects & Startups', icon: ClipboardCheck, badge: pendingHodApprovals },
          { id: 'replace', label: 'My Class Replacements', icon: RefreshCw, badge: incomingReps },
        ],
      },
      {
        label: 'Account',
        items: [{ id: 'profile', label: 'My Profile', icon: User }],
      },
    ];
    return (
      <AppShell portalId="teacher" roleBadge="HOD Portal" icon={Users} navGroups={navGroups} activeTab={active} onTabChange={setTab}>
        {active === 'subjects' && <HodSubjectsTimetable />}
        {active === 'exams' && <HodExamsEligibility />}
        {active === 'ops' && <HodOperations />}
        {active === 'replace' && <ClassReplacementCenter />}
        {active === 'profile' && <ProfileSection />}
      </AppShell>
    );
  }

  // FACULTY JOB-SCOPED PORTAL
  const active = tab === 'default' ? 'work' : tab;
  const mySubCount =
    db.subjects.filter((s) => s.facultyId === currentUser.refId).length +
    (db.classReplacements || []).filter((r) => r.replacementFacultyId === currentUser.refId && isReplacementActive(r)).length;
  const myGroupCount = db.projectGroups.filter((g) => g.facultyId === currentUser.refId).length;

  const navGroups = [
    {
      label: 'Faculty Job Portal',
      items: [
        { id: 'work', label: 'My Subjects, Syllabus & Marks', icon: BookOpen, badge: mySubCount },
        { id: 'qa', label: 'Quizzes & Assignments', icon: ClipboardCheck },
        { id: 'replace', label: 'Class Replacements & Leave', icon: RefreshCw, badge: incomingReps },
        { id: 'proj', label: 'Projects, Incubation & Research', icon: FolderGit2, badge: myGroupCount },
      ],
    },
    {
      label: 'Account',
      items: [{ id: 'profile', label: 'My Profile', icon: User }],
    },
  ];

  return (
    <AppShell portalId="teacher" roleBadge="Faculty Portal" icon={Award} navGroups={navGroups} activeTab={active} onTabChange={setTab}>
      {active === 'work' && <FacultySubjectsWork />}
      {active === 'qa' && <FacultyQuizzesAssignments />}
      {active === 'replace' && <ClassReplacementCenter />}
      {active === 'proj' && <FacultyProjectsResearch />}
      {active === 'profile' && <ProfileSection />}
    </AppShell>
  );
}

export default function App() {
  return (
    <StoreProvider portalRole="teacher">
      <TeacherWorkspace />
    </StoreProvider>
  );
}
