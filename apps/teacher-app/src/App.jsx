import React, { useState } from 'react';
import { Users, BookOpen, Award, ClipboardCheck, FileSpreadsheet, FolderGit2, RefreshCw, Layers, MessageSquare, User } from 'lucide-react';
import {
  StoreProvider,
  useCampusStore,
  getTerminology,
  getTeacherEffectiveModules,
  isReplacementActive,
  AppShell,
  LoginScreen,
  ProfileSection,
  EmptyState,
} from '@campus/shared-core';
import HodSubjectsTimetable from './hod/HodSubjectsTimetable.jsx';
import HodBatches from './hod/HodBatches.jsx';
import HodExamsEligibility from './hod/HodExamsEligibility.jsx';
import HodOperations from './hod/HodOperations.jsx';
import FacultySubjectsWork from './faculty/FacultySubjectsWork.jsx';
import FacultyQuizzesAssignments from './faculty/FacultyQuizzesAssignments.jsx';
import FacultyProjectsResearch from './faculty/FacultyProjectsResearch.jsx';
import ClassReplacementCenter from './shared/ClassReplacementCenter.jsx';
import TeacherHubExtras from './shared/TeacherHubExtras.jsx';

function TeacherWorkspace() {
  const { currentUser, db } = useCampusStore();
  const terms = getTerminology(db);
  const [tab, setTab] = useState('');

  if (!currentUser) {
    return (
      <LoginScreen
        portalId="teacher"
        heading="Teachers Portal Login"
        tagline="Customizable Teacher Roles (HOD, Faculty, Instructors &amp; Coordinators) with Class &amp; Practical Batch Management"
      />
    );
  }

  const teacherRec = db.teachers.find((t) => t.id === currentUser.refId);
  const allowedModules = teacherRec
    ? getTeacherEffectiveModules(db, teacherRec)
    : getTeacherEffectiveModules(db, { designation: currentUser.subRole, roles: [currentUser.subRole] });

  const roleBadge = teacherRec?.roles?.length ? teacherRec.roles.join(' + ') : currentUser.subRole;

  const incomingReps = (db.classReplacements || []).filter(
    (r) => r.replacementFacultyId === currentUser.refId && (r.status === 'Pending Colleague' || isReplacementActive(r))
  ).length;
  const pendingHodApprovals =
    db.leaves.filter((l) => l.status === 'Pending' && !l.replacementId).length +
    (db.classReplacements || []).filter((r) => r.status === 'Pending HOD').length;
  const mySubCount =
    db.subjects.filter((s) => s.facultyId === currentUser.refId).length +
    (db.classReplacements || []).filter((r) => r.replacementFacultyId === currentUser.refId && isReplacementActive(r)).length;
  const myGroupCount = db.projectGroups.filter((g) => g.facultyId === currentUser.refId).length;

  const HOD_TABS = [
    { id: 'hod_subjects', label: `${terms.subjectLabel}s & Timetable`, icon: BookOpen },
    { id: 'hod_batches', label: `Class & ${terms.practicalLabel} Batches`, icon: Layers, badge: (db.batches || []).length },
    { id: 'hod_exams', label: 'Eligibility, Year Back & Exams', icon: FileSpreadsheet },
    { id: 'hod_ops', label: `Leaves, ${terms.projectLabel}s & Startups`, icon: ClipboardCheck, badge: pendingHodApprovals },
  ].filter((t) => allowedModules.includes(t.id));

  const FAC_TABS = [
    { id: 'fac_subjects', label: `My ${terms.subjectLabel}s, Syllabus & Marks`, icon: BookOpen, badge: mySubCount },
    { id: 'fac_qa', label: 'Quizzes & Assignments', icon: ClipboardCheck },
    { id: 'fac_replace', label: 'Class Replacements & Leave', icon: RefreshCw, badge: incomingReps },
    { id: 'fac_projects', label: `${terms.projectLabel}s, Incubation & Research`, icon: FolderGit2, badge: myGroupCount },
  ].filter((t) => allowedModules.includes(t.id));

  const allVisibleIds = [...HOD_TABS, ...FAC_TABS].map((t) => t.id);
  const defaultTab = allVisibleIds[0] || 'profile';
  const activeTab = tab && (tab === 'profile' || tab === 'teacher_extras' || allVisibleIds.includes(tab)) ? tab : defaultTab;

  const navGroups = [
    ...(HOD_TABS.length ? [{ label: 'Department & Batch Control', items: HOD_TABS }] : []),
    ...(FAC_TABS.length ? [{ label: 'Teaching & Academic Work', items: FAC_TABS }] : []),
    { label: 'Campus & Support', items: [{ id: 'teacher_extras', label: 'Broadcasts, Requests & Buildings', icon: MessageSquare }] },
    { label: 'Account', items: [{ id: 'profile', label: 'My Profile & GitHub Sync', icon: User }] },
  ];

  const hasHodAuthority = HOD_TABS.length > 0;

  return (
    <AppShell
      portalId="teacher"
      roleBadge={roleBadge}
      icon={hasHodAuthority ? Users : Award}
      navGroups={navGroups}
      activeTab={activeTab}
      onTabChange={setTab}
    >
      {allVisibleIds.length === 0 && activeTab !== 'profile' && activeTab !== 'teacher_extras' && (
        <EmptyState title="No Teacher Portal Modules Allotted" message="Ask Master Portal to assign modules to your custom Teacher Role." />
      )}
      {activeTab === 'hod_subjects' && <HodSubjectsTimetable />}
      {activeTab === 'hod_batches' && <HodBatches />}
      {activeTab === 'hod_exams' && <HodExamsEligibility />}
      {activeTab === 'hod_ops' && <HodOperations />}
      {activeTab === 'fac_subjects' && <FacultySubjectsWork />}
      {activeTab === 'fac_qa' && <FacultyQuizzesAssignments />}
      {activeTab === 'fac_replace' && <ClassReplacementCenter />}
      {activeTab === 'fac_projects' && <FacultyProjectsResearch />}
      {activeTab === 'teacher_extras' && <TeacherHubExtras />}
      {activeTab === 'profile' && <ProfileSection />}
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
