import React, { useEffect, useMemo, useState } from 'react';
import {
  Instagram,
  Key,
  MessageSquare,
  RefreshCw,
  Send,
  UserCheck,
  Users,
} from 'lucide-react';
import { api, API_HOST } from '../../services/api';
import { NoticeBanner, StatusBadge } from './uiShared';

export const WhatsAppSalesView: React.FC = () => {
  const [subTab, setSubTab] = useState<'whatsapp' | 'ig_inbox'>('whatsapp');
  const [status, setStatus] = useState<any>(null);
  const [templates, setTemplates] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [webhookEvents, setWebhookEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected buyer thread or manual phone
  const [selectedThreadPhone, setSelectedThreadPhone] = useState<string>('');
  const [phone, setPhone] = useState('');
  const [selectedLeadId, setSelectedLeadId] = useState<number | undefined>(undefined);
  const [body, setBody] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [templateParam1, setTemplateParam1] = useState('Partner');
  const [templateParam2, setTemplateParam2] = useState('Frozen Food & Dairy');
  const [sending, setSending] = useState(false);

  // Cloud API connect form
  const [phoneNumberId, setPhoneNumberId] = useState('');
  const [accessToken, setAccessToken] = useState('');
  const [wabaId, setWabaId] = useState('');
  const [verifyToken, setVerifyToken] = useState('');

  // Option C: IG reply drafts per event ID
  const [igReplyDrafts, setIgReplyDrafts] = useState<Record<number, string>>({});
  const [replyingEventId, setReplyingEventId] = useState<number | null>(null);

  const [notice, setNotice] = useState<{ text: string; tone?: 'success' | 'error' | 'info' } | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [st, tpls, msgs, leadRows, igRows] = await Promise.all([
        api.getWhatsAppStatus(),
        api.listWhatsAppTemplates().catch(() => []),
        api.listWhatsAppMessages().catch(() => []),
        api.listCrmLeads().catch(() => []),
        api.listMetaWebhookEvents(50).catch(() => []),
      ]);
      setStatus(st);
      setTemplates(tpls || []);
      setMessages(msgs || []);
      setLeads(leadRows || []);
      setWebhookEvents(igRows || []);
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to load messaging data', tone: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const groupedThreads = useMemo(() => {
    const map = new Map<string, { phone: string; messages: any[]; lastAt: string }>();
    messages.forEach((m) => {
      const key = m.phone || 'Unknown';
      const existing = map.get(key);
      const entry: { phone: string; messages: any[]; lastAt: string } = existing || {
        phone: key,
        messages: [],
        lastAt: m.created_at || '',
      };
      entry.messages.push(m);
      if ((m.created_at || '') > entry.lastAt) entry.lastAt = m.created_at;
      map.set(key, entry);
    });
    return Array.from(map.values()).sort((a, b) => (b.lastAt || '').localeCompare(a.lastAt || ''));
  }, [messages]);

  const activeThreadMessages = useMemo(() => {
    if (!selectedThreadPhone) return messages;
    return messages.filter((m) => m.phone === selectedThreadPhone);
  }, [messages, selectedThreadPhone]);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.connectWhatsApp({
        phone_number_id: phoneNumberId.trim(),
        access_token: accessToken.trim(),
        waba_id: wabaId.trim() || undefined,
        verify_token: verifyToken.trim() || undefined,
      });
      setStatus(res);
      setAccessToken('');
      setNotice({ text: 'WhatsApp Business Cloud API connected and verified.', tone: 'success' });
    } catch (err: any) {
      setNotice({ text: err?.message || 'WhatsApp connection failed', tone: 'error' });
    }
  };

  const handleApplyTemplate = (t: any) => {
    setSelectedTemplate(t.name);
    let rendered = String(t.body || '');
    rendered = rendered.replace('{{1}}', templateParam1 || 'Partner').replace('{{2}}', templateParam2 || 'Wholesale Stock');
    setBody(rendered);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await api.sendWhatsAppMessage({
        phone,
        body,
        lead_id: selectedLeadId,
        template_name: selectedTemplate || undefined,
        template_params: selectedTemplate ? [templateParam1, templateParam2] : undefined,
      });
      if (res.sent) {
        setNotice({ text: `Dispatched via WhatsApp Cloud API (ID: ${res.wa_message_id}).`, tone: 'success' });
        setBody('');
        setSelectedTemplate('');
      } else {
        setNotice({ text: `Delivery blocked (${res.status}): ${res.error || 'See delivery log'}`, tone: 'error' });
      }
      await loadAll();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to send WhatsApp message', tone: 'error' });
    } finally {
      setSending(false);
    }
  };

  const handleHandover = async (targetPhone: string) => {
    try {
      const res = await api.handoverWhatsApp(targetPhone, 'Depot Sales Lead');
      setNotice({ text: `Thread ${targetPhone} handed over to ${res.assigned_owner}.`, tone: 'success' });
    } catch (err: any) {
      setNotice({ text: err?.message || 'Handover failed', tone: 'error' });
    }
  };

  const handleIgReply = async (ev: any) => {
    const draft = (igReplyDrafts[ev.id] || '').trim();
    if (!draft) return;
    setReplyingEventId(ev.id);
    try {
      await api.replyMetaWebhookEvent(ev.id, draft);
      setNotice({ text: `Replied to @${ev.sender_username || ev.sender_id} via Meta Graph API.`, tone: 'success' });
      setIgReplyDrafts((prev) => ({ ...prev, [ev.id]: '' }));
      await loadAll();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Meta reply failed', tone: 'error' });
    } finally {
      setReplyingEventId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-emerald-400" />
            <span>WhatsApp Sales &amp; Instagram Social Inbox</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Official Meta WhatsApp Cloud API buyer threads + live Instagram &quot;RATES&quot; comment/DM webhook inbox.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            status={status?.connected ? 'CONNECTED' : 'NOT_CONNECTED'}
            label={status?.connected ? 'WhatsApp Connected' : 'WhatsApp Not Connected'}
          />
          <button
            onClick={loadAll}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
            title="Refresh threads & webhook events"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <NoticeBanner notice={notice} onDismiss={() => setNotice(null)} />

      {/* Subtabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSubTab('whatsapp')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
            subTab === 'whatsapp'
              ? 'bg-emerald-500 text-slate-950'
              : 'bg-[#0f172a] text-slate-300 border border-slate-800 hover:bg-slate-800'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>WhatsApp Cloud API Desk ({messages.length})</span>
        </button>
        <button
          onClick={() => setSubTab('ig_inbox')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
            subTab === 'ig_inbox'
              ? 'bg-pink-500 text-white'
              : 'bg-[#0f172a] text-slate-300 border border-slate-800 hover:bg-slate-800'
          }`}
        >
          <Instagram className="w-3.5 h-3.5" />
          <span>IG Comment &quot;RATES&quot; &amp; DM Inbox ({webhookEvents.length})</span>
        </button>
      </div>

      {/* ==================== TAB 1: WHATSAPP CLOUD API ==================== */}
      {subTab === 'whatsapp' && (
        <div className="space-y-6">
          {!status?.connected && (
            <form onSubmit={handleConnect} className="bg-[#0f172a] border border-amber-500/30 rounded-xl p-5 space-y-3 text-xs">
              <div className="font-bold text-white flex items-center gap-2">
                <Key className="w-4 h-4 text-amber-400" />
                <span>Connect Official WhatsApp Business Cloud API (Meta Graph v21.0)</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  required
                  value={phoneNumberId}
                  onChange={(e) => setPhoneNumberId(e.target.value)}
                  placeholder="Phone Number ID *"
                  className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white font-mono"
                />
                <input
                  required
                  type="password"
                  value={accessToken}
                  onChange={(e) => setAccessToken(e.target.value)}
                  placeholder="Permanent Access Token *"
                  className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white font-mono"
                />
                <input
                  value={wabaId}
                  onChange={(e) => setWabaId(e.target.value)}
                  placeholder="WABA ID (optional)"
                  className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white font-mono"
                />
                <input
                  value={verifyToken}
                  onChange={(e) => setVerifyToken(e.target.value)}
                  placeholder="Webhook Verify Token (optional)"
                  className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white font-mono"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-[#070b14] border border-slate-800 rounded-lg px-3 py-2 text-slate-300">
                <span>
                  Meta Webhook Callback URL:{' '}
                  <code className="text-emerald-300 font-mono">{API_HOST.replace(/\/$/, '')}/api/v1/whatsapp/webhook</code>
                </span>
                <span className="text-amber-300">Subscribe fields: messages · message_template_status_update</span>
              </div>
              <div className="flex justify-end">
                <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold">
                  Verify &amp; Save Cloud API Credentials
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Compose Panel */}
            <form onSubmit={handleSend} className="lg:col-span-5 bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-4 text-xs">
              <h2 className="text-sm font-bold text-white">Send Official Buyer Message</h2>

              <div>
                <label className="text-slate-300 font-semibold block mb-1 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-amber-400" />
                  <span>Pick Saved CRM Buyer (optional)</span>
                </label>
                <select
                  value={selectedLeadId ?? ''}
                  onChange={(e) => {
                    const id = e.target.value ? Number(e.target.value) : undefined;
                    setSelectedLeadId(id);
                    const found = leads.find((l) => l.id === id);
                    if (found) {
                      setPhone(found.phone);
                      setTemplateParam1(found.contact_person || found.business_name);
                      setSelectedThreadPhone(found.phone);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
                >
                  <option value="">-- Enter phone manually below --</option>
                  {leads
                    .filter((l) => !l.opted_out_whatsapp && !String(l.phone || '').includes('UNAVAILABLE'))
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.business_name} ({l.phone})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Recipient Phone *</label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile or 91XXXXXXXXXX"
                  className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white font-mono"
                />
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-slate-300 font-semibold block">WhatsApp Message Templates</label>
                  {templates.some((t) => t.source === 'meta_graph_api' && t.verified) ? (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold">
                      Synced from Meta WABA
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold">
                      Unverified Local Presets · Connect WABA ID to Sync Approved Templates
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={templateParam1}
                    onChange={(e) => setTemplateParam1(e.target.value)}
                    placeholder="Var {{1}}: Buyer Name"
                    className="px-2.5 py-1.5 rounded bg-[#070b14] border border-slate-700 text-white"
                  />
                  <input
                    value={templateParam2}
                    onChange={(e) => setTemplateParam2(e.target.value)}
                    placeholder="Var {{2}}: Product / Topic"
                    className="px-2.5 py-1.5 rounded bg-[#070b14] border border-slate-700 text-white"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {templates.map((t) => (
                    <button
                      key={t.name}
                      type="button"
                      onClick={() => handleApplyTemplate(t)}
                      className={`px-2.5 py-1 rounded border text-[11px] flex items-center gap-1.5 ${
                        selectedTemplate === t.name
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300 font-bold'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                      }`}
                    >
                      <span>{(t.language || 'en').toUpperCase()}: {t.name}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-mono ${
                          t.verified
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {t.verified ? 'APPROVED' : t.status || 'SAMPLE'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Message Body *</label>
                <textarea
                  required
                  rows={4}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
                />
              </div>

              <button
                type="submit"
                disabled={sending}
                className="w-full px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sending ? 'Dispatching...' : 'Send via WhatsApp Cloud API'}</span>
              </button>
            </form>

            {/* Buyer Threads + Conversation Log */}
            <div className="lg:col-span-7 bg-[#0f172a] border border-slate-800 rounded-xl p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-white">
                  Buyer Threads ({groupedThreads.length}) · Messages ({activeThreadMessages.length})
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setSelectedThreadPhone('')}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                      !selectedThreadPhone ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    All ({messages.length})
                  </button>
                  {groupedThreads.slice(0, 6).map((thr) => (
                    <button
                      key={thr.phone}
                      onClick={() => {
                        setSelectedThreadPhone(thr.phone);
                        setPhone(thr.phone);
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono ${
                        selectedThreadPhone === thr.phone
                          ? 'bg-emerald-500 text-slate-950 font-bold'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {thr.phone} ({thr.messages.length})
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {activeThreadMessages.length === 0 ? (
                  <div className="py-12 text-center text-slate-500 text-xs">
                    No WhatsApp messages logged yet.
                  </div>
                ) : (
                  activeThreadMessages.map((m) => (
                    <div key={m.id} className="p-3 rounded-lg bg-[#070b14] border border-slate-800 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-amber-300">
                          {m.direction} · {m.phone}
                        </span>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={m.status} />
                          <span className="text-[10px] text-slate-500">
                            {m.created_at ? new Date(m.created_at).toLocaleString('en-IN') : ''}
                          </span>
                        </div>
                      </div>
                      <p className="text-slate-200 whitespace-pre-wrap">{m.body}</p>
                      {m.error_detail && <p className="text-[11px] text-rose-400">{m.error_detail}</p>}
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setPhone(m.phone);
                            setSelectedThreadPhone(m.phone);
                          }}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-300"
                        >
                          Reply Here
                        </button>
                        <button
                          type="button"
                          onClick={() => handleHandover(m.phone)}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-cyan-300 border border-slate-700 flex items-center gap-1"
                        >
                          <UserCheck className="w-3 h-3" />
                          <span>Human Handover</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: OPTION C — INSTAGRAM COMMENT / DM WEBHOOK INBOX ==================== */}
      {subTab === 'ig_inbox' && (
        <div className="space-y-4">
          <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
            <div>
              <h2 className="text-sm font-bold text-white">Instagram Comments (&quot;RATES&quot; / &quot;PRICE&quot;) &amp; Meta DM Webhook Inbox</h2>
              <p className="text-slate-400 mt-0.5">
                Webhook Callback URL: <code className="text-pink-300 font-mono">{API_HOST.replace(/\/$/, '')}/api/v1/meta/webhook</code> · Subscribe Meta App Webhooks to Instagram <code>comments</code> &amp; <code>messages</code> with verify token configured in backend.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded bg-pink-500/15 text-pink-300 border border-pink-500/30 font-mono">
              {webhookEvents.length} Captured Events
            </span>
          </div>

          {webhookEvents.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs bg-[#0f172a] border border-slate-800 rounded-xl space-y-2 px-4">
              <p>
                No live Instagram comment or DM webhook events have arrived from Meta yet.
              </p>
              <p className="text-slate-500">
                Ensure your Meta App Dashboard subscribes this callback URL (<code>{API_HOST.replace(/\/$/, '')}/api/v1/meta/webhook</code>) to <code>comments</code> &amp; <code>messages</code> and App Mode is Live for public Instagram accounts.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {webhookEvents.map((ev) => (
                <div key={ev.id} className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-pink-500/15 text-pink-300 font-mono uppercase text-[10px] font-bold">
                        {ev.platform} · {ev.event_type}
                      </span>
                      <span className="font-bold text-white">@{ev.sender_username || ev.sender_id}</span>
                      {ev.lead_id && (
                        <span className="text-[10px] font-mono text-amber-300">CRM Lead #{ev.lead_id}</span>
                      )}
                      {ev.enquiry_id && (
                        <span className="text-[10px] font-mono text-cyan-300">Enquiry #{ev.enquiry_id}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={ev.reply_sent ? 'PUBLISHED' : 'PENDING'} label={ev.reply_sent ? 'REPLIED' : 'AWAITING REPLY'} />
                      <span className="text-[10px] text-slate-500">
                        {ev.created_at ? new Date(ev.created_at).toLocaleString('en-IN') : ''}
                      </span>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-[#070b14] border border-slate-800 text-slate-200">
                    {ev.message_text}
                  </div>

                  {ev.reply_text && (
                    <div className="p-2 rounded bg-emerald-950/25 border border-emerald-500/25 text-emerald-200 text-[11px]">
                      <strong>Sent Reply:</strong> {ev.reply_text}
                    </div>
                  )}
                  {ev.reply_error && (
                    <div className="text-[11px] text-amber-300">{ev.reply_error}</div>
                  )}

                  <div className="flex gap-2">
                    <input
                      value={igReplyDrafts[ev.id] || ''}
                      onChange={(e) => setIgReplyDrafts((prev) => ({ ...prev, [ev.id]: e.target.value }))}
                      placeholder="Write private DM / comment reply (never publish fake rates unless confirmed)..."
                      className="flex-1 px-3 py-1.5 rounded-lg bg-[#070b14] border border-slate-700 text-white"
                    />
                    <button
                      onClick={() => handleIgReply(ev)}
                      disabled={replyingEventId === ev.id || !(igReplyDrafts[ev.id] || '').trim()}
                      className="px-3.5 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-500 text-white font-bold flex items-center gap-1 disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{replyingEventId === ev.id ? 'Sending...' : 'Reply via Meta'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
