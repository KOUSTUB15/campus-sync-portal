// ZERO DEMO DATA: All real records are entered by users across the 4 portals.

export const EDUCATION_FIELDS = {
  Engineering: {
    label: 'Engineering & Technology',
    idLabel: 'USN',
    deptLabel: 'Department',
    termLabel: 'Semester',
    subjectLabel: 'Subject',
    practicalLabel: 'Lab',
    projectLabel: 'Project',
    semesters: ['1st Sem', '2nd Sem', '3rd Sem', '4th Sem', '5th Sem', '6th Sem', '7th Sem', '8th Sem'],
  },
  Medical: {
    label: 'Medical / MBBS / Allied Health',
    idLabel: 'Reg. No',
    deptLabel: 'Speciality / Dept',
    termLabel: 'Phase / Prof',
    subjectLabel: 'Discipline / Subject',
    practicalLabel: 'Clinical Posting',
    projectLabel: 'Case Study / Research',
    semesters: ['1st Prof', '2nd Prof', '3rd Prof (Part 1)', '3rd Prof (Part 2)', 'Internship'],
  },
  Law: {
    label: 'Law (LLB / BA LLB)',
    idLabel: 'Enrollment No',
    deptLabel: 'Faculty / Stream',
    termLabel: 'Semester',
    subjectLabel: 'Law Paper',
    practicalLabel: 'Moot Court / Clinic',
    projectLabel: 'Legal Research',
    semesters: ['1st Sem', '2nd Sem', '3rd Sem', '4th Sem', '5th Sem', '6th Sem', '7th Sem', '8th Sem', '9th Sem', '10th Sem'],
  },
  ArtsScienceCommerce: {
    label: 'Arts, Science & Commerce (BA / BSc / BCom)',
    idLabel: 'Roll No',
    deptLabel: 'Department',
    termLabel: 'Semester',
    subjectLabel: 'Paper / Subject',
    practicalLabel: 'Practical / Seminar',
    projectLabel: 'Dissertation / Project',
    semesters: ['1st Sem', '2nd Sem', '3rd Sem', '4th Sem', '5th Sem', '6th Sem'],
  },
  Management: {
    label: 'Management (BBA / MBA)',
    idLabel: 'Roll No',
    deptLabel: 'Specialization',
    termLabel: 'Term',
    subjectLabel: 'Course',
    practicalLabel: 'Case Workshop',
    projectLabel: 'Capstone / SIP',
    semesters: ['Term 1', 'Term 2', 'Term 3', 'Term 4', 'Term 5', 'Term 6'],
  },
  PharmacyNursing: {
    label: 'Pharmacy / Nursing / Dental',
    idLabel: 'Reg. No',
    deptLabel: 'Department',
    termLabel: 'Semester',
    subjectLabel: 'Subject',
    practicalLabel: 'Lab / Ward Posting',
    projectLabel: 'Clinical Project',
    semesters: ['1st Sem', '2nd Sem', '3rd Sem', '4th Sem', '5th Sem', '6th Sem', '7th Sem', '8th Sem'],
  },
  Custom: {
    label: 'Custom / Multi-Disciplinary',
    idLabel: 'Student ID',
    deptLabel: 'Department',
    termLabel: 'Term',
    subjectLabel: 'Course / Subject',
    practicalLabel: 'Practical',
    projectLabel: 'Project',
    semesters: ['Term 1', 'Term 2', 'Term 3', 'Term 4', 'Term 5', 'Term 6', 'Term 7', 'Term 8'],
  },
};

export const OFFICE_MODULES = [
  { id: 'admissions', label: 'Admissions, Students & Staff Credentials', desc: 'Complete student admission forms, documents, and portal logins' },
  { id: 'finance', label: 'Accountant — Fees, Salaries & Ledger', desc: 'Collect fees, issue receipts, track scholarships, salaries & expenses' },
  { id: 'duties', label: 'Peon / Support Staff — Campus Duties', desc: 'View & complete assigned office/campus tasks and errands' },
  { id: 'library', label: 'Librarian — Books & Issue/Return', desc: 'View available books from Master and manage student issues/returns' },
  { id: 'certificates', label: 'Certificates (Upload / Edit / Delete)', desc: 'Upload official signed Bonafide, TC, NOC & Study certificates' },
  { id: 'academics', label: 'Subjects, Meetings, Calendar & Task Assign', desc: 'Allot subjects, schedule meetings, edit term calendar & assign staff tasks' },
  { id: 'outcomes', label: 'Exam Passed, Backlogs & Year Back', desc: 'Consolidated exam outcomes and analytics' },
  { id: 'research', label: 'Faculty Research & Publications', desc: 'Inspect journals, conferences & patents published by faculty' },
];

export const DEFAULT_OFFICE_ROLE_TEMPLATES = [
  { name: 'College Admin', description: 'Full College Office administration access', modules: ['admissions', 'finance', 'duties', 'library', 'certificates', 'academics', 'outcomes', 'research'] },
  { name: 'Accountant', description: 'Fee collection, receipts, salaries, scholarships & finance ledger', modules: ['finance'] },
  { name: 'Peon', description: 'Campus support duties, room prep & office errands', modules: ['duties'] },
  { name: 'Clerk', description: 'Student admissions, documents, credentials & certificates', modules: ['admissions', 'certificates'] },
  { name: 'Librarian', description: 'Library catalog & book issue/return management', modules: ['library'] },
];

