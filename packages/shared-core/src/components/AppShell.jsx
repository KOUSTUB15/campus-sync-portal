import React, { useState } from 'react';
import { Bell, Sun, Moon, LogOut, Menu, ExternalLink, Search, SlidersHorizontal } from 'lucide-react';
import { useCampusStore } from '../StoreContext.jsx';
import { PORTAL_CONFIG, getPortalUrl } from '../portalUrls.js';
import { getPlatformSettings } from '../initialData.js';
import { Modal, EmptyState } from './UI.jsx';
import { InstallAppButton } from './InstallAppModal.jsx';

export function AppShell({ portalId, roleBadge, icon: BrandIcon, navGroups, activeTab, onTabChange, children }) {
  const { db, platform, activeCollege, theme, toggleTheme, density, toggleDensity, currentUser, logout } = useCampusStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [navSearch, setNavSearch] = useState('');

  const cfg = PORTAL_CONFIG[portalId];
  const isFounder = portalId === 'founder';
  const platSettings = getPlatformSettings(platform);
  const notices = isFounder ? (platform.platformNotices || []) : (db.globalNotices || []);
  const logoUrl = isFounder
    ? (platSettings.platformLogoDataUrl || '')
    : (db.masterSettings?.institutionLogoDataUrl || activeCollege?.logoDataUrl || '');
  const collegeCode = activeCollege?.code || db.masterSettings?.institutionCode || '';

  // STRICT VISIBILITY RULE: Show Connected Portals ONLY in Founder, Master & College portals
  const showConnectedPortals = ['founder', 'master', 'college'].includes(portalId);
  const connectedPortals = isFounder
    ? Object.values(PORTAL_CONFIG)
    : Object.values(PORTAL_CONFIG).filter((p) => p.id !== 'founder');

  const totalNavItems = navGroups.reduce((acc, g) => acc + (g.items?.length || 0), 0);
  const q = navSearch.trim().toLowerCase();
  const filteredGroups = q
    ? navGroups
        .map((g) => ({
          ...g,
          items: (g.items || []).filter((item) => item.label.toLowerCase().includes(q)),
        }))
        .filter((g) => g.items.length > 0)
    : navGroups;

  return (
    <div className="app-layout">
      <div className={`mobile-backdrop ${mobileOpen ? 'open' : ''}`} onClick={() => setMobileOpen(false)} />
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="brand-box">
          {logoUrl ? (
            <img src={logoUrl} alt="Logo" className="brand-logo-img" />
          ) : (
            <div className="brand-icon">{BrandIcon && <BrandIcon size={19} />}</div>
          )}
          <div style={{ minWidth: 0 }}>
            <div className="brand-title">{cfg.title}</div>
            <div className="brand-sub">{roleBadge || currentUser?.subRole || cfg.subtitle}</div>
          </div>
        </div>

        {totalNavItems >= 6 && (
          <div className="sidebar-search-wrap">
            <Search size={13} className="sidebar-search-icon" />
            <input
              className="input sidebar-search-input"
              placeholder="Quick find menu..."
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
            />
          </div>
        )}

        <nav style={{ flex: 1 }}>
          {filteredGroups.map((group) => (
            <div key={group.label}>
              <div className="nav-group-label">{group.label}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                    onClick={() => { onTabChange(item.id); setMobileOpen(false); }}
                  >
                    {Icon && <Icon size={16} />}
                    <span>{item.label}</span>
                    {item.badge > 0 && <span className="nav-badge">{item.badge}</span>}
                  </button>
                );
              })}
            </div>
          ))}
          {filteredGroups.length === 0 && (
            <div className="card-sub" style={{ padding: '10px 8px' }}>No matching menu item.</div>
          )}
        </nav>

        {showConnectedPortals && (
          <div className="sidebar-footer">
            <div className="nav-group-label" style={{ padding: '2px 4px' }}>
              {isFounder ? (collegeCode ? `Connected Apps (${collegeCode})` : 'Connected Apps') : 'Connected Apps'}
            </div>
            <div className="portal-links">
              {connectedPortals.map((p) => (
                <a
                  key={p.id}
                  href={getPortalUrl(p.id, portalId, collegeCode)}
                  target={p.id === portalId ? '_self' : '_blank'}
                  rel="noreferrer"
                  className={`portal-pill ${p.id === portalId ? 'current' : ''}`}
                >
                  {p.title.replace(' Portal', '')} {p.id !== portalId && <ExternalLink size={10} style={{ display: 'inline' }} />}
                </a>
              ))}
            </div>
          </div>
        )}
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="btn btn-sm mobile-toggle" onClick={() => setMobileOpen((o) => !o)} aria-label="Menu">
              <Menu size={16} />
            </button>
            {logoUrl && <img src={logoUrl} alt="Logo" className="topbar-logo-img" />}
            <div>
              <div className="topbar-inst-name">
                {isFounder
                  ? `${platSettings.platformName} — Founder Control`
                  : (db.masterSettings.institutionName || activeCollege?.name || 'Academic Management System')}
              </div>
              <div className="card-sub">
                {isFounder
                  ? `Managing ${(platform.colleges || []).length} College(s) · ${platSettings.platformTagline}`
                  : `Code: ${collegeCode || '—'} · Session ${db.masterSettings.academicYear} · ${db.masterSettings.activeSemester}`}
              </div>
            </div>
          </div>

          <div className="topbar-right">
            <InstallAppButton portalId={portalId} />

            <button className="btn btn-sm" onClick={toggleDensity} title={`Switch View Spacing (Current: ${density})`}>
              <SlidersHorizontal size={14} />
              <span style={{ fontSize: 11.5 }}>{density === 'compact' ? 'Compact' : 'Comfort'}</span>
            </button>

            <button className="btn btn-sm" onClick={() => setNotifOpen(true)} title={isFounder ? 'Platform Notices' : 'Global Notices'}>
              <Bell size={14} />
              <span>{notices.length}</span>
            </button>

            <button className="btn btn-sm" onClick={toggleTheme} title="Switch Classic Light / Dark Mode">
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>

            {currentUser && (
              <div className="row" style={{ gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onTabChange('profile')}
                  title="Open Profile & GitHub Sync Status"
                >
                  <span>{currentUser.name} &middot; {currentUser.subRole}</span>
                </button>
                <button className="btn btn-sm btn-danger" onClick={logout} title="Sign Out">
                  <LogOut size={14} />
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="content-wrap">{children}</main>
      </div>

      <Modal open={notifOpen} onClose={() => setNotifOpen(false)} title={isFounder ? 'Founder Broadcast Notices' : 'Global Notifications & Circulars'}>
        {notices.length === 0 ? (
          <EmptyState title="No Notices Published" message="Notices will appear here." />
        ) : (
          <div className="stack" style={{ gap: 10 }}>
            {notices.map((n) => (
              <div key={n.id} className="card" style={{ padding: 14 }}>
                <div className="row" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
                  <strong>{n.title}</strong>
                  <span className={`badge ${n.priority === 'High' ? 'badge-danger' : 'badge-info'}`}>{n.priority}</span>
                </div>
                <p className="card-sub">{n.body}</p>
                <div className="card-sub" style={{ fontSize: 11, marginTop: 4 }}>{n.audience || n.targetCollegeId} &middot; By {n.postedBy} &middot; {n.date}</div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
