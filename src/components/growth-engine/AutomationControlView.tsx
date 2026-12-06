import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  FileText,
  KeyRound,
  Lock,
  Plug,
  Power,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { api, AuditLogItem, AutomationSettings } from '../../services/api';
import { AuthService } from '../../services/authService';
import { ModalShell, NoticeBanner, StatusBadge } from './uiShared';

interface AutomationControlViewProps {
  killSwitchActive: boolean;
  setKillSwitchActive: (active: boolean) => void;
  onNavigate?: (tab: string) => void;
  onStatsChange?: () => void;
}

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function resolveIntegrationTab(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('whatsapp')) return 'messaging';
  if (n.includes('meta') || n.includes('gemini')) return 'video_pipeline';
  if (n.includes('google business') || n.includes('drive') || n.includes('youtube')) return 'gbp_reviews';
  if (n.includes('search console')) return 'seo_competitors';
  if (n.includes('analytics 4')) return 'analytics';
  if (n.includes('places')) return 'crm';
  return 'safety_logs';
}

export const AutomationControlView: React.FC<AutomationControlViewProps> = ({
  killSwitchActive,
  setKillSwitchActive,
  onNavigate,
  onStatsChange,
}) => {
  const [subTab, setSubTab] = useState<'safety' | 'integrations' | 'logs'>('safety');
  const [logTab, setLogTab] = useState<'audit' | 'ai' | 'integration'>('audit');
  const [settings, setSettings] = useState<AutomationSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  // Integrations & Workers
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [workers, setWorkers] = useState<any[]>([]);
  const [probing, setProbing] = useState(false);

  // Logs
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [aiLogs, setAiLogs] = useState<any[]>([]);
  const [intLogs, setIntLogs] = useState<any[]>([]);
  const [auditResourceFilter, setAuditResourceFilter] = useState('ALL');
  const [auditOffset, setAuditOffset] = useState(0);
  const [selectedAudit, setSelectedAudit] = useState<AuditLogItem | null>(null);

  // Passkey Rotation
  const [currentPasskey, setCurrentPasskey] = useState('');
  const [newPasskey, setNewPasskey] = useState('');
  const [confirmPasskey, setConfirmPasskey] = useState('');
  const [passkeyUpdating, setPasskeyUpdating] = useState(false);

  const [loading, setLoading] = useState(true);
  const [togglingKill, setTogglingKill] = useState(false);
  const [notice, setNotice] = useState<{ text: string; tone?: 'success' | 'error' | 'info' } | null>(null);

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (subTab === 'logs') {
      loadAuditLogs(auditOffset, auditResourceFilter);
    }
  }, [subTab, auditOffset, auditResourceFilter]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [stgRes, intRes, wrkRes] = await Promise.allSettled([
        api.getAutomationSettings(),
        api.getIntegrationsHealth(false),
        api.getWorkerStatus(),
      ]);
      if (stgRes.status === 'fulfilled') {
        setSettings(stgRes.value);
        setKillSwitchActive(Boolean(stgRes.value.emergency_kill_switch));
      }
      if (intRes.status === 'fulfilled') {
        setIntegrations(intRes.value.integrations || []);
        setCheckedAt(intRes.value.checked_at || null);
      }
      if (wrkRes.status === 'fulfilled') {
        setWorkers(wrkRes.value || []);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadAuditLogs = async (offset: number = 0, resourceType: string = auditResourceFilter) => {
    try {
      const [aRows, aiRows, iRows] = await Promise.all([
        api.getAuditLogs({ limit: 40, offset, resource_type: resourceType !== 'ALL' ? resourceType : undefined }),
        api.getAILogs(50).catch(() => []),
        api.getIntegrationLogs(60).catch(() => []),
      ]);
      setAuditLogs(aRows);
      setAiLogs(aiRows);
      setIntLogs(iRows);
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to load logs', tone: 'error' });
    }
  };

  const handleToggleKillSwitch = async () => {
    setTogglingKill(true);
    try {
      const next = !killSwitchActive;
      await api.toggleKillSwitch(next);
      setKillSwitchActive(next);
      setSettings((prev) => (prev ? { ...prev, emergency_kill_switch: next } : prev));
      onStatsChange?.();
      setNotice({
        text: next
          ? 'EMERGENCY KILL SWITCH ACTIVATED — All outbound publishing & webhook replies halted.'
          : 'Emergency Halt lifted — publishing pipelines armed.',
        tone: next ? 'error' : 'success',
      });
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to update kill switch', tone: 'error' });
    } finally {
      setTogglingKill(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSavingSettings(true);
    try {
      const updated = await api.updateAutomationSettings({
        scheduled_publishing_enabled: settings.scheduled_publishing_enabled,
        posting_frequency_days: settings.posting_frequency_days,
        preferred_post_time: settings.preferred_post_time,
        auto_generate_drafts: settings.auto_generate_drafts,
        require_explicit_campaign_approval: settings.require_explicit_campaign_approval,
        require_explicit_review_approval: settings.require_explicit_review_approval,
        ga4_property_id: settings.ga4_property_id || undefined,
      });
      setSettings(updated);
      onStatsChange?.();
      setNotice({ text: 'Safety guardrails & posting schedule saved to Postgres.', tone: 'success' });
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to save automation settings', tone: 'error' });
    } finally {
      setSavingSettings(false);
    }
  };

  const toggleFrequencyDay = (day: string) => {
    if (!settings) return;
    const current = (settings.posting_frequency_days || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = current.some((d) => d.toLowerCase() === day.toLowerCase());
    const next = exists ? current.filter((d) => d.toLowerCase() !== day.toLowerCase()) : [...current, day];
    setSettings({ ...settings, posting_frequency_days: next.join(',') || 'Mon,Thu' });
  };

  const handleProbeIntegrations = async (liveProbe: boolean) => {
    setProbing(true);
    try {
      const [intRes, wrkRes] = await Promise.all([
        api.getIntegrationsHealth(liveProbe),
        api.getWorkerStatus(),
      ]);
      setIntegrations(intRes.integrations || []);
      setCheckedAt(intRes.checked_at || null);
      setWorkers(wrkRes || []);
      setNotice({
        text: liveProbe ? 'Completed live external API probe against Meta & Gemini.' : 'Refreshed integration configuration health.',
        tone: 'success',
      });
    } catch (err: any) {
      setNotice({ text: err?.message || 'Health probe failed', tone: 'error' });
    } finally {
      setProbing(false);
    }
  };

  const handleRotatePasskey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPasskey.length < 8) {
      setNotice({ text: 'New passkey must be at least 8 characters.', tone: 'error' });
      return;
    }
    if (newPasskey !== confirmPasskey) {
      setNotice({ text: 'New passkey and confirmation do not match.', tone: 'error' });
      return;
    }
    setPasskeyUpdating(true);
    try {
      const res = await AuthService.changePasskey(currentPasskey, newPasskey);
      setCurrentPasskey('');
      setNewPasskey('');
      setConfirmPasskey('');
      setNotice({ text: res.message || 'Passkey rotated & previous JWT sessions revoked.', tone: 'success' });
    } catch (err: any) {
      setNotice({ text: err?.message || 'Passkey rotation failed', tone: 'error' });
    } finally {
      setPasskeyUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Master Kill Switch */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            <span>Safety Guardrails, Integrations &amp; System Logs</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Emergency kill switch, publishing cadence guardrails, live API health probes, worker heartbeats, and immutable audit trails.
          </p>
        </div>

        <button
          onClick={handleToggleKillSwitch}
          disabled={togglingKill}
          className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 border transition-all ${
            killSwitchActive
              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-400'
              : 'bg-rose-600 hover:bg-rose-500 text-white border-rose-500'
          }`}
        >
          <Power className="w-4 h-4" />
          <span>{killSwitchActive ? 'RESUME AUTOMATION (LIFT HALT)' : 'ACTIVATE EMERGENCY KILL SWITCH'}</span>
        </button>
      </div>

      <NoticeBanner notice={notice} onDismiss={() => setNotice(null)} />

      {/* Subtabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSubTab('safety')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
            subTab === 'safety' ? 'bg-amber-500 text-slate-950' : 'bg-[#0f172a] text-slate-300 border border-slate-800'
          }`}
        >
          <Lock className="w-3.5 h-3.5" /> Safety &amp; Cadence
        </button>
        <button
          onClick={() => setSubTab('integrations')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
            subTab === 'integrations' ? 'bg-amber-500 text-slate-950' : 'bg-[#0f172a] text-slate-300 border border-slate-800'
          }`}
        >
          <Plug className="w-3.5 h-3.5" /> Integrations &amp; Workers ({integrations.length})
        </button>
        <button
          onClick={() => setSubTab('logs')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
            subTab === 'logs' ? 'bg-amber-500 text-slate-950' : 'bg-[#0f172a] text-slate-300 border border-slate-800'
          }`}
        >
          <FileText className="w-3.5 h-3.5" /> Audit, AI &amp; Sync Logs
        </button>
      </div>

      {/* ==================== TAB 1: SAFETY GUARDRAILS & PASSKEY ==================== */}
      {subTab === 'safety' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
          <form onSubmit={handleSaveSettings} className="lg:col-span-7 bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> Publishing Cadence &amp; Approval Guardrails
            </h2>

            {loading || !settings ? (
              <div className="text-slate-500">Loading settings...</div>
            ) : (
              <>
                <div className="space-y-2.5">
                  <label className="flex items-center justify-between p-3 rounded-lg bg-[#070b14] border border-slate-800 cursor-pointer">
                    <div>
                      <div className="font-semibold text-white">Enable Scheduled Campaign Publishing</div>
                      <div className="text-[11px] text-slate-400">Allow approved posts &amp; reels to dispatch automatically on schedule.</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.scheduled_publishing_enabled}
                      onChange={(e) => setSettings({ ...settings, scheduled_publishing_enabled: e.target.checked })}
                    />
                  </label>
                  <label className="flex items-center justify-between p-3 rounded-lg bg-[#070b14] border border-slate-800 cursor-pointer">
                    <div>
                      <div className="font-semibold text-white">Require Explicit Campaign Approval</div>
                      <div className="text-[11px] text-slate-400">Hold AI-generated drafts until reviewed in Content &amp; Calendar.</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.require_explicit_campaign_approval}
                      onChange={(e) => setSettings({ ...settings, require_explicit_campaign_approval: e.target.checked })}
                    />
                  </label>
                  <label className="flex items-center justify-between p-3 rounded-lg bg-[#070b14] border border-slate-800 cursor-pointer">
                    <div>
                      <div className="font-semibold text-white">Require Explicit Google Review Reply Approval</div>
                      <div className="text-[11px] text-slate-400">Never auto-post unmoderated review replies to Google Maps.</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.require_explicit_review_approval}
                      onChange={(e) => setSettings({ ...settings, require_explicit_review_approval: e.target.checked })}
                    />
                  </label>
                </div>

                <div>
                  <label className="text-slate-300 font-semibold block mb-1.5">Allowed Publishing Days (IST Cadence)</label>
                  <div className="flex flex-wrap gap-1.5">
                    {WEEK_DAYS.map((day) => {
                      const active = (settings.posting_frequency_days || '')
                        .toLowerCase()
                        .includes(day.toLowerCase());
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleFrequencyDay(day)}
                          className={`px-3 py-1.5 rounded-lg font-bold border ${
                            active
                              ? 'bg-amber-500 text-slate-950 border-amber-400'
                              : 'bg-[#070b14] text-slate-400 border-slate-700'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">Preferred Post Time (IST, 24h HH:MM)</label>
                    <input
                      value={settings.preferred_post_time}
                      onChange={(e) => setSettings({ ...settings, preferred_post_time: e.target.value })}
                      placeholder="09:00"
                      className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-slate-300 font-semibold block mb-1">GA4 Property ID (Optional)</label>
                    <input
                      value={settings.ga4_property_id || ''}
                      onChange={(e) => setSettings({ ...settings, ga4_property_id: e.target.value })}
                      placeholder="Numeric Property ID"
                      className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white font-mono"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingSettings ? 'Saving...' : 'Save Guardrail Settings'}</span>
                  </button>
                </div>
              </>
            )}
          </form>

          {/* Passkey Rotation */}
          <form onSubmit={handleRotatePasskey} className="lg:col-span-5 bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-3 h-fit">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-cyan-400" /> Admin Passkey &amp; Session Rotation
            </h2>
            <p className="text-slate-400">
              Rotating your passkey increments token version in Postgres, immediately revoking all prior JWT tokens on other devices.
            </p>
            <input
              required
              type="password"
              value={currentPasskey}
              onChange={(e) => setCurrentPasskey(e.target.value)}
              placeholder="Current Admin Passkey *"
              className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
            <input
              required
              type="password"
              value={newPasskey}
              onChange={(e) => setNewPasskey(e.target.value)}
              placeholder="New Passkey (min 8 chars) *"
              className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
            <input
              required
              type="password"
              value={confirmPasskey}
              onChange={(e) => setConfirmPasskey(e.target.value)}
              placeholder="Confirm New Passkey *"
              className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
            <button
              type="submit"
              disabled={passkeyUpdating}
              className="w-full py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold"
            >
              {passkeyUpdating ? 'Rotating Passkey...' : 'Update Passkey & Revoke Old Sessions'}
            </button>
          </form>
        </div>
      )}

      {/* ==================== TAB 2: INTEGRATIONS HEALTH & WORKER HEARTBEAT ==================== */}
      {subTab === 'integrations' && (
        <div className="space-y-5 text-xs">
          <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="text-slate-400">
              {checkedAt ? `Last verified at ${new Date(checkedAt).toLocaleString('en-IN')}` : 'Live integration status check'}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handleProbeIntegrations(false)}
                disabled={probing}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${probing ? 'animate-spin' : ''}`} /> Refresh Config
              </button>
              <button
                onClick={() => handleProbeIntegrations(true)}
                disabled={probing}
                className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
              >
                {probing ? 'Probing APIs...' : 'Probe Live External APIs'}
              </button>
              <button
                onClick={async () => {
                  await api.triggerSchedulerTick();
                  setWorkers(await api.getWorkerStatus());
                  setNotice({ text: 'Executed manual workflow scheduler tick.', tone: 'success' });
                }}
                className="px-3 py-1.5 rounded-lg bg-cyan-500/20 text-cyan-200 border border-cyan-500/30 font-semibold"
              >
                Run Scheduler Tick
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {integrations.map((item) => (
              <div key={item.name} className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-2.5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white text-sm">{item.name}</span>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="text-slate-400 leading-relaxed">{item.detail}</p>
                </div>
                {onNavigate && (
                  <button
                    onClick={() => onNavigate(resolveIntegrationTab(item.name))}
                    className="self-start text-[11px] text-amber-400 hover:underline font-semibold"
                  >
                    Open Configuration →
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Worker Heartbeat Panel */}
          <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" /> Background Worker Heartbeats
            </h2>
            {workers.length === 0 ? (
              <div className="text-slate-500">No worker heartbeats persisted yet.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {workers.map((w) => (
                  <div key={w.worker_name} className="p-3.5 rounded-lg bg-[#070b14] border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-white">{w.worker_name}</span>
                      <StatusBadge status={w.status} />
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Finished: {w.last_finished_at ? new Date(w.last_finished_at).toLocaleString('en-IN') : 'Pending'}
                    </div>
                    {w.last_error && <div className="text-[11px] text-rose-400">{w.last_error}</div>}
                    {w.last_summary && (
                      <div className="text-[10px] font-mono text-slate-500">{JSON.stringify(w.last_summary)}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: AUDIT, AI & INTEGRATION LOGS ==================== */}
      {subTab === 'logs' && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <button
                onClick={() => setLogTab('audit')}
                className={`px-3 py-1.5 rounded-lg font-bold ${logTab === 'audit' ? 'bg-cyan-500 text-slate-950' : 'bg-[#0f172a] text-slate-300 border border-slate-800'}`}
              >
                Security Audit Trail ({auditLogs.length})
              </button>
              <button
                onClick={() => setLogTab('ai')}
                className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1 ${logTab === 'ai' ? 'bg-cyan-500 text-slate-950' : 'bg-[#0f172a] text-slate-300 border border-slate-800'}`}
              >
                <Bot className="w-3.5 h-3.5" /> AI Logs ({aiLogs.length})
              </button>
              <button
                onClick={() => setLogTab('integration')}
                className={`px-3 py-1.5 rounded-lg font-bold ${logTab === 'integration' ? 'bg-cyan-500 text-slate-950' : 'bg-[#0f172a] text-slate-300 border border-slate-800'}`}
              >
                Sync History ({intLogs.length})
              </button>
            </div>

            {logTab === 'audit' && (
              <div className="flex items-center gap-2">
                <select
                  value={auditResourceFilter}
                  onChange={(e) => {
                    setAuditOffset(0);
                    setAuditResourceFilter(e.target.value);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0f172a] border border-slate-700 text-white"
                >
                  <option value="ALL">All Resources</option>
                  <option value="AUTH">Auth</option>
                  <option value="AUTOMATION">Automation</option>
                  <option value="LEAD">Leads</option>
                  <option value="CAMPAIGN_POST">Campaign Posts</option>
                  <option value="SEO">SEO</option>
                  <option value="MEDIA">Media</option>
                  <option value="META_WEBHOOK">Meta Inbox</option>
                </select>
                <button
                  disabled={auditOffset === 0}
                  onClick={() => setAuditOffset(Math.max(0, auditOffset - 40))}
                  className="px-2.5 py-1.5 rounded bg-slate-800 text-slate-300 disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  disabled={auditLogs.length < 40}
                  onClick={() => setAuditOffset(auditOffset + 40)}
                  className="px-2.5 py-1.5 rounded bg-slate-800 text-slate-300 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </div>

          {logTab === 'audit' && (
            <div className="bg-[#0f172a] border border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[#070b14] text-slate-400 border-b border-slate-800 text-[10px] uppercase">
                  <tr>
                    <th className="p-3">Time</th>
                    <th className="p-3">Action</th>
                    <th className="p-3">Actor</th>
                    <th className="p-3">Resource</th>
                    <th className="p-3">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {auditLogs.map((log) => (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedAudit(log)}
                      className="hover:bg-slate-800/40 cursor-pointer"
                    >
                      <td className="p-3 font-mono text-slate-400 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString('en-IN')}
                      </td>
                      <td className="p-3 font-mono font-bold text-amber-300">{log.action}</td>
                      <td className="p-3 text-slate-200">{log.actor}</td>
                      <td className="p-3 font-mono text-cyan-300">{log.resource_type} {log.resource_id ? `#${log.resource_id}` : ''}</td>
                      <td className="p-3 font-mono text-slate-500">{log.ip_address || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {logTab === 'ai' && (
            <div className="bg-[#0f172a] border border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[#070b14] text-slate-400 border-b border-slate-800 text-[10px] uppercase">
                  <tr>
                    <th className="p-3">Time</th>
                    <th className="p-3">Task</th>
                    <th className="p-3">Provider / Model</th>
                    <th className="p-3">Summary</th>
                    <th className="p-3">Fallback</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {aiLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="p-3 font-mono text-slate-400">{l.created_at ? new Date(l.created_at).toLocaleString('en-IN') : ''}</td>
                      <td className="p-3 font-mono text-white">{l.task_type}</td>
                      <td className="p-3 font-mono text-cyan-300">{l.provider}{l.model_used ? ` · ${l.model_used}` : ''}</td>
                      <td className="p-3 text-slate-300">{l.prompt_summary}</td>
                      <td className="p-3">
                        <StatusBadge status={l.fallback_used ? 'PENDING' : 'VERIFIED'} label={l.fallback_used ? 'FALLBACK' : 'LIVE AI'} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {logTab === 'integration' && (
            <div className="bg-[#0f172a] border border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[#070b14] text-slate-400 border-b border-slate-800 text-[10px] uppercase">
                  <tr>
                    <th className="p-3">Checked</th>
                    <th className="p-3">Integration</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Error / Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {intLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="p-3 font-mono text-slate-400">{l.checked_at ? new Date(l.checked_at).toLocaleString('en-IN') : ''}</td>
                      <td className="p-3 font-bold text-white">{l.integration_name}</td>
                      <td className="p-3"><StatusBadge status={l.status} /></td>
                      <td className="p-3 text-slate-400">{l.last_error || 'OK'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <ModalShell
        isOpen={Boolean(selectedAudit)}
        onClose={() => setSelectedAudit(null)}
        title={`Audit Event: ${selectedAudit?.action || ''}`}
        subtitle={`Actor: ${selectedAudit?.actor || ''} · ${selectedAudit?.timestamp ? new Date(selectedAudit.timestamp).toLocaleString('en-IN') : ''}`}
      >
        {selectedAudit && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded bg-[#070b14] border border-slate-800">
                <span className="text-slate-400">Resource:</span> <strong className="text-white">{selectedAudit.resource_type} #{selectedAudit.resource_id}</strong>
              </div>
              <div className="p-2.5 rounded bg-[#070b14] border border-slate-800">
                <span className="text-slate-400">IP:</span> <strong className="text-white font-mono">{selectedAudit.ip_address || '—'}</strong>
              </div>
            </div>
            <pre className="p-3 rounded-lg bg-[#070b14] border border-slate-800 font-mono text-[11px] text-slate-200 whitespace-pre-wrap">
              {selectedAudit.details || '{}'}
            </pre>
          </div>
        )}
      </ModalShell>
    </div>
  );
};
