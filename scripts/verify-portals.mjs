import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const portals = ['founder-app', 'master-app', 'college-app', 'teacher-app', 'student-app', 'worker-app'];
let passed = 0;
let failed = 0;

function check(name, ok, detail = '') {
  if (ok) {
    console.log(`  [PASS] ${name}`);
    passed += 1;
  } else {
    console.error(`  [FAIL] ${name}${detail ? ` — ${detail}` : ''}`);
    failed += 1;
  }
}

function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === 'node_modules' || ent.name === 'dist' || ent.name === 'dist-pages' || ent.name === '.git') continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

console.log('\n=== Campus Sync Portal v19 — 6-Portal Automated Software Test Suite ===\n');

const allFiles = walk(root);
const jsFiles = allFiles.filter((f) => /\.(js|jsx|mjs)$/.test(f));
const jsxFiles = allFiles.filter((f) => f.endsWith('.jsx'));
const jsonFiles = allFiles.filter((f) => /\.(json|webmanifest)$/.test(f));

// 1. JSON & Webmanifest integrity
const badJson = [];
for (const f of jsonFiles) {
  try {
    JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch (e) {
    badJson.push(`${path.relative(root, f)}: ${e.message}`);
  }
}
check(`All ${jsonFiles.length} JSON & Webmanifest files valid`, badJson.length === 0, badJson.join('; '));

// 2. Shared-core exports & app imports parity
const indexSrc = fs.readFileSync(path.join(root, 'packages/shared-core/src/index.js'), 'utf8');
const exported = new Set();
for (const m of indexSrc.matchAll(/export\s*\{([^}]+)\}/g)) {
  for (const sym of m[1].split(',')) {
    const clean = sym.trim().split(/\s+as\s+/).pop().trim();
    if (clean) exported.add(clean);
  }
}
const badCoreImports = [];
for (const f of jsFiles) {
  if (!f.includes(`${path.sep}apps${path.sep}`)) continue;
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/import\s*\{([^}]+)\}\s*from\s*'@campus\/shared-core'/g)) {
    for (const sym of m[1].split(',')) {
      const clean = sym.trim().split(/\s+as\s+/)[0].trim();
      if (clean && !exported.has(clean)) badCoreImports.push(`${path.relative(root, f)} -> ${clean}`);
    }
  }
}
check(`Shared-core export/import parity (${exported.size} exports)`, badCoreImports.length === 0, badCoreImports.join(', '));

// 3. Relative imports exist
const badRel = [];
for (const f of jsFiles) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/from\s*'(\.[^']+)'/g)) {
    const target = path.resolve(path.dirname(f), m[1]);
    if (!fs.existsSync(target)) badRel.push(`${path.relative(root, f)} -> ${m[1]}`);
  }
}
check('All relative module imports resolve on disk', badRel.length === 0, badRel.join(', '));

// 4. JSX tag balance across all 6 portals
const tagBugs = [];
for (const tag of ['form', 'table', 'thead', 'tbody', 'select', 'Modal']) {
  const reOpen = new RegExp(`<${tag}(?=[\\s>])`, 'g');
  const reSelf = new RegExp(`<${tag}\\b[^<>]*/>`, 'g');
  const reClose = new RegExp(`</${tag}>`, 'g');
  for (const f of jsxFiles) {
    const src = fs.readFileSync(f, 'utf8');
    const opens = (src.match(reOpen) || []).length;
    const selfs = (src.match(reSelf) || []).length;
    const closes = (src.match(reClose) || []).length;
    if (opens - selfs !== closes) tagBugs.push(`${path.relative(root, f)} <${tag}>`);
  }
}
check(`JSX structural tag balance across ${jsxFiles.length} JSX files`, tagBugs.length === 0, tagBugs.join(', '));

// 5. All 6 portals entrypoints & required features
for (const p of portals) {
  const appPath = path.join(root, 'apps', p, 'src', 'App.jsx');
  const src = fs.existsSync(appPath) ? fs.readFileSync(appPath, 'utf8') : '';
  check(`Portal ${p}: App.jsx + StoreProvider + ProfileSection`, src.includes('StoreProvider') && src.includes('ProfileSection'));
}

// 6. Core business rules
const custSel = fs.readFileSync(path.join(root, 'packages/shared-core/src/components/CustomizableSelect.jsx'), 'utf8');
check('Master-only customize button rule in CustomizableSelect', custSel.includes("portalRole === 'master'"));

const subMgr = fs.readFileSync(path.join(root, 'apps/master-app/src/pages/SubjectMasterManager.jsx'), 'utf8');
const hodSub = fs.readFileSync(path.join(root, 'apps/teacher-app/src/hod/HodSubjectsTimetable.jsx'), 'utf8');
const colAdm = fs.readFileSync(path.join(root, 'apps/college-app/src/pages/AdminOperations.jsx'), 'utf8');
check('Subject Master Catalog wired into Master, HOD & College allotment selects',
  subMgr.includes('subjectCatalog') && hodSub.includes('subjectCatalog') && colAdm.includes('subjectCatalog')
);

const shell = fs.readFileSync(path.join(root, 'packages/shared-core/src/components/AppShell.jsx'), 'utf8');
const prof = fs.readFileSync(path.join(root, 'packages/shared-core/src/components/ProfileSection.jsx'), 'utf8');
check('GitHub Synced tag kept strictly in ProfileSection (removed from AppShell)', !shell.includes('GitHub Synced') && prof.includes('GitHub Synced'));
check('Connected Apps hidden outside Founder/Master/College', shell.includes("['founder', 'master', 'college'].includes(portalId)"));

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
