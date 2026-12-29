import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import {
  EMPTY_DB,
  EMPTY_PLATFORM,
  EDUCATION_FIELDS,
  DEFAULT_OFFICE_ROLE_TEMPLATES,
  DEFAULT_TEACHER_ROLE_TEMPLATES,
  DEFAULT_COLLEGE_WORKER_ROLE_TEMPLATES,
  createEmptyCollegeDb,
  normalizePlatformState,
  getFounderOptions,
} from './initialData.js';
import { getCollegeCodeFromUrl } from './portalUrls.js';
import {
  loadLocalState,
  saveLocalState,
  clearAllPortalAuthSessions,
  broadcastLocalUpdate,
  broadcastFactoryReset,
  subscribeLiveChannels,
  pushToLocalRelay,
  pullFromLocalRelay,
  getGitHubSyncConfig,
  saveGitHubSyncConfig,
  pushToGitHubGist,
  pullFromGitHubGist,
  createGitHubSyncGist,
} from './syncEngine.js';

const StoreContext = createContext(null);
const THEME_KEY = 'campus_portal_v3_theme';
const DENSITY_KEY = 'campus_portal_v16_density';
const ACTIVE_COLLEGE_KEY = 'campus_v2_active_college_id';

function resolveInitialCollegeId(plat) {
  const colleges = plat?.colleges || [];
  if (!colleges.length) return '';
  const urlCode = getCollegeCodeFromUrl();
  if (urlCode) {
    const byUrl = colleges.find((c) => (c.code || '').toUpperCase() === urlCode || c.id.toUpperCase() === urlCode);
    if (byUrl) return byUrl.id;
  }
  try {
    const saved = localStorage.getItem(ACTIVE_COLLEGE_KEY);
    if (saved && colleges.some((c) => c.id === saved)) return saved;
  } catch { /* ignore */ }
  return colleges[0].id;
}

