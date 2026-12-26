export const PORTAL_CONFIG = {
  founder: { id: 'founder', title: 'Founder Portal', subtitle: 'Multi-College Super Admin', devPort: 5175, slug: 'founder' },
  master: { id: 'master', title: 'Master Portal', subtitle: 'Institution & System Control', devPort: 5170, slug: 'master' },
  college: { id: 'college', title: 'College Portal', subtitle: 'Office & Administration', devPort: 5171, slug: 'college' },
  teacher: { id: 'teacher', title: 'Teachers Portal', subtitle: 'HOD & Faculty Workspace', devPort: 5172, slug: 'teacher' },
  student: { id: 'student', title: 'Student Portal', subtitle: 'Semester Learners Hub', devPort: 5173, slug: 'student' },
  worker: { id: 'worker', title: 'College Worker Portal', subtitle: 'Hostel, Mess, Bus & Ambulance', devPort: 5174, slug: 'worker' },
};

export function getCollegeCodeFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get('college') || '').trim().toUpperCase();
  } catch {
    return '';
  }
}

export function getPortalUrl(targetId, currentId, collegeCode = '') {
  const cfg = PORTAL_CONFIG[targetId];
  if (!cfg) return '#';
  const code = targetId === 'founder' ? '' : (collegeCode || getCollegeCodeFromUrl()).trim().toUpperCase();
  const query = code ? `?college=${encodeURIComponent(code)}` : '';
  const { protocol, hostname, port, pathname } = window.location;
  if ((hostname === 'localhost' || hostname === '127.0.0.1') && ['5170', '5171', '5172', '5173', '5174', '5175'].includes(port)) {
    return `${protocol}//${hostname}:${cfg.devPort}/${cfg.slug}/${query}`;
  }
  const currentSlug = PORTAL_CONFIG[currentId]?.slug || currentId;
  const regex = new RegExp(`/${currentSlug}(/.*)?$`);
  if (regex.test(pathname)) {
    const prefix = pathname.replace(regex, '');
    return `${window.location.origin}${prefix}/${cfg.slug}/${query}`;
  }
  return `/${cfg.slug}/${query}`;
}
