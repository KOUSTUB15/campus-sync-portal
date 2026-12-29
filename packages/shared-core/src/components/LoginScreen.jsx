import React, { useState } from 'react';
import { Lock, Mail, KeyRound, ArrowRight, Sun, Moon, ExternalLink, Cloud, ShieldCheck, RotateCcw, Building2 } from 'lucide-react';
import { useCampusStore } from '../StoreContext.jsx';
import { PORTAL_CONFIG, getPortalUrl, getCollegeCodeFromUrl } from '../portalUrls.js';
import { GitHubSyncModal } from './GitHubSyncModal.jsx';
import { InstallAppButton, MobileInstallBanner } from './InstallAppModal.jsx';
import { DoubleConfirmResetModal } from './UI.jsx';

export function LoginScreen({ portalId, heading, tagline }) {
  const {
    db,
    platform,
    activeCollege,
    activeCollegeId,
    selectCollege,
    login,
    bootstrapFounder,
    wipeAllData,
    generateOtp,
    resetPasswordWithOtp,
    theme,
    toggleTheme,
    ghConfig,
  } = useCampusStore();

  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [syncOpen, setSyncOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const colleges = platform.colleges || [];
  const urlCode = getCollegeCodeFromUrl();
  const isFounder = portalId === 'founder';
  const isMaster = portalId === 'master';

  // First-time Founder setup (Founder Portal only)
  const needsFounderBootstrap = isFounder && !platform.founder;
  const [founderSetup, setFounderSetup] = useState({
    companyName: 'Campus Sync Platform',
    name: '',
    email: '',
    phone: '',
    password: '',
  });

  const [otpEmail, setOtpEmail] = useState('');
  const [sentOtp, setSentOtp] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [otpInfo, setOtpInfo] = useState('');

  const portalUsersCount = isFounder
    ? (platform.founder ? 1 : 0)
    : (db.users || []).filter((u) => u.portal === portalId).length;

  const handleFounderBootstrap = (e) => {
    e.preventDefault();
    setError('');
    if (founderSetup.password.length < 6) {
      setError('Founder password must be at least 6 characters.');
      return;
    }
    bootstrapFounder(founderSetup);
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setError('');
    // Master Portal automatically resolves the matching Founder-provisioned college by email & password
    const res = login(email, password, isMaster ? '' : activeCollegeId);
    if (!res.ok) setError(res.error);
  };

  const handleSendOtp = () => {
    setError('');
    const res = generateOtp(otpEmail);
    if (!res.ok) setError(res.error);
    else {
      setSentOtp(res.otp);
      setOtpInfo(`Verification OTP generated (logged in Master Portal): ${res.otp}`);
    }
  };

  const handleOtpReset = (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) { setError('New password must be at least 6 characters.'); return; }
    const res = resetPasswordWithOtp(otpEmail, enteredOtp, newPassword);
    if (!res.ok) setError(res.error);
    else {
      setMode('login');
      setEmail(otpEmail);
      setPassword('');
      setSentOtp('');
      setOtpInfo('');
    }
  };

  const handleCompleteFactoryReset = async () => {
    await wipeAllData();
    setEmail('');
    setPassword('');
    setError('');
    setMode('login');
  };

  const showConnectedPortals = ['founder', 'master', 'college'].includes(portalId);
  const switchablePortals = isFounder
    ? Object.values(PORTAL_CONFIG)
    : Object.values(PORTAL_CONFIG).filter((p) => p.id !== 'founder');

  // Show college branding on login screen for College/Teacher/Student/Worker, OR on Master if direct ?college=CODE link is used
  const showCollegeBanner = !isFounder && (!isMaster || Boolean(urlCode)) && Boolean(db.masterSettings?.institutionLogoDataUrl);

  return (
    <div className="login-shell">
      <div className="login-card">
        <MobileInstallBanner portalId={portalId} />
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 18 }}>
          <span className="badge">{PORTAL_CONFIG[portalId]?.title}</span>
          <div className="row" style={{ gap: 6 }}>
            <InstallAppButton portalId={portalId} compact />
            <button type="button" className="btn btn-sm" onClick={() => setSyncOpen(true)} title="Connect GitHub Sync">
              <Cloud size={14} color={ghConfig.gistId ? 'var(--success)' : 'var(--accent)'} />
              <span>{ghConfig.gistId ? 'Synced' : 'Sync'}</span>
            </button>
            <button type="button" className="btn btn-sm" onClick={toggleTheme} title="Switch Light / Dark Mode">
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </div>
        </div>

        {/* FOUNDER FIRST-TIME SETUP */}
        {needsFounderBootstrap ? (
          <form className="stack" style={{ gap: 12 }} onSubmit={handleFounderBootstrap}>
            <div>
              <h1 className="login-heading">Founder Platform Setup</h1>
              <p className="card-sub">
                Create your <strong>Platform Founder</strong> account to onboard multiple colleges, issue Master Portal logins after physical onboarding, and manage all college portals centrally.
              </p>
            </div>
            <div className="field">
              <label>Platform / Company Name</label>
              <input className="input" placeholder="e.g. Koustub Campus Cloud" value={founderSetup.companyName} onChange={(e) => setFounderSetup({ ...founderSetup, companyName: e.target.value })} required />
            </div>
            <div className="field">
              <label>Founder Full Name</label>
              <input className="input" placeholder="Your Full Name" value={founderSetup.name} onChange={(e) => setFounderSetup({ ...founderSetup, name: e.target.value })} required />
            </div>
            <div className="grid-2" style={{ gap: 10 }}>
              <div className="field">
                <label>Founder Email</label>
                <input type="email" className="input" placeholder="founder@platform.com" value={founderSetup.email} onChange={(e) => setFounderSetup({ ...founderSetup, email: e.target.value })} required />
              </div>
              <div className="field">
                <label>Phone</label>
                <input className="input" placeholder="+91 ..." value={founderSetup.phone} onChange={(e) => setFounderSetup({ ...founderSetup, phone: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <label>Create Founder Password (min 6 characters)</label>
              <input type="password" className="input" value={founderSetup.password} onChange={(e) => setFounderSetup({ ...founderSetup, password: e.target.value })} required />
            </div>
            {error && <div className="alert-panel alert-danger">{error}</div>}
            <button className="btn btn-primary" type="submit" style={{ width: '100%', padding: 10 }}>
              <ShieldCheck size={15} /> Initialize Founder Control Portal
            </button>
          </form>
        ) : (
          <>
            {/* COLLEGE SELECTOR: shown for College / Teacher / Student / Worker (NOT Master — Master auto-detects college from Founder credentials!) */}
            {!isFounder && !isMaster && colleges.length > 0 && (
              <div className="field" style={{ marginBottom: 14 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Building2 size={13} /> Select Your College ({colleges.length} registered)
                </label>
                <select
                  className="select"
                  value={activeCollegeId}
                  onChange={(e) => { selectCollege(e.target.value); setError(''); }}
                >
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.code}){c.status === 'Suspended' ? ' — [SUSPENDED]' : ''}
                    </option>
                  ))}
                </select>
                {urlCode && activeCollege?.code === urlCode && (
                  <span className="card-sub" style={{ fontSize: 11.5 }}>Direct College Link Active: <code>{activeCollege.code}</code></span>
                )}
              </div>
            )}

            {showCollegeBanner && (
              <div className="row" style={{ marginBottom: 12, gap: 12 }}>
                <img src={db.masterSettings.institutionLogoDataUrl} alt="College Logo" className="login-logo-img" />
                <div>
                  <strong style={{ fontSize: 15 }}>{db.masterSettings.institutionName || activeCollege?.name || 'Campus Portal'}</strong>
                  {db.masterSettings.institutionTagline && <div className="card-sub">{db.masterSettings.institutionTagline}</div>}
                </div>
              </div>
            )}

            <h1 className="login-heading">{heading}</h1>
            <p className="card-sub" style={{ marginBottom: 16 }}>
              {isFounder
                ? `${platform.platformName || 'Campus Sync Platform'} — ${tagline}`
                : isMaster
                  ? 'Sign in with the Master Portal email & password issued by your Platform Founder — your college information loads automatically.'
                  : `${activeCollege?.name || db.masterSettings.institutionName || ''}${activeCollege?.name ? ' — ' : ''}${tagline}`}
            </p>

            {isMaster && colleges.length === 0 && (
              <div className="alert-panel alert-info" style={{ marginBottom: 14 }}>
                No colleges synced on this device yet. Onboard a college in <strong>Founder Portal</strong> or click <strong>Sync</strong> above to pull your Founder-issued Master credentials from GitHub Cloud.
              </div>
            )}

            {!isFounder && !isMaster && activeCollege?.status === 'Suspended' && (
              <div className="alert-panel alert-danger" style={{ marginBottom: 14 }}>
                <strong>College License Suspended:</strong> Portal access for <strong>{activeCollege.name}</strong> is temporarily paused by the Platform Founder.
              </div>
            )}

            {!isFounder && !isMaster && portalUsersCount === 0 && (
              <div className="alert-panel alert-warning" style={{ marginBottom: 14 }}>
                No {portalId} accounts registered yet for this college. Create credentials in <strong>Master Portal</strong> or click <strong>Sync</strong> above to pull data from GitHub.
              </div>
            )}

            {mode === 'login' ? (
              <form className="stack" style={{ gap: 13 }} onSubmit={handleLogin}>
                <div className="field">
                  <label>{isMaster ? 'Master Portal Email' : 'Registered Email'}</label>
                  <input
                    className="input"
                    type="email"
                    placeholder={isMaster ? 'Enter Master email issued by Founder' : 'Enter your official email'}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label>Password</label>
                  <input
                    className="input"
                    type="password"
                    placeholder={isMaster ? 'Enter Master password issued by Founder' : 'Enter your password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                {error && <div className="alert-panel alert-danger">{error}</div>}
                <button className="btn btn-primary" type="submit" style={{ width: '100%', padding: 10 }}>
                  <Lock size={15} /> Sign In
                </button>

                {isFounder ? (
                  <div style={{ marginTop: 4, paddingTop: 12, borderTop: '1px solid var(--border)' }} className="row">
                    <span className="card-sub">Managing {colleges.length} college(s)</span>
                    <button type="button" className="btn btn-sm btn-danger" style={{ marginLeft: 'auto' }} onClick={() => setResetModalOpen(true)}>
                      <RotateCcw size={13} /> Factory Reset Platform
                    </button>
                  </div>
                ) : isMaster ? (
                  <div style={{ marginTop: 4, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
                    <span className="card-sub">
                      Credentials &amp; college details are provisioned by Platform Founder. Need a password reset? Contact your Platform Founder.
                    </span>
                  </div>
                ) : (
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setMode('otp'); setError(''); }}>
                      <KeyRound size={14} /> Forgot Password? OTP Reset
                    </button>
                    <span className="card-sub">{portalUsersCount} active user(s)</span>
                  </div>
                )}
              </form>
            ) : (
              <form className="stack" style={{ gap: 13 }} onSubmit={handleOtpReset}>
                <div className="field">
                  <label>Registered Email</label>
                  <input className="input" type="email" value={otpEmail} onChange={(e) => setOtpEmail(e.target.value)} required />
                </div>
                <button type="button" className="btn" onClick={handleSendOtp}><Mail size={15} /> Generate 6-Digit OTP</button>
                {otpInfo && <div className="alert-panel alert-success">{otpInfo}</div>}
                {sentOtp && (
                  <>
                    <div className="field"><label>Enter OTP</label><input className="input" value={enteredOtp} onChange={(e) => setEnteredOtp(e.target.value)} required /></div>
                    <div className="field"><label>New Password</label><input className="input" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required /></div>
                    <button className="btn btn-primary" type="submit">Verify &amp; Update Password <ArrowRight size={15} /></button>
                  </>
                )}
                {error && <div className="alert-panel alert-danger">{error}</div>}
                <button type="button" className="btn btn-sm" onClick={() => setMode('login')}>Back to Sign In</button>
              </form>
            )}
          </>
        )}

        {showConnectedPortals && (
          <>
            <div className="divider" />
            <div className="card-sub" style={{ marginBottom: 8, fontWeight: 600 }}>Connected Apps</div>
            <div className="portal-links">
              {switchablePortals.map((p) => (
                <a key={p.id} href={getPortalUrl(p.id, portalId, activeCollege?.code || '')} className={`portal-pill ${p.id === portalId ? 'current' : ''}`}>
                  {p.title.replace(' Portal', '')} <ExternalLink size={10} style={{ display: 'inline' }} />
                </a>
              ))}
            </div>
          </>
        )}
      </div>

      <GitHubSyncModal open={syncOpen} onClose={() => setSyncOpen(false)} />
      <DoubleConfirmResetModal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onConfirmReset={handleCompleteFactoryReset}
      />
    </div>
  );
}