export function StoreProvider({ portalRole, children }) {
  const initialRaw = loadLocalState(EMPTY_PLATFORM);
  const initialPlatform = normalizePlatformState(initialRaw.db);
  const [platform, setPlatform] = useState(initialPlatform);
  const [activeCollegeId, setActiveCollegeIdState] = useState(() => resolveInitialCollegeId(initialPlatform));
  const lastUpdatedRef = useRef(initialRaw.updatedAt);

  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || 'light');
  const [density, setDensity] = useState(() => localStorage.getItem(DENSITY_KEY) || 'comfortable');
  const [relayConnected, setRelayConnected] = useState(false);
  const [ghConfig, setGhConfig] = useState(() => getGitHubSyncConfig());
  const [syncMeta, setSyncMeta] = useState({
    state: 'idle',
    source: 'Local Browser',
    lastSyncTime: new Date().toLocaleTimeString(),
    error: '',
  });
  const [toast, setToast] = useState(null);

  // Keep activeCollegeId valid whenever platform.colleges updates
  useEffect(() => {
    const colleges = platform.colleges || [];
    if (!colleges.length) {
      if (activeCollegeId) setActiveCollegeIdState('');
      return;
    }
    const urlCode = getCollegeCodeFromUrl();
    if (urlCode && portalRole !== 'founder') {
      const byUrl = colleges.find((c) => (c.code || '').toUpperCase() === urlCode || c.id.toUpperCase() === urlCode);
      if (byUrl && byUrl.id !== activeCollegeId) {
        setActiveCollegeIdState(byUrl.id);
        return;
      }
    }
    if (!activeCollegeId || !colleges.some((c) => c.id === activeCollegeId)) {
      setActiveCollegeIdState(colleges[0].id);
    }
  }, [platform.colleges, activeCollegeId, portalRole]);

  const selectCollege = useCallback((collegeId) => {
    setActiveCollegeIdState(collegeId);
    try {
      if (collegeId) localStorage.setItem(ACTIVE_COLLEGE_KEY, collegeId);
      else localStorage.removeItem(ACTIVE_COLLEGE_KEY);
    } catch { /* ignore */ }
  }, []);

  const activeCollege = useMemo(
    () => (platform.colleges || []).find((c) => c.id === activeCollegeId) || null,
    [platform.colleges, activeCollegeId]
  );

  // Active College DB (seamlessly powers all 5 existing college portals & reflects Founder-filled college info)
  const db = useMemo(() => {
    if (activeCollegeId && platform.collegeDbs?.[activeCollegeId]) {
      const colDb = platform.collegeDbs[activeCollegeId];
      const colMeta = (platform.colleges || []).find((c) => c.id === activeCollegeId);
      if (!colMeta) return colDb;
      const ms = colDb.masterSettings || {};
      const founderAddr = [colMeta.address, colMeta.city, colMeta.state].filter(Boolean).join(', ');
      return {
        ...colDb,
        masterSettings: {
          ...ms,
          institutionName: ms.institutionName || colMeta.name || '',
          institutionCode: colMeta.code || ms.institutionCode || '',
          institutionLogoDataUrl: ms.institutionLogoDataUrl || colMeta.logoDataUrl || '',
          institutionTagline: ms.institutionTagline || colMeta.tagline || '',
          institutionAddress: ms.institutionAddress || founderAddr || '',
          streetAddress: ms.streetAddress || colMeta.address || '',
          city: ms.city || colMeta.city || '',
          state: ms.state || colMeta.state || '',
          contactPerson: colMeta.contactPerson || ms.contactPerson || '',
          contactPhone: colMeta.contactPhone || ms.contactPhone || '',
          contactEmail: colMeta.contactEmail || ms.contactEmail || '',
          educationField: ms.educationField || colMeta.educationField || 'Engineering',
          plan: colMeta.plan || ms.plan || 'Pro',
          licenseStatus: colMeta.status || ms.licenseStatus || 'Active',
          maxStudents: colMeta.maxStudents || ms.maxStudents || 3000,
          validUpto: colMeta.validUpto || ms.validUpto || '',
          physicalAgreementRef: colMeta.physicalAgreementRef || ms.physicalAgreementRef || '',
          founderNotes: colMeta.notes || ms.founderNotes || '',
        },
      };
    }
    return createEmptyCollegeDb();
  }, [platform.collegeDbs, platform.colleges, activeCollegeId]);

  const authStorageKey = `campus_v2_auth_${portalRole}`;
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem(authStorageKey);
      if (saved) return JSON.parse(saved);
      const legacy = sessionStorage.getItem(authStorageKey);
      if (legacy) {
        localStorage.setItem(authStorageKey, legacy);
        sessionStorage.removeItem(authStorageKey);
        return JSON.parse(legacy);
      }
      return null;
    } catch {
      return null;
    }
  });

  // If a logged-in college user has a bound collegeId, lock activeCollegeId to it
  useEffect(() => {
    if (portalRole !== 'founder' && currentUser?.collegeId && currentUser.collegeId !== activeCollegeId) {
      if ((platform.colleges || []).some((c) => c.id === currentUser.collegeId)) {
        setActiveCollegeIdState(currentUser.collegeId);
      }
    }
  }, [currentUser, portalRole, activeCollegeId, platform.colleges]);

  useEffect(() => {
    const onAuthStorage = (e) => {
      if (e.key !== authStorageKey) return;
      try {
        setCurrentUser(e.newValue ? JSON.parse(e.newValue) : null);
      } catch {
        setCurrentUser(null);
      }
    };
    window.addEventListener('storage', onAuthStorage);
    return () => window.removeEventListener('storage', onAuthStorage);
  }, [authStorageKey]);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 3600 ? null : prev));
    }, 3800);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      const portalColors = { founder: '#1f2937', master: '#0f4c81', college: '#243b53', teacher: '#1b5e54', student: '#2c5282', worker: '#8a4f13' };
      meta.setAttribute('content', theme === 'dark' ? '#141414' : (portalColors[portalRole] || '#0f4c81'));
    }
  }, [theme, portalRole]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  useEffect(() => {
    document.documentElement.setAttribute('data-density', density);
    localStorage.setItem(DENSITY_KEY, density);
  }, [density]);
  const toggleDensity = () => setDensity((d) => (d === 'compact' ? 'comfortable' : 'compact'));

  const persistPlatform = useCallback((nextPlatform, toastMsg) => {
    const now = Date.now();
    lastUpdatedRef.current = now;
    saveLocalState(nextPlatform, now);
    broadcastLocalUpdate(nextPlatform, now);
    pushToLocalRelay(nextPlatform, now);

    const cfg = getGitHubSyncConfig();
    if (cfg?.token && cfg?.gistId && cfg.autoSync !== false) {
      setSyncMeta((s) => ({ ...s, state: 'syncing', error: '' }));
      pushToGitHubGist(cfg, nextPlatform, now)
        .then(() => {
          setSyncMeta({ state: 'synced', source: 'GitHub Gist Cloud', lastSyncTime: new Date().toLocaleTimeString(), error: '' });
        })
        .catch((err) => {
          setSyncMeta((s) => ({ ...s, state: 'error', error: err.message }));
        });
    } else {
      setSyncMeta({
        state: 'synced',
        source: relayConnected ? 'Local Dev Relay + Browser' : 'Same-Origin Live Bus',
        lastSyncTime: new Date().toLocaleTimeString(),
        error: '',
      });
    }
    if (toastMsg) showToast(toastMsg);
  }, [relayConnected, showToast]);

  const updatePlatform = useCallback((updater, toastMsg) => {
    setPlatform((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      const normalized = normalizePlatformState(next);
      persistPlatform(normalized, toastMsg);
      return normalized;
    });
  }, [persistPlatform]);

  // Updates ONLY the active college's isolated DB inside platform.collegeDbs[activeCollegeId]
  const updateDb = useCallback((updater, toastMsg) => {
    setPlatform((prev) => {
      const targetId = activeCollegeId || prev.colleges?.[0]?.id;
      if (!targetId) return prev;
      const prevCollegeDb = prev.collegeDbs?.[targetId] || createEmptyCollegeDb();
      const nextCollegeDb = typeof updater === 'function' ? updater(prevCollegeDb) : updater;

      // Keep college directory metadata (name, code, logo, field, masterEmail/password) in sync when Master updates InstitutionSettings
      const masterUser = (nextCollegeDb.users || []).find((u) => u.portal === 'master');
      const nextColleges = (prev.colleges || []).map((c) =>
        c.id === targetId
          ? {
              ...c,
              name: nextCollegeDb.masterSettings?.institutionName || c.name,
              educationField: nextCollegeDb.masterSettings?.educationField || c.educationField,
              logoDataUrl: nextCollegeDb.masterSettings?.institutionLogoDataUrl ?? c.logoDataUrl,
              tagline: nextCollegeDb.masterSettings?.institutionTagline ?? c.tagline,
              address: nextCollegeDb.masterSettings?.streetAddress ?? c.address,
              city: nextCollegeDb.masterSettings?.city ?? c.city,
              state: nextCollegeDb.masterSettings?.state ?? c.state,
              masterEmail: masterUser?.email || c.masterEmail,
              masterPassword: masterUser?.password || c.masterPassword,
            }
          : c
      );

      const nextPlatform = {
        ...prev,
        colleges: nextColleges,
        collegeDbs: {
          ...prev.collegeDbs,
          [targetId]: nextCollegeDb,
        },
      };
      persistPlatform(nextPlatform, toastMsg);
      return nextPlatform;
    });
  }, [activeCollegeId, persistPlatform]);

  const applyRemote = useCallback((remoteRaw, remoteTs, source) => {
    if (!remoteRaw) return;
    if (remoteTs && remoteTs <= lastUpdatedRef.current) return;
    const normalized = normalizePlatformState(remoteRaw);
    lastUpdatedRef.current = remoteTs || Date.now();
    saveLocalState(normalized, lastUpdatedRef.current);
    setPlatform(normalized);
    setSyncMeta({ state: 'synced', source, lastSyncTime: new Date().toLocaleTimeString(), error: '' });
  }, []);

  const handleRemoteReset = useCallback((remoteTs) => {
    lastUpdatedRef.current = remoteTs || Date.now();
    saveLocalState(EMPTY_PLATFORM, lastUpdatedRef.current);
    clearAllPortalAuthSessions();
    setPlatform(EMPTY_PLATFORM);
    setActiveCollegeIdState('');
    setCurrentUser(null);
    setSyncMeta({ state: 'synced', source: 'Factory Reset', lastSyncTime: new Date().toLocaleTimeString(), error: '' });
    showToast('Platform was reset.', 'error');
  }, [showToast]);

  useEffect(() => {
    const unsub = subscribeLiveChannels(applyRemote, setRelayConnected, setGhConfig, handleRemoteReset);
    pullFromLocalRelay().then((payload) => {
      if (payload?.db && payload.updatedAt > lastUpdatedRef.current) {
        applyRemote(payload.db, payload.updatedAt, 'Local Dev Relay');
      }
    });
    return unsub;
  }, [applyRemote, handleRemoteReset]);

  // Keep currentUser synced & enforce Founder College Suspension / Account Deactivation
  useEffect(() => {
    if (!currentUser) return;

    if (portalRole === 'founder') {
      if (!platform.founder) {
        localStorage.removeItem(authStorageKey);
        setCurrentUser(null);
        return;
      }
      const founderView = {
        id: platform.founder.id,
        refId: platform.founder.id,
        portal: 'founder',
        subRole: 'Platform Founder',
        name: platform.founder.name,
        email: platform.founder.email,
        phone: platform.founder.phone || '',
        companyName: platform.founder.companyName || platform.platformName,
      };
      if (JSON.stringify(founderView) !== JSON.stringify(currentUser)) {
        localStorage.setItem(authStorageKey, JSON.stringify(founderView));
        setCurrentUser(founderView);
      }
      return;
    }

    const userCollegeId = currentUser.collegeId || activeCollegeId;
    const collegeMeta = (platform.colleges || []).find((c) => c.id === userCollegeId);
    const collegeDb = userCollegeId ? platform.collegeDbs?.[userCollegeId] : null;

    if (collegeMeta && collegeMeta.status === 'Suspended') {
      localStorage.removeItem(authStorageKey);
      sessionStorage.removeItem(authStorageKey);
      setCurrentUser(null);
      showToast(`Portal access for ${collegeMeta.name} has been suspended by Platform Founder.`, 'error');
      return;
    }

    const latest = (collegeDb?.users || []).find((u) => u.id === currentUser.id);
    if (!latest || latest.isActive === false) {
      localStorage.removeItem(authStorageKey);
      sessionStorage.removeItem(authStorageKey);
      setCurrentUser(null);
      if (latest && latest.isActive === false) {
        showToast('Your account has been deactivated by Administration.', 'error');
      }
      return;
    }
    const hydratedLatest = { ...latest, collegeId: userCollegeId };
    if (JSON.stringify(hydratedLatest) !== JSON.stringify(currentUser)) {
      localStorage.setItem(authStorageKey, JSON.stringify(hydratedLatest));
      setCurrentUser(hydratedLatest);
    }
  }, [platform, currentUser, activeCollegeId, portalRole, authStorageKey, showToast]);

  const pullGitHubNow = useCallback(async (silent = false) => {
    const cfg = getGitHubSyncConfig();
    if (!cfg?.gistId) return;
    try {
      setSyncMeta((s) => ({ ...s, state: 'syncing', error: '' }));
      const payload = await pullFromGitHubGist(cfg);
      if (payload?.db && payload.updatedAt > lastUpdatedRef.current) {
        applyRemote(payload.db, payload.updatedAt, 'GitHub Gist Cloud');
        if (!silent) showToast('Pulled latest multi-college data from GitHub Cloud');
      } else {
        setSyncMeta((s) => ({ ...s, state: 'synced', source: 'GitHub Gist Cloud', lastSyncTime: new Date().toLocaleTimeString() }));
        if (!silent) showToast('Already up to date with GitHub Cloud');
      }
    } catch (err) {
      setSyncMeta((s) => ({ ...s, state: 'error', error: err.message }));
      if (!silent) showToast(err.message, 'error');
    }
  }, [applyRemote, showToast]);

  useEffect(() => {
    if (!ghConfig?.gistId || ghConfig.autoSync === false) return;
    pullGitHubNow(true);
    const id = setInterval(() => pullGitHubNow(true), 8000);
    return () => clearInterval(id);
  }, [ghConfig?.gistId, ghConfig?.token, ghConfig?.autoSync, pullGitHubNow]);

  // ==================== FOUNDER OPERATIONS ====================
  const bootstrapFounder = ({ name, companyName, email, password, phone }) => {
    const founderObj = {
      id: `FND-${Date.now().toString().slice(-4)}`,
      name: name.trim(),
      companyName: (companyName || 'Campus Sync Platform').trim(),
      email: email.trim().toLowerCase(),
      password,
      phone: (phone || '').trim(),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    updatePlatform((prev) => ({
      ...prev,
      platformName: founderObj.companyName,
      founder: founderObj,
      platformAuditLogs: [
        { id: `AUD-${Date.now().toString().slice(-5)}`, action: 'Founder Initialized', target: founderObj.companyName, by: founderObj.name, at: new Date().toLocaleString() },
        ...(prev.platformAuditLogs || []),
      ],
    }), `Founder account initialized for ${founderObj.companyName}!`);

    const userSession = {
      id: founderObj.id,
      refId: founderObj.id,
      portal: 'founder',
      subRole: 'Platform Founder',
      name: founderObj.name,
      email: founderObj.email,
      phone: founderObj.phone,
      companyName: founderObj.companyName,
    };
    localStorage.setItem(authStorageKey, JSON.stringify(userSession));
    setCurrentUser(userSession);
  };

  const onboardCollege = (details) => {
    const cleanCode = (details.code || details.name || 'COL')
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 10) || `COL${Date.now().toString().slice(-3)}`;

    if ((platform.colleges || []).some((c) => c.code.toUpperCase() === cleanCode)) {
      return { ok: false, error: `College code "${cleanCode}" already exists. Choose a unique code.` };
    }

    const preset = EDUCATION_FIELDS[details.educationField] || EDUCATION_FIELDS.Engineering;
    const collegeId = `COL-${cleanCode}-${Date.now().toString().slice(-3)}`;
    const masterEmail = details.masterEmail.trim().toLowerCase();
    const masterPassword = details.masterPassword.trim();

    const masterUser = {
      id: `USR-M-${Date.now().toString().slice(-4)}`,
      refId: 'MASTER-01',
      portal: 'master',
      subRole: 'Master Admin',
      name: (details.masterName || details.contactPerson || 'Master Admin').trim(),
      email: masterEmail,
      password: masterPassword,
      phone: (details.contactPhone || '').trim(),
      dept: 'Administration',
      isActive: true,
    };

    const newCollegeDb = createEmptyCollegeDb({
      initialized: true,
      masterSettings: {
        institutionName: details.name.trim(),
        institutionCode: cleanCode,
        institutionLogoDataUrl: details.logoDataUrl || '',
        institutionLogoName: details.logoName || '',
        institutionTagline: (details.tagline || '').trim(),
        institutionAddress: [details.address, details.city, details.state].filter(Boolean).join(', '),
        streetAddress: (details.address || '').trim(),
        city: (details.city || '').trim(),
        state: (details.state || '').trim(),
        contactPerson: (details.contactPerson || masterUser.name).trim(),
        contactPhone: (details.contactPhone || '').trim(),
        contactEmail: (details.contactEmail || masterEmail).trim().toLowerCase(),
        plan: details.plan || 'Pro',
        licenseStatus: details.status || 'Active',
        maxStudents: Number(details.maxStudents) || 3000,
        validUpto: details.validUpto || '',
        physicalAgreementRef: (details.physicalAgreementRef || '').trim(),
        founderNotes: (details.notes || '').trim(),
        educationField: details.educationField || 'Engineering',
        terminology: {
          idLabel: preset.idLabel,
          deptLabel: preset.deptLabel,
          termLabel: preset.termLabel,
          subjectLabel: preset.subjectLabel,
          practicalLabel: preset.practicalLabel,
          projectLabel: preset.projectLabel,
        },
        semesters: [...preset.semesters],
        academicYear: (details.academicYear || platform.platformSettings?.defaultAcademicYear || '2026-2027').trim(),
        facilityOptions: { certificateTypes: [...getFounderOptions(platform).defaultCertificateTypes] },
        activeSemester: preset.semesters[0],
      },
      officeRoles: DEFAULT_OFFICE_ROLE_TEMPLATES.map((r, i) => ({ id: `ROLE-${i + 1}`, ...r })),
      teacherRoles: DEFAULT_TEACHER_ROLE_TEMPLATES.map((r, i) => ({ id: `TROLE-${i + 1}`, ...r })),
      workerRoles: DEFAULT_COLLEGE_WORKER_ROLE_TEMPLATES.map((r, i) => ({ id: `WROLE-${i + 1}`, ...r })),
      users: [masterUser],
    });

    const collegeMeta = {
      id: collegeId,
      code: cleanCode,
      name: details.name.trim(),
      educationField: details.educationField || 'Engineering',
      city: (details.city || '').trim(),
      state: (details.state || '').trim(),
      address: (details.address || '').trim(),
      tagline: (details.tagline || '').trim(),
      contactPerson: (details.contactPerson || masterUser.name).trim(),
      contactPhone: (details.contactPhone || '').trim(),
      contactEmail: (details.contactEmail || masterEmail).trim().toLowerCase(),
      logoDataUrl: details.logoDataUrl || '',
      plan: details.plan || 'Pro',
      status: details.status || 'Active',
      maxStudents: Number(details.maxStudents) || 3000,
      validUpto: details.validUpto || '',
      physicalAgreementRef: (details.physicalAgreementRef || '').trim(),
      notes: (details.notes || '').trim(),
      masterName: masterUser.name,
      masterEmail,
      masterPassword,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    updatePlatform((prev) => ({
      ...prev,
      colleges: [collegeMeta, ...(prev.colleges || [])],
      collegeDbs: { ...prev.collegeDbs, [collegeId]: newCollegeDb },
      platformAuditLogs: [
        {
          id: `AUD-${Date.now().toString().slice(-5)}`,
          action: 'College Onboarded',
          target: `${collegeMeta.name} (${collegeMeta.code})`,
          by: currentUser?.name || prev.founder?.name || 'Founder',
          at: new Date().toLocaleString(),
        },
        ...(prev.platformAuditLogs || []),
      ],
    }), `College "${collegeMeta.name}" provisioned & Master login issued!`);

    selectCollege(collegeId);
    return { ok: true, college: collegeMeta, masterUser };
  };

  const updateCollegeMeta = (collegeId, patch) => {
    updatePlatform((prev) => {
      const existingDb = prev.collegeDbs?.[collegeId] || createEmptyCollegeDb();
      const updatedColleges = (prev.colleges || []).map((c) => (c.id === collegeId ? { ...c, ...patch } : c));
      const targetCol = updatedColleges.find((c) => c.id === collegeId) || {};
      const nextDb = {
        ...existingDb,
        masterSettings: {
          ...existingDb.masterSettings,
          institutionName: patch.name ?? existingDb.masterSettings.institutionName,
          institutionLogoDataUrl: patch.logoDataUrl ?? existingDb.masterSettings.institutionLogoDataUrl,
          institutionTagline: patch.tagline ?? existingDb.masterSettings.institutionTagline,
          educationField: patch.educationField ?? existingDb.masterSettings.educationField,
          streetAddress: patch.address ?? existingDb.masterSettings.streetAddress,
          city: patch.city ?? existingDb.masterSettings.city,
          state: patch.state ?? existingDb.masterSettings.state,
          institutionAddress: (patch.address !== undefined || patch.city !== undefined || patch.state !== undefined)
            ? [targetCol.address, targetCol.city, targetCol.state].filter(Boolean).join(', ')
            : existingDb.masterSettings.institutionAddress,
          contactPerson: patch.contactPerson ?? existingDb.masterSettings.contactPerson,
          contactPhone: patch.contactPhone ?? existingDb.masterSettings.contactPhone,
          contactEmail: patch.contactEmail ?? existingDb.masterSettings.contactEmail,
          plan: patch.plan ?? existingDb.masterSettings.plan,
          licenseStatus: patch.status ?? existingDb.masterSettings.licenseStatus,
          maxStudents: patch.maxStudents ?? existingDb.masterSettings.maxStudents,
          validUpto: patch.validUpto ?? existingDb.masterSettings.validUpto,
          physicalAgreementRef: patch.physicalAgreementRef ?? existingDb.masterSettings.physicalAgreementRef,
          founderNotes: patch.notes ?? existingDb.masterSettings.founderNotes,
        },
      };
      return {
        ...prev,
        colleges: updatedColleges,
        collegeDbs: { ...prev.collegeDbs, [collegeId]: nextDb },
      };
    }, 'College details updated!');
  };

  const toggleCollegeStatus = (collegeId, nextStatus) => {
    updatePlatform((prev) => {
      const target = (prev.colleges || []).find((c) => c.id === collegeId);
      return {
        ...prev,
        colleges: (prev.colleges || []).map((c) => (c.id === collegeId ? { ...c, status: nextStatus } : c)),
        platformAuditLogs: [
          {
            id: `AUD-${Date.now().toString().slice(-5)}`,
            action: `License ${nextStatus}`,
            target: target ? `${target.name} (${target.code})` : collegeId,
            by: currentUser?.name || 'Founder',
            at: new Date().toLocaleString(),
          },
          ...(prev.platformAuditLogs || []),
        ],
      };
    }, `College status changed to ${nextStatus}!`);
  };

  const resetCollegeMasterCredentials = (collegeId, newEmail, newPassword, newName) => {
    updatePlatform((prev) => {
      const colDb = prev.collegeDbs?.[collegeId] || createEmptyCollegeDb();
      const cleanEmail = newEmail.trim().toLowerCase();
      const hasMaster = (colDb.users || []).some((u) => u.portal === 'master');
      const updatedUsers = hasMaster
        ? colDb.users.map((u) =>
            u.portal === 'master'
              ? { ...u, email: cleanEmail, password: newPassword, name: newName?.trim() || u.name, isActive: true }
              : u
          )
        : [
            {
              id: `USR-M-${Date.now().toString().slice(-4)}`,
              refId: 'MASTER-01',
              portal: 'master',
              subRole: 'Master Admin',
              name: newName?.trim() || 'Master Admin',
              email: cleanEmail,
              password: newPassword,
              phone: '',
              dept: 'Administration',
              isActive: true,
            },
            ...(colDb.users || []),
          ];
      const target = (prev.colleges || []).find((c) => c.id === collegeId);
      return {
        ...prev,
        colleges: (prev.colleges || []).map((c) =>
          c.id === collegeId ? { ...c, masterEmail: cleanEmail, masterPassword: newPassword, masterName: newName?.trim() || c.masterName } : c
        ),
        collegeDbs: {
          ...prev.collegeDbs,
          [collegeId]: { ...colDb, users: updatedUsers },
        },
        platformAuditLogs: [
          {
            id: `AUD-${Date.now().toString().slice(-5)}`,
            action: 'Master Credentials Reissued',
            target: target ? `${target.name} (${cleanEmail})` : collegeId,
            by: currentUser?.name || 'Founder',
            at: new Date().toLocaleString(),
          },
          ...(prev.platformAuditLogs || []),
        ],
      };
    }, 'Master Portal login credentials updated!');
  };

  const deleteCollegeTenant = (collegeId) => {
    updatePlatform((prev) => {
      const target = (prev.colleges || []).find((c) => c.id === collegeId);
      const nextDbs = { ...prev.collegeDbs };
      delete nextDbs[collegeId];
      return {
        ...prev,
        colleges: (prev.colleges || []).filter((c) => c.id !== collegeId),
        collegeDbs: nextDbs,
        platformAuditLogs: [
          {
            id: `AUD-${Date.now().toString().slice(-5)}`,
            action: 'College Removed',
            target: target ? `${target.name} (${target.code})` : collegeId,
            by: currentUser?.name || 'Founder',
            at: new Date().toLocaleString(),
          },
          ...(prev.platformAuditLogs || []),
        ],
      };
    }, 'College and its isolated database removed.');
  };

  const postPlatformNotice = ({ title, body, targetCollegeId = 'ALL', priority = 'High' }) => {
    const noticeObj = {
      id: `PN-${Date.now().toString().slice(-5)}`,
      title: title.trim(),
      body: body.trim(),
      targetCollegeId,
      priority,
      postedBy: `${currentUser?.name || 'Platform Founder'} (Founder)`,
      date: new Date().toISOString().slice(0, 10),
    };
    updatePlatform((prev) => {
      const nextDbs = { ...prev.collegeDbs };
      (prev.colleges || []).forEach((col) => {
        if (targetCollegeId === 'ALL' || targetCollegeId === col.id) {
          const cdb = nextDbs[col.id] || createEmptyCollegeDb();
          nextDbs[col.id] = {
            ...cdb,
            globalNotices: [
              {
                id: `N-FND-${Date.now().toString().slice(-4)}`,
                title: `[Founder Notice] ${noticeObj.title}`,
                body: noticeObj.body,
                audience: 'All Portals',
                priority: noticeObj.priority,
                postedBy: noticeObj.postedBy,
                date: noticeObj.date,
              },
              ...(cdb.globalNotices || []),
            ],
          };
        }
      });
      return {
        ...prev,
        collegeDbs: nextDbs,
        platformNotices: [noticeObj, ...(prev.platformNotices || [])],
      };
    }, targetCollegeId === 'ALL' ? 'Platform notice delivered to ALL colleges!' : 'Notice delivered to selected college!');
  };


  // ==================== MASTER -> FOUNDER PORTAL UPDATE REQUESTS ====================
  const submitMasterToFounderRequest = (payload) => {
    const col = activeCollege || (platform.colleges || [])[0];
    const entry = {
      id: `FREQ-${Date.now().toString().slice(-5)}`,
      collegeId: col?.id || '',
      collegeCode: col?.code || db.masterSettings?.institutionCode || 'COL',
      collegeName: col?.name || db.masterSettings?.institutionName || 'Institution',
      requestedByName: currentUser?.name || 'Master Admin',
      requestedByEmail: currentUser?.email || '',
      category: payload.category || 'New Feature / Module Request',
      targetPortal: payload.targetPortal || 'All Portals',
      priority: payload.priority || 'Normal',
      title: (payload.title || '').trim(),
      description: (payload.description || '').trim(),
      attachmentName: payload.attachmentName || '',
      attachmentDataUrl: payload.attachmentDataUrl || '',
      escalatedFromRequestId: payload.escalatedFromRequestId || '',
      status: 'Pending Founder Review',
      releaseVersion: '',
      founderNotes: '',
      comments: [],
      createdAt: new Date().toLocaleString(),
      updatedAt: new Date().toLocaleString(),
    };
    updatePlatform((prev) => ({
      ...prev,
      founderUpdateRequests: [entry, ...(prev.founderUpdateRequests || [])],
      platformAuditLogs: [
        {
          id: `AUD-${Date.now().toString().slice(-5)}`,
          action: 'Master Request Received',
          target: `${entry.collegeCode}: ${entry.title}`,
          by: entry.requestedByName,
          at: new Date().toLocaleString(),
        },
        ...(prev.platformAuditLogs || []),
      ],
    }), `Update request ${entry.id} sent to Platform Founder!`);
    return entry;
  };

  const updateFounderRequest = (reqId, patch) => {
    updatePlatform((prev) => {
      const target = (prev.founderUpdateRequests || []).find((r) => r.id === reqId);
      const nextList = (prev.founderUpdateRequests || []).map((r) =>
        r.id === reqId
          ? {
              ...r,
              ...patch,
              handledBy: currentUser?.name || 'Platform Founder',
              updatedAt: new Date().toLocaleString(),
            }
          : r
      );
      return {
        ...prev,
        founderUpdateRequests: nextList,
        platformAuditLogs: [
          {
            id: `AUD-${Date.now().toString().slice(-5)}`,
            action: `Request ${patch.status || 'Updated'}`,
            target: target ? `${target.collegeCode}: ${target.title}` : reqId,
            by: currentUser?.name || 'Platform Founder',
            at: new Date().toLocaleString(),
          },
          ...(prev.platformAuditLogs || []),
        ],
      };
    }, `Request ${reqId} updated (${patch.status || 'Saved'})!`);
  };

  const addFounderRequestComment = (reqId, text, authorRole = portalRole) => {
    const clean = (text || '').trim();
    if (!clean) return;
    const msg = {
      id: `CMT-${Date.now().toString().slice(-5)}`,
      authorName: currentUser?.name || authorRole,
      authorRole: authorRole === 'founder' ? 'Platform Founder' : 'Master Admin',
      text: clean,
      at: new Date().toLocaleString(),
    };
    updatePlatform((prev) => ({
      ...prev,
      founderUpdateRequests: (prev.founderUpdateRequests || []).map((r) =>
        r.id === reqId
          ? { ...r, comments: [...(r.comments || []), msg], updatedAt: new Date().toLocaleString() }
          : r
      ),
    }), 'Comment posted!');
  };

  const deleteFounderRequest = (reqId) => {
    updatePlatform((prev) => ({
      ...prev,
      founderUpdateRequests: (prev.founderUpdateRequests || []).filter((r) => r.id !== reqId),
    }), 'Request deleted.');
  };

  // Standalone Master Bootstrap (only used when no Founder has provisioned colleges yet)
  const bootstrapMaster = ({ institutionName, institutionCode, educationField = 'Engineering', academicYear, name, email, password, phone }) => {
    const res = onboardCollege({
      name: institutionName,
      code: institutionCode,
      educationField,
      academicYear,
      masterName: name,
      contactPerson: name,
      masterEmail: email,
      masterPassword: password,
      contactPhone: phone,
      plan: 'Enterprise',
      status: 'Active',
    });
    if (res.ok) {
      const sessionUser = { ...res.masterUser, collegeId: res.college.id };
      localStorage.setItem(authStorageKey, JSON.stringify(sessionUser));
      setCurrentUser(sessionUser);
    }
  };

  const configureGitHubSync = async (newCfg) => {
    saveGitHubSyncConfig(newCfg);
    setGhConfig(newCfg);
    if (newCfg.gistId) await pullGitHubNow(false);
  };

  const createCloudGist = async (token) => {
    const created = await createGitHubSyncGist(token, platform);
    const cfg = { token: token.trim().replace(/^Bearer\s+/i, ''), gistId: created.gistId, autoSync: true, htmlUrl: created.htmlUrl };
    saveGitHubSyncConfig(cfg);
    setGhConfig(cfg);
    setSyncMeta({ state: 'synced', source: 'GitHub Gist Cloud', lastSyncTime: new Date().toLocaleTimeString(), error: '' });
    showToast(`GitHub Sync Gist created (${created.gistId.slice(0, 8)}...)`);
    return created;
  };

  const pushGitHubNow = async () => {
    const cfg = getGitHubSyncConfig();
    if (!cfg?.token || !cfg?.gistId) {
      showToast('Enter GitHub Token & Gist ID first', 'error');
      return;
    }
    try {
      setSyncMeta((s) => ({ ...s, state: 'syncing', error: '' }));
      const now = Date.now();
      lastUpdatedRef.current = now;
      await pushToGitHubGist(cfg, platform, now);
      setSyncMeta({ state: 'synced', source: 'GitHub Gist Cloud', lastSyncTime: new Date().toLocaleTimeString(), error: '' });
      showToast('Pushed multi-college database to GitHub Cloud');
    } catch (err) {
      setSyncMeta((s) => ({ ...s, state: 'error', error: err.message }));
      showToast(err.message, 'error');
    }
  };

  // Reset: On Founder Portal wipes entire platform; on Master Portal resets only active college (or whole platform if no Founder exists)
  const wipeAllData = async () => {
    const now = Date.now();
    lastUpdatedRef.current = now;
    if (portalRole === 'founder' || !platform.founder) {
      setPlatform(EMPTY_PLATFORM);
      setActiveCollegeIdState('');
      saveLocalState(EMPTY_PLATFORM, now);
      clearAllPortalAuthSessions();
      setCurrentUser(null);
      broadcastLocalUpdate(EMPTY_PLATFORM, now);
      broadcastFactoryReset(now);
      pushToLocalRelay(EMPTY_PLATFORM, now);
      const cfg = getGitHubSyncConfig();
      if (cfg?.token && cfg?.gistId) {
        try {
          await pushToGitHubGist(cfg, EMPTY_PLATFORM, now);
        } catch { /* ignore */ }
      }
      showToast('Entire platform reset and cleared.');
      return;
    }
    // Reset only the active college's operational data while keeping Founder & other colleges intact
    if (activeCollegeId) {
      updatePlatform((prev) => {
        const nextDbs = { ...prev.collegeDbs };
        const colMeta = (prev.colleges || []).find((c) => c.id === activeCollegeId);
        nextDbs[activeCollegeId] = createEmptyCollegeDb({
          initialized: true,
          masterSettings: {
            institutionName: colMeta?.name || '',
            institutionCode: colMeta?.code || '',
            educationField: colMeta?.educationField || 'Engineering',
          },
          officeRoles: DEFAULT_OFFICE_ROLE_TEMPLATES.map((r, i) => ({ id: `ROLE-${i + 1}`, ...r })),
          teacherRoles: DEFAULT_TEACHER_ROLE_TEMPLATES.map((r, i) => ({ id: `TROLE-${i + 1}`, ...r })),
          workerRoles: DEFAULT_COLLEGE_WORKER_ROLE_TEMPLATES.map((r, i) => ({ id: `WROLE-${i + 1}`, ...r })),
          users: (prev.collegeDbs?.[activeCollegeId]?.users || []).filter((u) => u.portal === 'master'),
        });
        return { ...prev, collegeDbs: nextDbs };
      }, 'Active college operational data cleared (Master login & Founder data preserved).');
    }
  };

  const login = (email, password, targetCollegeId = activeCollegeId) => {
    const cleanEmail = email.trim().toLowerCase();

    if (portalRole === 'founder') {
      if (!platform.founder) return { ok: false, error: 'Founder account not initialized yet.' };
      if (platform.founder.email.toLowerCase() !== cleanEmail || platform.founder.password !== password) {
        return { ok: false, error: 'Invalid Founder email or password.' };
      }
      const userSession = {
        id: platform.founder.id,
        refId: platform.founder.id,
        portal: 'founder',
        subRole: 'Platform Founder',
        name: platform.founder.name,
        email: platform.founder.email,
        phone: platform.founder.phone || '',
        companyName: platform.founder.companyName || platform.platformName,
      };
      localStorage.setItem(authStorageKey, JSON.stringify(userSession));
      setCurrentUser(userSession);
      showToast(`Signed in as Founder — ${userSession.name}`);
      return { ok: true, user: userSession };
    }

    const allColleges = platform.colleges || [];
    if (!allColleges.length) {
      return {
        ok: false,
        error: 'No colleges found on this device yet. Ask your Platform Founder to onboard your college, or click Sync above to fetch from GitHub Cloud.',
      };
    }

    // Build ordered search list:
    // - Master Portal searches ALL Founder-provisioned colleges automatically by email & password
    // - Other portals check selected college first, then fall back across all colleges
    const preferredId = portalRole === 'master' ? '' : (targetCollegeId || activeCollegeId || '');
    const orderedColleges = preferredId
      ? [
          ...allColleges.filter((c) => c.id === preferredId),
          ...allColleges.filter((c) => c.id !== preferredId),
        ]
      : allColleges;

    let matchedCol = null;
    let matchedUser = null;
    let wrongPortalMatch = null;

    for (const col of orderedColleges) {
      const cdb = platform.collegeDbs?.[col.id] || createEmptyCollegeDb();
      const users = cdb.users || [];

      // Exact portal + email + password match inside college DB
      const exactUser = users.find(
        (u) => u.portal === portalRole && (u.email || '').toLowerCase() === cleanEmail && u.password === password
      );
      if (exactUser) {
        matchedCol = col;
        matchedUser = exactUser;
        break;
      }

      // For Master Portal, also match directly against Founder-issued collegeMeta masterEmail/masterPassword
      if (
        portalRole === 'master' &&
        (col.masterEmail || '').toLowerCase() === cleanEmail &&
        col.masterPassword === password
      ) {
        matchedCol = col;
        matchedUser = users.find((u) => u.portal === 'master') || {
          id: `USR-M-${col.code || '01'}`,
          refId: 'MASTER-01',
          portal: 'master',
          subRole: 'Master Admin',
          name: col.masterName || col.contactPerson || 'Master Admin',
          email: cleanEmail,
          password,
          phone: col.contactPhone || '',
          dept: 'Administration',
          isActive: true,
        };
        break;
      }

      // Track wrong-portal match to give a helpful message if no exact match exists
      if (!wrongPortalMatch) {
        const other = users.find((u) => (u.email || '').toLowerCase() === cleanEmail && u.password === password);
        if (other) wrongPortalMatch = other;
      }
    }

    if (!matchedCol || !matchedUser) {
      if (wrongPortalMatch) {
        return {
          ok: false,
          error: `This account belongs to the ${wrongPortalMatch.portal.toUpperCase()} portal (${wrongPortalMatch.subRole}), not this portal.`,
        };
      }
      return {
        ok: false,
        error: portalRole === 'master'
          ? 'Invalid Master Portal email or password. Use the credentials issued by your Platform Founder (or click Sync above if on a new device).'
          : 'Invalid email or password. Make sure your account has been created in Master or College Portal.',
      };
    }

    if (matchedCol.status === 'Suspended') {
      return { ok: false, error: `Access for ${matchedCol.name} (${matchedCol.code}) is currently Suspended by the Platform Founder.` };
    }
    if (matchedUser.isActive === false) {
      return { ok: false, error: 'This account is currently Deactivated. Please contact Administration.' };
    }

    selectCollege(matchedCol.id);
    const sessionUser = { ...matchedUser, collegeId: matchedCol.id };
    localStorage.setItem(authStorageKey, JSON.stringify(sessionUser));
    setCurrentUser(sessionUser);
    showToast(`Signed in to ${matchedCol.name} as ${matchedUser.name} (${matchedUser.subRole})`);
    return { ok: true, user: sessionUser };
  };

  const logout = () => {
    localStorage.removeItem(authStorageKey);
    sessionStorage.removeItem(authStorageKey);
    setCurrentUser(null);
  };

  const generateOtp = (email) => {
    const user = (db.users || []).find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) return { ok: false, error: 'No registered user found with this email in the selected college.' };
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    updateDb((prev) => ({
      ...prev,
      otpLogs: [{ id: `OTP-${Date.now().toString().slice(-4)}`, email: user.email, otp, status: 'Sent', timestamp: new Date().toLocaleString() }, ...(prev.otpLogs || [])],
    }));
    return { ok: true, otp };
  };

  const resetPasswordWithOtp = (email, otp, newPassword) => {
    const log = (db.otpLogs || []).find((l) => l.email.toLowerCase() === email.trim().toLowerCase() && l.otp === otp.trim());
    if (!log) return { ok: false, error: 'Invalid OTP code.' };
    const clean = email.trim().toLowerCase();
    updateDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.email.toLowerCase() === clean ? { ...u, password: newPassword } : u)),
      teachers: prev.teachers.map((t) => (t.email.toLowerCase() === clean ? { ...t, password: newPassword } : t)),
      students: prev.students.map((s) => (s.email.toLowerCase() === clean ? { ...s, password: newPassword } : s)),
      officeWorkers: prev.officeWorkers.map((w) => (w.email.toLowerCase() === clean ? { ...w, password: newPassword } : w)),
      collegeWorkers: (prev.collegeWorkers || []).map((w) => (w.email.toLowerCase() === clean ? { ...w, password: newPassword } : w)),
      otpLogs: (prev.otpLogs || []).map((l) => (l.id === log.id ? { ...l, status: 'Verified & Reset' } : l)),
    }), 'Password updated across all portals!');
    return { ok: true };
  };

  return (
    <StoreContext.Provider
      value={{
        // Active College DB (100% compatible with all existing 5 portals)
        db,
        updateDb,
        // Multi-College Founder Platform API
        platform,
        updatePlatform,
        activeCollege,
        activeCollegeId,
        selectCollege,
        bootstrapFounder,
        onboardCollege,
        updateCollegeMeta,
        toggleCollegeStatus,
        resetCollegeMasterCredentials,
        deleteCollegeTenant,
        postPlatformNotice,
        submitMasterToFounderRequest,
        updateFounderRequest,
        addFounderRequestComment,
        deleteFounderRequest,
        // Existing Auth & Sync API
        bootstrapMaster,
        wipeAllData,
        portalRole,
        theme,
        toggleTheme,
        density,
        toggleDensity,
        currentUser,
        login,
        logout,
        generateOtp,
        resetPasswordWithOtp,
        relayConnected,
        ghConfig,
        configureGitHubSync,
        createCloudGist,
        pushGitHubNow,
        pullGitHubNow,
        syncMeta,
        toast,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} color="var(--success)" />}
          <span>{toast.message}</span>
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useCampusStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useCampusStore must be used inside StoreProvider');
  return ctx;
}