export const EMPTY_DB = {
  version: '7.0.0',
  initialized: false,
  masterSettings: {
    institutionName: '',
    institutionCode: '',
    educationField: 'Engineering',
    terminology: {
      idLabel: 'USN',
      deptLabel: 'Department',
      termLabel: 'Semester',
      subjectLabel: 'Subject',
      practicalLabel: 'Lab',
      projectLabel: 'Project',
    },
    academicYear: '2026-2027',
    activeSemester: '1st Sem',
    semesters: ['1st Sem', '2nd Sem', '3rd Sem', '4th Sem', '5th Sem', '6th Sem', '7th Sem', '8th Sem'],
    minAttendancePercent: 75,
    passPercent: 40,
    maxMarks: 100,
    masterProfile: {
      dob: '',
      gender: '',
      bloodGroup: '',
      address: '',
      documents: [],
    },
  },
  users: [],
  departments: [],
  officeRoles: [],
  officeWorkers: [],
  teachers: [],
  students: [],
  libraryBooks: [],
  libraryIssues: [],
  subjects: [],
  facultyMeetings: [],
  semesterCalendar: [],
  globalNotices: [],
  studentNotifications: [],
  certificates: [],
  hallTickets: [],
  examRoles: [],
  exams: [],
  timetable: {
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    slots: ['09:00 - 10:00', '10:00 - 11:00', '11:15 - 12:15', '12:15 - 01:15', '02:00 - 03:00', '03:00 - 04:00'],
    entries: [],
  },
  syllabusLogs: [],
  attendanceLogs: [],
  subjectMarks: [],
  studentSemesterResults: [],
  quizzes: [],
  assignments: [],
  projectGroups: [],
  leaves: [],
  classReplacements: [],
  startups: [],
  researchPapers: [],
  financeRecords: [],
  officeTasks: [],
  otpLogs: [],
};

export function getTerminology(db) {
  const preset = EDUCATION_FIELDS[db?.masterSettings?.educationField] || EDUCATION_FIELDS.Engineering;
  return {
    idLabel: db?.masterSettings?.terminology?.idLabel || preset.idLabel,
    deptLabel: db?.masterSettings?.terminology?.deptLabel || preset.deptLabel,
    termLabel: db?.masterSettings?.terminology?.termLabel || preset.termLabel,
    subjectLabel: db?.masterSettings?.terminology?.subjectLabel || preset.subjectLabel,
    practicalLabel: db?.masterSettings?.terminology?.practicalLabel || preset.practicalLabel,
    projectLabel: db?.masterSettings?.terminology?.projectLabel || preset.projectLabel,
  };
}

export function semesterToYearLevel(sem, semestersList) {
  const list = Array.isArray(semestersList) && semestersList.length
    ? semestersList
    : ['1st Sem', '2nd Sem', '3rd Sem', '4th Sem', '5th Sem', '6th Sem', '7th Sem', '8th Sem'];
  const idx = list.indexOf(sem);
  if (idx < 0) return 1;
  // If terms look like Prof / Year (<= 5 entries without "Sem"), map 1-to-1; else 2 terms per year
  if (list.length <= 5 && !sem.toLowerCase().includes('sem')) return idx + 1;
  return Math.floor(idx / 2) + 1;
}

export function yearLevelToSemesters(yearLevel, semestersList) {
  const list = Array.isArray(semestersList) && semestersList.length
    ? semestersList
    : ['1st Sem', '2nd Sem', '3rd Sem', '4th Sem', '5th Sem', '6th Sem', '7th Sem', '8th Sem'];
  const y = Math.max(1, Number(yearLevel) || 1);
  if (list.length <= 5 && !list[0]?.toLowerCase().includes('sem')) {
    return [list[Math.min(y - 1, list.length - 1)]];
  }
  const start = (y - 1) * 2;
  const slice = list.slice(start, start + 2);
  return slice.length ? slice : [list[list.length - 1]];
}

// Compute all effective College Portal modules for an office worker (supports multi-role + custom roles + extra work)
export function getWorkerEffectiveModules(db, worker) {
  if (!worker) return [];
  const assignedRoles = Array.isArray(worker.roles) && worker.roles.length
    ? worker.roles
    : worker.role
      ? [worker.role]
      : [];

  const moduleSet = new Set(Array.isArray(worker.extraModules) ? worker.extraModules : []);

  assignedRoles.forEach((roleName) => {
    const custom = (db.officeRoles || []).find((r) => r.name.toLowerCase() === roleName.toLowerCase());
    if (custom && Array.isArray(custom.modules)) {
      custom.modules.forEach((m) => moduleSet.add(m));
      return;
    }
    const fallback = DEFAULT_OFFICE_ROLE_TEMPLATES.find((r) => r.name.toLowerCase() === roleName.toLowerCase());
    if (fallback) {
      fallback.modules.forEach((m) => moduleSet.add(m));
    }
  });

  return Array.from(moduleSet);
}

export function isReplacementActive(rep) {
  return Boolean(rep && rep.status === 'Active' && !rep.returnedAt);
}
