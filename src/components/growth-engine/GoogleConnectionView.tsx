import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  HelpCircle,
  Key,
  LogIn,
  MapPin,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Unplug,
  User,
} from 'lucide-react';
import { api, BusinessProfile, Review } from '../../services/api';
import { ConfirmDialog, ModalShell, NoticeBanner, StatusBadge } from './uiShared';

interface GoogleConnectionViewProps {
  onStatsChange?: () => void;
}

export const GoogleConnectionView: React.FC<GoogleConnectionViewProps> = ({ onStatsChange }) => {
  const [subTab, setSubTab] = useState<'connection' | 'reviews'>('connection');
  const [status, setStatus] = useState<any>(null);
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [locations, setLocations] = useState<any[] | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [connecting, setConnecting] = useState<boolean>(false);
  const [includeYoutube, setIncludeYoutube] = useState<boolean>(true);
  const [includeAnalytics, setIncludeAnalytics] = useState<boolean>(true);
  const [showSetupModal, setShowSetupModal] = useState<boolean>(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState<boolean>(false);
  const [copiedEnv, setCopiedEnv] = useState<boolean>(false);
  const [notice, setNotice] = useState<{ text: string; tone?: 'success' | 'error' | 'info' } | null>(null);

  // Reviews Inbox state
  const [reviews, setReviews] = useState<Review[]>([]);
  const [trends, setTrends] = useState<any>(null);
  const [loadingReviews, setLoadingReviews] = useState<boolean>(false);
  const [syncingReviews, setSyncingReviews] = useState<boolean>(false);
  const [approverName, setApproverName] = useState<string>('RAIS Admin');
  const [draftLang, setDraftLang] = useState<Record<number, 'en' | 'te'>>({});
  const [draftEdits, setDraftEdits] = useState<Record<string, string>>({});
  const [savingDraftId, setSavingDraftId] = useState<number | null>(null);
  const [regeneratingId, setRegeneratingId] = useState<number | null>(null);

  // Review request modal
  const [showRequestModal, setShowRequestModal] = useState<boolean>(false);
  const [reqCustomerName, setReqCustomerName] = useState<string>('');
  const [reqCafeName, setReqCafeName] = useState<string>('');
  const [reqMandal, setReqMandal] = useState<string>('Rayachoty');
  const [reqPhone, setReqPhone] = useState<string>('');
  const [reqProducts, setReqProducts] = useState<string>('Mozzarella Cheese, French Fries, Frozen Snacks');
  const [generatedReq, setGeneratedReq] = useState<any>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const authResult = params.get('google_auth');
    if (authResult === 'success') {
      setNotice({ text: 'Google Account authorized via OAuth 2.0!', tone: 'success' });
      window.history.replaceState({}, document.title, `${window.location.pathname}#/automation`);
    } else if (authResult === 'error') {
      const errDesc = params.get('error_description') || 'Google authorization cancelled or denied.';
      setNotice({ text: `Google authorization failed: ${errDesc}`, tone: 'error' });
      window.history.replaceState({}, document.title, `${window.location.pathname}#/automation`);
    }
    loadConnectionData();
  }, []);

  useEffect(() => {
    if (subTab === 'reviews' && reviews.length === 0) {
      loadReviews();
    }
  }, [subTab]);

  const loadConnectionData = async () => {
    setLoading(true);
    try {
      const [st, prof] = await Promise.all([
        api.getGoogleStatus(),
        api.getProfile().catch(() => null),
      ]);
      setStatus(st);
      setProfile(prof);
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to check Google connection status', tone: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const loadReviews = async () => {
    setLoadingReviews(true);
    try {
      const [revRows, tr] = await Promise.all([
        api.listReviews(),
        api.getReviewTrends().catch(() => null),
      ]);
      setReviews(revRows || []);
      setTrends(tr);
      const nextEdits: Record<string, string> = {};
      (revRows || []).forEach((r) => {
        const d = r.reply_drafts?.[0];
        if (d) {
          nextEdits[`${d.id}:en`] = d.reply_english || '';
          nextEdits[`${d.id}:te`] = d.reply_telugu || d.reply_english || '';
        }
      });
      setDraftEdits(nextEdits);
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to load reviews inbox', tone: 'error' });
    } finally {
      setLoadingReviews(false);
    }
  };

  const handleConnect = async () => {
    setConnecting(true);
    try {
      const res = await api.getGoogleAuthorizeUrl(includeYoutube, includeAnalytics);
      if (res.authorization_url) {
        window.location.href = res.authorization_url;
      }
    } catch (err: any) {
      setNotice({ text: err?.message || 'Google OAuth initialization failed', tone: 'error' });
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      await api.disconnectGoogle();
      setConfirmDisconnect(false);
      setLocations(null);
      setNotice({ text: 'Disconnected Google OAuth tokens cleanly.', tone: 'info' });
      await loadConnectionData();
      onStatsChange?.();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Disconnect failed', tone: 'error' });
    }
  };

  const handleDiscoverLocations = async () => {
    try {
      const res = await api.listGoogleLocations();
      const locs = Array.isArray(res) ? res : res.locations || [];
      setLocations(locs);
      setNotice({ text: `Discovered ${locs.length} Google Business location(s).`, tone: 'info' });
    } catch (err: any) {
      setNotice({ text: err?.message || 'Location discovery unavailable', tone: 'error' });
    }
  };

  const handleSyncReviews = async () => {
    if (!status?.connected) {
      setNotice({ text: 'Connect Google Business Profile OAuth before syncing live Maps reviews.', tone: 'error' });
      return;
    }
    setSyncingReviews(true);
    try {
      const res = await api.syncReviews();
      if (res?.status && res.status !== 'SUCCESS') {
        setNotice({
          text: res.message || res.detail || `Google review sync failed (${res.status}).`,
          tone: 'error',
        });
        return;
      }
      setNotice({
        text: res?.message || `Synced reviews (${res?.new_reviews_synced ?? 0} new imported).`,
        tone: 'success',
      });
      await loadReviews();
      onStatsChange?.();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to sync reviews', tone: 'error' });
    } finally {
      setSyncingReviews(false);
    }
  };

  const handleRegenerateReply = async (draftId: number) => {
    setRegeneratingId(draftId);
    try {
      const res = await api.regenerateReviewReply(draftId);
      setDraftEdits((prev) => ({
        ...prev,
        [`${draftId}:en`]: res.reply_english || prev[`${draftId}:en`] || '',
        [`${draftId}:te`]: res.reply_telugu || prev[`${draftId}:te`] || '',
      }));
      setNotice({ text: 'Regenerated compliant bilingual reply draft.', tone: 'success' });
      await loadReviews();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Reply regeneration failed', tone: 'error' });
    } finally {
      setRegeneratingId(null);
    }
  };

  const handleApproveReply = async (draftId: number) => {
    const lang = draftLang[draftId] || 'en';
    const text = (draftEdits[`${draftId}:${lang}`] || draftEdits[`${draftId}:en`] || '').trim();
    if (!text) return;
    setSavingDraftId(draftId);
    try {
      const res = await api.approveReviewReply(draftId, text, approverName);
      setNotice({
        text: res.status === 'PUBLISHED_TO_GOOGLE'
          ? 'Approved and published live to Google Maps!'
          : res.message || 'Reply approved and saved.',
        tone: res.status === 'PUBLISHED_TO_GOOGLE' ? 'success' : 'info',
      });
      await loadReviews();
      onStatsChange?.();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to dispatch reply', tone: 'error' });
    } finally {
      setSavingDraftId(null);
    }
  };

  const handleGenerateReviewRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.generateReviewRequest({
        customer_name: reqCustomerName.trim() || 'Partner',
        cafe_name: reqCafeName.trim() || 'Hospitality Partner',
        mandal_town: reqMandal,
        phone_number: reqPhone,
        products: reqProducts.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setGeneratedReq(res);
    } catch (err: any) {
      setNotice({ text: err?.message || 'Could not generate review invitation', tone: 'error' });
    }
  };

  const isConnected = Boolean(status?.connected);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-amber-400" />
            <span>Google Business Profile &amp; Reviews Inbox</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Official Google OAuth 2.0 connection (GBP + Drive + YouTube + GA4 + Search Console) and human-approved bilingual Maps review replies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSubTab('connection')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold ${
              subTab === 'connection' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            OAuth &amp; Profile
          </button>
          <button
            onClick={() => setSubTab('reviews')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold ${
              subTab === 'reviews' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Reviews Inbox ({trends?.unanswered_count ?? reviews.filter((r) => !r.has_replied).length})
          </button>
          <button
            onClick={() => setShowSetupModal(true)}
            className="px-3 py-2 rounded-lg bg-slate-800 text-cyan-300 border border-slate-700 text-xs font-semibold flex items-center gap-1"
          >
            <HelpCircle className="w-3.5 h-3.5" /> Setup Help
          </button>
        </div>
      </div>

      <NoticeBanner notice={notice} onDismiss={() => setNotice(null)} />

      {/* ==================== TAB 1: GOOGLE OAUTH & PROFILE ==================== */}
      {subTab === 'connection' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-2">
              <div className="text-xs text-slate-400">OAuth Connection State</div>
              <StatusBadge status={status?.status || status?.mode || 'NOT_CONNECTED'} />
              <div className="text-[11px] text-slate-400">{status?.message || 'Check backend status'}</div>
            </div>
            <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-1">
              <div className="text-xs text-slate-400">Authorized Google Location</div>
              <div className="text-sm font-bold text-white truncate">
                {isConnected ? status?.location_name || profile?.business_name || 'Connected' : 'Not Connected'}
              </div>
              <div className="text-[11px] font-mono text-slate-500 truncate">
                {status?.location_id || status?.account_email || 'No active Google session'}
              </div>
            </div>
            <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-1">
              <div className="text-xs text-slate-400">Token Vault</div>
              <div className="text-sm font-bold text-emerald-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> AES-256 Encrypted Storage
              </div>
              <div className="text-[11px] text-slate-400">Supports selective OAuth scopes below</div>
            </div>
          </div>

          {/* Scope Selection + Action Bar */}
          <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
            <div className="space-y-2">
              <div className="font-bold text-white">Authorize Scopes</div>
              <div className="flex flex-wrap gap-4 text-slate-300">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked disabled />
                  <span>Google Business Profile (<code>business.manage</code>)</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={includeYoutube} onChange={(e) => setIncludeYoutube(e.target.checked)} />
                  <span>Google Drive &amp; YouTube Shorts</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={includeAnalytics} onChange={(e) => setIncludeAnalytics(e.target.checked)} />
                  <span>GA4 &amp; Search Console Read-Only</span>
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={loadConnectionData}
                disabled={loading}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
              </button>
              {isConnected && (
                <>
                  <button
                    onClick={handleDiscoverLocations}
                    className="px-3 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border border-cyan-500/30 font-semibold flex items-center gap-1"
                  >
                    <MapPin className="w-3.5 h-3.5" /> Discover Locations
                  </button>
                  <button
                    onClick={() => setConfirmDisconnect(true)}
                    className="px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-semibold flex items-center gap-1"
                  >
                    <Unplug className="w-3.5 h-3.5" /> Disconnect
                  </button>
                </>
              )}
              <button
                onClick={handleConnect}
                disabled={connecting}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{connecting ? 'Redirecting...' : isConnected ? 'Re-Authorize Scopes' : 'Connect Google Account'}</span>
              </button>
            </div>
          </div>

          {locations && (
            <div className="bg-[#0f172a] border border-cyan-500/30 rounded-xl p-4 text-xs space-y-2">
              <div className="font-bold text-cyan-300">Google Account Locations ({locations.length})</div>
              {locations.length === 0 ? (
                <div className="text-slate-400">No GBP locations returned for this Google account yet.</div>
              ) : (
                <pre className="bg-[#070b14] p-3 rounded-lg border border-slate-800 overflow-x-auto text-[11px] font-mono text-slate-300">
                  {JSON.stringify(locations, null, 2)}
                </pre>
              )}
            </div>
          )}

          {/* Live Canonical Depot Identity from Postgres */}
          <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-3 text-xs">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400" />
              <span>Verified Depot Profile Identity (From Neon Database)</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800 flex justify-between">
                <span className="text-slate-400">Business Name</span>
                <span className="font-bold text-white">{profile?.business_name || 'Loading...'}</span>
              </div>
              <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800 flex justify-between">
                <span className="text-slate-400">Primary Category</span>
                <span className="font-semibold text-amber-400">{profile?.primary_category || 'Wholesale food store'}</span>
              </div>
              <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800 flex justify-between gap-4">
                <span className="text-slate-400">Address</span>
                <span className="text-slate-200 text-right">{profile?.address || '-'}, {profile?.city || ''} {profile?.pin_code || ''}</span>
              </div>
              <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800 flex justify-between">
                <span className="text-slate-400">Verified WhatsApp / Phone</span>
                <span className="font-mono font-bold text-amber-300">{profile?.whatsapp_number || profile?.primary_phone || '9347453135'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: REVIEWS INBOX ==================== */}
      {subTab === 'reviews' && (
        <div className="space-y-4">
          <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              {trends && (
                <>
                  <span className="px-2.5 py-1 rounded bg-[#070b14] border border-slate-800 font-mono text-white">
                    Total: <strong>{trends.total_reviews}</strong>
                  </span>
                  <span className="px-2.5 py-1 rounded bg-[#070b14] border border-slate-800 font-mono text-amber-300">
                    Avg Rating: <strong>{trends.average_rating ?? '—'}</strong>
                  </span>
                  <span className="px-2.5 py-1 rounded bg-[#070b14] border border-slate-800 font-mono text-emerald-300">
                    POS {trends.by_sentiment?.POSITIVE ?? 0} / NEU {trends.by_sentiment?.NEUTRAL ?? 0} / NEG {trends.by_sentiment?.NEGATIVE ?? 0}
                  </span>
                </>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#070b14] border border-slate-700">
                <User className="w-3.5 h-3.5 text-slate-400" />
                <input
                  value={approverName}
                  onChange={(e) => setApproverName(e.target.value)}
                  className="bg-transparent text-white w-24 focus:outline-none"
                  placeholder="Approver"
                />
              </div>
              <button
                onClick={() => setShowRequestModal(true)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1"
              >
                <MessageSquare className="w-3.5 h-3.5" /> Request Honest Review
              </button>
              <button
                onClick={handleSyncReviews}
                disabled={syncingReviews}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncingReviews ? 'animate-spin' : ''}`} />
                <span>{syncingReviews ? 'Syncing...' : 'Sync from Google'}</span>
              </button>
            </div>
          </div>

          {loadingReviews ? (
            <div className="py-12 text-center text-slate-500 text-xs">Loading Google Maps reviews...</div>
          ) : reviews.length === 0 ? (
            <div className="py-12 text-center bg-[#0f172a] border border-slate-800 rounded-xl text-xs text-slate-400 space-y-2">
              <p className="text-white font-bold">No Customer Reviews Recorded Yet</p>
              <p>Click Sync from Google once OAuth is authorized, or invite real buyers using the honest review request builder.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => {
                const draft = rev.reply_drafts?.[0];
                const lang = draft ? draftLang[draft.id] || 'en' : 'en';
                const isApproved = Boolean(draft?.is_approved);
                return (
                  <div key={rev.id} className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center font-bold text-white">
                          {rev.author_name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-white flex flex-wrap items-center gap-2">
                            <span>{rev.author_name}</span>
                            <StatusBadge status={rev.sentiment} />
                            {rev.origin && (
                              <span className="px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 text-[10px] border border-blue-500/30">
                                {rev.origin === 'GOOGLE_AUTHENTIC' ? 'Official Google Review' : 'Direct Submission'}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 mt-0.5 text-amber-400">
                            {Array.from({ length: 5 }).map((_, sIdx) => (
                              <Star key={sIdx} className={`w-3 h-3 ${sIdx < rev.rating ? 'fill-amber-400' : 'text-slate-700'}`} />
                            ))}
                            <span className="text-slate-500 ml-2">
                              {rev.create_time ? new Date(rev.create_time).toLocaleDateString('en-IN') : ''}
                            </span>
                          </div>
                        </div>
                      </div>
                      <StatusBadge status={draft?.status || 'PENDING_APPROVAL'} />
                    </div>

                    <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800 text-slate-200">
                      &ldquo;{rev.comment || 'Rating only'}&rdquo;
                    </div>

                    {draft && (
                      <div className="space-y-2 pt-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-400">Reply Draft (Both English &amp; Telugu Preserved):</span>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDraftLang((prev) => ({ ...prev, [draft.id]: 'en' }))}
                              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                lang === 'en' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              English
                            </button>
                            <button
                              type="button"
                              onClick={() => setDraftLang((prev) => ({ ...prev, [draft.id]: 'te' }))}
                              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                lang === 'te' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              Telugu (తెలుగు)
                            </button>
                          </div>
                        </div>

                        <textarea
                          rows={3}
                          disabled={isApproved}
                          value={draftEdits[`${draft.id}:${lang}`] ?? ''}
                          onChange={(e) =>
                            setDraftEdits((prev) => ({ ...prev, [`${draft.id}:${lang}`]: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white disabled:opacity-60"
                        />

                        {!isApproved && (
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleRegenerateReply(draft.id)}
                              disabled={regeneratingId === draft.id}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold flex items-center gap-1"
                            >
                              <Sparkles className={`w-3.5 h-3.5 ${regeneratingId === draft.id ? 'animate-spin' : ''}`} />
                              <span>{regeneratingId === draft.id ? 'Regenerating...' : 'AI Regenerate'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApproveReply(draft.id)}
                              disabled={savingDraftId === draft.id}
                              className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
                            >
                              {savingDraftId === draft.id ? 'Publishing...' : `Approve & Publish (${lang.toUpperCase()})`}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== MODAL: SETUP HELP ==================== */}
      <ModalShell
        isOpen={showSetupModal}
        onClose={() => setShowSetupModal(false)}
        title="Google Cloud OAuth Setup Guide"
      >
        <div className="space-y-3 text-xs text-slate-300">
          <div className="flex justify-between items-center">
            <span className="font-bold text-white">Required Render Backend Variables</span>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(
                  'USE_MOCK_GBP=False\nGOOGLE_CLIENT_ID=\nGOOGLE_CLIENT_SECRET=\nGOOGLE_REDIRECT_URI=https://rais-growth-backend-us.onrender.com/api/v1/google/callback\nFRONTEND_URL=https://dataengineer-irfan.github.io/RAIS-AGENCIES'
                );
                setCopiedEnv(true);
                setTimeout(() => setCopiedEnv(false), 2000);
              }}
              className="px-2.5 py-1 rounded bg-slate-800 text-slate-200 flex items-center gap-1"
            >
              {copiedEnv ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copiedEnv ? 'Copied' : 'Copy Env Template'}</span>
            </button>
          </div>
          <ol className="list-decimal pl-5 space-y-1.5 text-slate-400">
            <li>Open <a href="https://console.cloud.google.com" target="_blank" rel="noreferrer" className="text-amber-400 underline">Google Cloud Console</a> &gt; APIs &amp; Services &gt; Credentials.</li>
            <li>Authorized Origin: <code>https://rais-growth-backend-us.onrender.com</code></li>
            <li>Authorized Redirect URI: <code>https://rais-growth-backend-us.onrender.com/api/v1/google/callback</code></li>
            <li>Enable Google Business Profile API, Google Drive API, YouTube Data API v3, GA4 Data API, and Search Console API.</li>
          </ol>
        </div>
      </ModalShell>

      {/* ==================== MODAL: POLICY-COMPLIANT REVIEW REQUEST ==================== */}
      <ModalShell
        isOpen={showRequestModal}
        onClose={() => setShowRequestModal(false)}
        title="Send Honest Google Maps Review Invitation (WhatsApp)"
      >
        <form onSubmit={handleGenerateReviewRequest} className="space-y-3 text-xs">
          <p className="text-slate-400">
            Creates a direct WhatsApp message inviting verified buyers to share an authentic review (zero paid incentives or pre-written star bias).
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              value={reqCustomerName}
              onChange={(e) => setReqCustomerName(e.target.value)}
              placeholder="Buyer / Owner Name"
              className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
            <input
              value={reqCafeName}
              onChange={(e) => setReqCafeName(e.target.value)}
              placeholder="Hotel / Cafe Name"
              className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
            <input
              value={reqMandal}
              onChange={(e) => setReqMandal(e.target.value)}
              placeholder="Town / Mandal"
              className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
            <input
              value={reqPhone}
              onChange={(e) => setReqPhone(e.target.value)}
              placeholder="WhatsApp 10-digit number"
              className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white font-mono"
            />
          </div>
          <input
            value={reqProducts}
            onChange={(e) => setReqProducts(e.target.value)}
            placeholder="Supplied categories (e.g., Mozzarella, Fries, Snacks)"
            className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
          />
          <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-bold">
            Generate WhatsApp Invitation Link
          </button>

          {generatedReq && (
            <div className="p-3 rounded-lg bg-[#070b14] border border-emerald-500/30 space-y-2">
              <pre className="whitespace-pre-wrap text-[11px] font-mono text-slate-200">{generatedReq.whatsapp_message}</pre>
              {generatedReq.whatsapp_url && (
                <a
                  href={generatedReq.whatsapp_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#25D366] text-white font-bold"
                >
                  <span>Open &amp; Send in WhatsApp</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </form>
      </ModalShell>

      <ConfirmDialog
        isOpen={confirmDisconnect}
        title="Disconnect Google OAuth"
        message="Revoke stored Google Business Profile, Drive & YouTube tokens from RAIS Growth Engine?"
        confirmLabel="Disconnect Google"
        onCancel={() => setConfirmDisconnect(false)}
        onConfirm={handleDisconnect}
      />
    </div>
  );
};
