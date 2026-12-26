import React, { useState, useEffect } from 'react';
import { Plus, Save, RotateCcw, Sliders, ChevronDown, ChevronUp, Trash2, CheckCircle2 } from 'lucide-react';
import {
  useCampusStore,
  DEFAULT_FOUNDER_OPTIONS,
  DEFAULT_PLATFORM_SETTINGS,
  getFounderOptions,
  getPlatformSettings,
  getFacilityOptions,
  PageHeader,
  FileUploadButton,
} from '@campus/shared-core';

const ALL_SECTIONS = ['branding', 'plans', 'statuses', 'reqCategories', 'certTypes', 'support'];

export default function FounderCustomizationCenter() {
  const { platform, updatePlatform, showToast } = useCampusStore();
  const founderOpts = getFounderOptions(platform);
  const platSettings = getPlatformSettings(platform);

  const [openSections, setOpenSections] = useState({ branding: true });
  const [focusedSub, setFocusedSub] = useState('');
  const [settingsDraft, setSettingsDraft] = useState({ ...platSettings });
  const [listDraft, setListDraft] = useState({});

  useEffect(() => {
    setSettingsDraft({ ...getPlatformSettings(platform) });
  }, [platform.platformSettings, platform.platformName]);

  const toggleSec = (id) => setOpenSections((p) => ({ ...p, [id]: !p[id] }));
  const openFocus = (id, sub = '') => {
    setOpenSections((p) => ({ ...p, [id]: true }));
    setFocusedSub(sub);
  };
  const expandAll = () => {
    const next = {};
    ALL_SECTIONS.forEach((id) => { next[id] = true; });
    setOpenSections(next);
  };
  const collapseAll = () => {
    setOpenSections({});
    setFocusedSub('');
  };

  const saveBranding = (e) => {
    e.preventDefault();
    updatePlatform((prev) => ({
      ...prev,
      platformName: settingsDraft.platformName.trim() || prev.platformName,
      platformSettings: {
        ...getPlatformSettings(prev),
        ...settingsDraft,
        platformName: settingsDraft.platformName.trim() || DEFAULT_PLATFORM_SETTINGS.platformName,
        defaultMaxStudents: Number(settingsDraft.defaultMaxStudents) || 3000,
      },
    }), 'Platform branding, logo & onboarding defaults saved!');
  };

  const handlePlatformLogoUpload = (fileRes) => {
    setSettingsDraft((p) => ({ ...p, platformLogoDataUrl: fileRes.dataUrl, platformLogoName: fileRes.name }));
    updatePlatform((prev) => ({
      ...prev,
      platformSettings: {
        ...getPlatformSettings(prev),
        platformLogoDataUrl: fileRes.dataUrl,
        platformLogoName: fileRes.name,
      },
    }), 'Platform logo uploaded!');
  };

  const addOption = (key) => {
    const val = (listDraft[key] || '').trim();
    const curr = founderOpts[key] || [];
    if (!val || curr.some((x) => x.toLowerCase() === val.toLowerCase())) return;
    updatePlatform((prev) => ({
      ...prev,
      founderOptions: { ...getFounderOptions(prev), [key]: [...curr, val] },
    }), `Added "${val}"`);
    setListDraft((p) => ({ ...p, [key]: '' }));
  };

  const removeOption = (key, val) => {
    const curr = founderOpts[key] || [];
    if (curr.length <= 1) {
      showToast('Keep at least one option in this list.', 'error');
      return;
    }
    updatePlatform((prev) => ({
      ...prev,
      founderOptions: { ...getFounderOptions(prev), [key]: curr.filter((x) => x !== val) },
    }), `Removed "${val}"`);
  };

  const resetOptionKey = (key) => {
    updatePlatform((prev) => ({
      ...prev,
      founderOptions: { ...getFounderOptions(prev), [key]: [...DEFAULT_FOUNDER_OPTIONS[key]] },
    }), 'Restored default options!');
  };

  // Push Founder's default certificate types to all existing colleges (merging without deleting college custom ones)
  const syncCertTypesToAllColleges = () => {
    const defaults = founderOpts.defaultCertificateTypes || [];
    updatePlatform((prev) => {
      const nextDbs = { ...prev.collegeDbs };
      Object.keys(nextDbs).forEach((cid) => {
        const cdb = nextDbs[cid];
        const prevFac = getFacilityOptions(cdb);
        const merged = Array.from(new Set([...prevFac.certificateTypes, ...defaults]));
        nextDbs[cid] = {
          ...cdb,
          masterSettings: {
            ...cdb.masterSettings,
            facilityOptions: { ...prevFac, certificateTypes: merged },
          },
        };
      });
      return { ...prev, collegeDbs: nextDbs };
    }, 'Synced default certificate types to all onboarded colleges!');
  };

  const sections = [
    {
      id: 'branding',
      num: 1,
      name: 'Platform Brand, Logo, Support & Handover Defaults',
      desc: 'Customize Platform Name, Founder Logo, Support Contacts, Default Academic Year, Default Max Students & Handover Letter Footer',
      buttons: [{ label: 'Customize Branding & Defaults', subKey: 'branding' }],
    },
    {
      id: 'plans',
      num: 2,
      name: 'College Subscription Plan Tiers',
      desc: 'Customize plan tiers shown when onboarding colleges (e.g. Standard, Pro, Enterprise, Autonomous Campus)',
      buttons: [{ label: `Plan Tiers (${founderOpts.planTiers.length})`, subKey: 'planTiers' }],
    },
    {
      id: 'statuses',
      num: 3,
      name: 'College License Statuses',
      desc: 'Customize college license status badges across your Founder directory',
      buttons: [{ label: `License Statuses (${founderOpts.licenseStatuses.length})`, subKey: 'licenseStatuses' }],
    },
    {
      id: 'reqCategories',
      num: 4,
      name: 'Master → Founder Update Request Categories',
      desc: 'Customize the categories Master Portal admins choose when requesting updates from you',
      buttons: [{ label: `Request Categories (${founderOpts.founderRequestCategories.length})`, subKey: 'founderRequestCategories' }],
    },
    {
      id: 'certTypes',
      num: 5,
      name: 'Platform Default Student Certificate Types',
      desc: 'Default certificate list provisioned to every new college (and pushable to existing colleges)',
      buttons: [{ label: `Certificate Types (${founderOpts.defaultCertificateTypes.length})`, subKey: 'defaultCertificateTypes' }],
    },
    {
      id: 'support',
      num: 6,
      name: 'Onboarding & Support Channels',
      desc: 'Customize Founder support & physical onboarding channels',
      buttons: [{ label: `Support Channels (${founderOpts.supportChannels.length})`, subKey: 'supportChannels' }],
    },
  ];

  const renderChipEditor = (key, label, placeholder, extraAction = null) => (
    <div className="stack custom-panel-body">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div className="custom-input-row" style={{ flex: 1, maxWidth: 480 }}>
          <input
            className="input"
            placeholder={placeholder}
            value={listDraft[key] || ''}
            onChange={(e) => setListDraft((p) => ({ ...p, [key]: e.target.value }))}
          />
          <button type="button" className="btn btn-sm btn-primary" onClick={() => addOption(key)}>
            <Plus size={13} /> Add
          </button>
        </div>
        <div className="row">
          {extraAction}
          <button type="button" className="btn btn-sm" onClick={() => resetOptionKey(key)}>
            <RotateCcw size={13} /> Reset Defaults
          </button>
        </div>
      </div>
      <div className="custom-chip-list">
        {(founderOpts[key] || []).map((val) => (
          <span key={val} className="custom-chip">
            {val}
            <button type="button" className="custom-chip-remove" title={`Remove ${val}`} onClick={() => removeOption(key, val)}>×</button>
          </span>
        ))}
      </div>
    </div>
  );

  return (
    <div className="stack">
      <PageHeader
        title="Founder Portal Customization Center"
        subtitle="Customize every Founder platform setting, logo, plan tier, license status, Master-to-Founder request category & default certificate list."
        actions={
          <div className="row">
            <button type="button" className="btn btn-sm" onClick={expandAll}>Expand All</button>
            <button type="button" className="btn btn-sm" onClick={collapseAll}>Collapse All</button>
          </div>
        }
      />

      <div className="stack">
        {sections.map((sec) => {
          const isOpen = !!openSections[sec.id];
          return (
            <div key={sec.id} className="card custom-section-card stack">
              <div className="custom-dir-row">
                <div className="row" style={{ alignItems: 'flex-start', flex: '1 1 280px', minWidth: 0 }}>
                  <span className="emp-section-num">{sec.num}</span>
                  <div style={{ minWidth: 0 }}>
                    <div className="card-title">Section: {sec.name}</div>
                    <div className="card-sub">{sec.desc}</div>
                  </div>
                </div>
                <div className="custom-dir-actions">
                  {sec.buttons.map((b) => (
                    <button
                      key={b.subKey}
                      type="button"
                      className={`btn btn-sm ${isOpen && focusedSub === b.subKey ? 'btn-primary' : ''}`}
                      onClick={() => openFocus(sec.id, b.subKey)}
                    >
                      <Sliders size={13} /> {b.label}
                    </button>
                  ))}
                  <button type="button" className="btn btn-sm" onClick={() => toggleSec(sec.id)}>
                    {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                </div>
              </div>

              {isOpen && sec.id === 'branding' && (
                <form className="stack custom-panel-body" onSubmit={saveBranding}>
                  <div className="row" style={{ gap: 16, alignItems: 'center' }}>
                    <div className="logo-preview-box" style={{ width: 88, height: 88 }}>
                      {settingsDraft.platformLogoDataUrl
                        ? <img src={settingsDraft.platformLogoDataUrl} alt="Platform Logo" />
                        : <span>No Platform<br />Logo</span>}
                    </div>
                    <div className="row">
                      <FileUploadButton
                        label={settingsDraft.platformLogoDataUrl ? 'Replace Platform Logo' : 'Upload Platform Logo (PNG/JPG)'}
                        accept="image/png,image/jpeg,image/webp"
                        onUploaded={handlePlatformLogoUpload}
                        onError={(m) => showToast(m, 'error')}
                      />
                      {settingsDraft.platformLogoDataUrl && (
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => {
                            setSettingsDraft((p) => ({ ...p, platformLogoDataUrl: '', platformLogoName: '' }));
                            updatePlatform((prev) => ({
                              ...prev,
                              platformSettings: { ...getPlatformSettings(prev), platformLogoDataUrl: '', platformLogoName: '' },
                            }), 'Platform logo removed.');
                          }}
                        >
                          <Trash2 size={13} /> Remove Logo
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid-3">
                    <div className="field"><label>Platform / Company Name</label><input className="input" value={settingsDraft.platformName} onChange={(e) => setSettingsDraft({ ...settingsDraft, platformName: e.target.value })} required /></div>
                    <div className="field" style={{ gridColumn: 'span 2' }}><label>Platform Tagline</label><input className="input" value={settingsDraft.platformTagline} onChange={(e) => setSettingsDraft({ ...settingsDraft, platformTagline: e.target.value })} /></div>
                    <div className="field"><label>Founder Support Email</label><input type="email" className="input" placeholder="support@yourplatform.com" value={settingsDraft.supportEmail} onChange={(e) => setSettingsDraft({ ...settingsDraft, supportEmail: e.target.value })} /></div>
                    <div className="field"><label>Founder Support Phone</label><input className="input" placeholder="+91 ..." value={settingsDraft.supportPhone} onChange={(e) => setSettingsDraft({ ...settingsDraft, supportPhone: e.target.value })} /></div>
                    <div className="field"><label>Default Academic Year</label><input className="input" value={settingsDraft.defaultAcademicYear} onChange={(e) => setSettingsDraft({ ...settingsDraft, defaultAcademicYear: e.target.value })} /></div>
                    <div className="field"><label>Default Max Students per College</label><input type="number" className="input" value={settingsDraft.defaultMaxStudents} onChange={(e) => setSettingsDraft({ ...settingsDraft, defaultMaxStudents: e.target.value })} /></div>
                    <div className="field" style={{ gridColumn: 'span 2' }}><label>Handover Letter PDF Footer Note</label><input className="input" value={settingsDraft.handoverFooterNote} onChange={(e) => setSettingsDraft({ ...settingsDraft, handoverFooterNote: e.target.value })} /></div>
                  </div>
                  <div>
                    <button type="submit" className="btn btn-primary"><Save size={14} /> Save Platform Customizations</button>
                  </div>
                </form>
              )}

              {isOpen && sec.id === 'plans' && renderChipEditor('planTiers', 'Plan Tiers', 'Add new Plan Tier (e.g. University Multi-Campus, Basic)...')}
              {isOpen && sec.id === 'statuses' && renderChipEditor('licenseStatuses', 'License Statuses', 'Add new License Status (e.g. Renewal Due, Grace Period)...')}
              {isOpen && sec.id === 'reqCategories' && renderChipEditor('founderRequestCategories', 'Request Categories', 'Add Master → Founder Request Category...')}
              {isOpen && sec.id === 'certTypes' && renderChipEditor(
                'defaultCertificateTypes',
                'Certificate Types',
                'Add Certificate Type (e.g. Migration Certificate, Fee Structure)...',
                <button type="button" className="btn btn-sm btn-success" onClick={syncCertTypesToAllColleges}>
                  <CheckCircle2 size={13} /> Push to All Existing Colleges
                </button>
              )}
              {isOpen && sec.id === 'support' && renderChipEditor('supportChannels', 'Support Channels', 'Add Support Channel...')}
            </div>
          );
        })}
      </div>
    </div>
  );
}
