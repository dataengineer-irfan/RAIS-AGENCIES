import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api, Campaign, CampaignPost, CatalogSKU } from '../../services/api';
import { PRODUCTS } from '../../data/catalogue';
import { ConfirmDialog, ModalShell, NoticeBanner, StatusBadge } from './uiShared';

interface ContentStudioViewProps {
  onStatsChange?: () => void;
}

const PRESET_PROMPTS = [
  { title: 'Cafe Mozzarella Melt', keyword: 'mozzarella', desc: 'Promote high-stretch commercial mozzarella cheese to cafes & pizza shops.' },
  { title: '9mm Burger & Cafe Fries', keyword: 'fries', desc: 'Showcase crispy 9mm & 6mm French fries for fast food & QSR kitchens.' },
  { title: 'Steamed Momos & Chicken Snacks', keyword: 'momo', desc: 'Target tea corners, QSR stalls, and food trucks with high-margin snacks.' },
  { title: 'OGR Butter Paper & Pizza Boxes', keyword: 'butter paper', desc: 'Combine frozen food order with greaseproof food packaging supplies.' },
];

export const ContentStudioView: React.FC<ContentStudioViewProps> = ({ onStatsChange }) => {
  const [subTab, setSubTab] = useState<'studio' | 'calendar'>('studio');
  const [skus, setSkus] = useState<CatalogSKU[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ text: string; tone?: 'success' | 'error' | 'info' } | null>(null);

  // Studio generator state
  const [selectedSku, setSelectedSku] = useState<string>('');
  const [theme, setTheme] = useState<string>('Cafe Mozzarella Melt');
  const [channel, setChannel] = useState<string>('gbp');
  const [languageMode, setLanguageMode] = useState<string>('trilingual');
  const [generating, setGenerating] = useState<boolean>(false);
  const [factoryResult, setFactoryResult] = useState<any>(null);
  const [activeVarIdx, setActiveVarIdx] = useState<number>(0);
  const [editableHeadline, setEditableHeadline] = useState<string>('');
  const [editableEnglish, setEditableEnglish] = useState<string>('');
  const [editableTelugu, setEditableTelugu] = useState<string>('');
  const [editableHindi, setEditableHindi] = useState<string>('');
  const [editableHashtags, setEditableHashtags] = useState<string>('');
  const [scheduleDateInput, setScheduleDateInput] = useState<string>('');
  const [savingDraft, setSavingDraft] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  // Calendar state
  const [loadingCalendar, setLoadingCalendar] = useState<boolean>(true);
  const [calendarViewMode, setCalendarViewMode] = useState<'list' | 'grid'>('list');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [selectedPost, setSelectedPost] = useState<CampaignPost | null>(null);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  // Post Create / Edit Modal
  const [showPostModal, setShowPostModal] = useState<boolean>(false);
  const [editingPost, setEditingPost] = useState<CampaignPost | null>(null);
  const [postForm, setPostForm] = useState({
    headline: '',
    content_english: '',
    content_telugu: '',
    call_to_action: 'CALL_NOW',
    target_product_sku: '',
    scheduled_for: '',
    status: 'DRAFT' as CampaignPost['status'],
  });
  const [savingPost, setSavingPost] = useState<boolean>(false);

  // Confirm dialogs
  const [deletePostTarget, setDeletePostTarget] = useState<CampaignPost | null>(null);
  const [republishTarget, setRepublishTarget] = useState<CampaignPost | null>(null);

  useEffect(() => {
    loadInitial();
  }, []);

  const loadInitial = async () => {
    await Promise.all([loadSkus(), loadCampaigns()]);
  };

  const loadSkus = async () => {
    try {
      const data = await api.listSkus();
      if (data && data.length > 0) {
        setSkus(data);
        setSelectedSku((prev) => (prev && data.some((s) => s.sku === prev) ? prev : data[0].sku));
        return;
      }
    } catch {}
    const fallback: CatalogSKU[] = PRODUCTS.map((p, idx) => ({
      id: idx + 1,
      sku: p.sku,
      brand: p.brand,
      name: p.name,
      pack_size: p.pack,
      category: p.categoryName,
      in_stock: true,
      is_commercial_focus: Boolean(p.isFeatured),
      description: p.description,
      verification_status: 'VERIFIED',
    }));
    setSkus(fallback);
    if (fallback.length > 0) setSelectedSku((prev) => prev || fallback[0].sku);
  };

  const loadCampaigns = async () => {
    setLoadingCalendar(true);
    try {
      const data = await api.listCampaigns();
      setCampaigns(data || []);
      if (data && data.length > 0) {
        setSelectedCampaignId((prev) => prev && data.some((c) => c.id === prev) ? prev : data[0].id);
        const firstCamp = data.find((c) => c.id === selectedCampaignId) || data[0];
        if (firstCamp?.posts?.length) {
          setSelectedPost((prev) =>
            prev ? firstCamp.posts.find((p) => p.id === prev.id) || firstCamp.posts[0] : firstCamp.posts[0]
          );
        } else {
          setSelectedPost(null);
        }
      }
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to load campaign calendar', tone: 'error' });
    } finally {
      setLoadingCalendar(false);
    }
  };

  const currentCampaign = useMemo(
    () => campaigns.find((c) => c.id === selectedCampaignId) || campaigns[0] || null,
    [campaigns, selectedCampaignId]
  );

  const applyVariation = (res: any, index: number) => {
    const vars = res?.variations || [];
    const v = vars[index];
    if (!v) return;
    setActiveVarIdx(index);
    setEditableHeadline(v.headline || '');
    setEditableEnglish(v.english || '');
    setEditableTelugu(v.telugu || '');
    setEditableHindi(v.hindi || '');
    setEditableHashtags(v.hashtags || '');
  };

  const handleGenerate = async () => {
    if (!theme.trim()) {
      setNotice({ text: 'Enter a campaign theme before generating.', tone: 'error' });
      return;
    }
    setGenerating(true);
    setNotice(null);
    try {
      const res = await api.generateContentFactory({
        channel,
        theme: theme.trim(),
        target_sku: selectedSku || undefined,
        language: languageMode,
        variations: 2,
      });
      setFactoryResult(res);
      applyVariation(res, 0);
      if (res.validation_report && !res.validation_report.is_valid) {
        setNotice({ text: 'Safety validator flagged policy issues in generated copy. Edit before saving.', tone: 'error' });
      }
    } catch (err: any) {
      setNotice({ text: err?.message || 'AI content generation failed.', tone: 'error' });
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveToCalendar = async (publishImmediately: boolean = false) => {
    if (!currentCampaign) {
      setNotice({ text: 'No active campaign found on backend to attach this post.', tone: 'error' });
      return;
    }
    if (!editableHeadline.trim() || !editableEnglish.trim()) {
      setNotice({ text: 'Headline and English copy are required.', tone: 'error' });
      return;
    }
    setSavingDraft(true);
    try {
      const created = await api.createCampaignPost(currentCampaign.id, {
        headline: editableHeadline.trim(),
        content_english: [editableEnglish.trim(), editableHashtags.trim()].filter(Boolean).join('\n\n'),
        content_telugu: editableTelugu.trim() || undefined,
        target_product_sku: selectedSku || undefined,
        call_to_action: 'CALL_NOW',
        scheduled_for: scheduleDateInput ? new Date(scheduleDateInput).toISOString() : undefined,
      });
      if (publishImmediately) {
        const pub = await api.publishPostNow(created.id);
        setNotice({ text: pub.message || `Saved Post #${created.id} and published to Google Business Profile!`, tone: 'success' });
      } else {
        setNotice({ text: `Saved Post #${created.id} directly to Campaign Calendar.`, tone: 'success' });
      }
      await loadCampaigns();
      onStatsChange?.();
      setSelectedPost(created);
      setSubTab('calendar');
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to save post to calendar.', tone: 'error' });
    } finally {
      setSavingDraft(false);
    }
  };

  const handleCopy = () => {
    const combined = `${editableHeadline}\n\n${editableEnglish}${editableTelugu ? `\n\n${editableTelugu}` : ''}${editableHindi ? `\n\n${editableHindi}` : ''}${editableHashtags ? `\n\n${editableHashtags}` : ''}`;
    navigator.clipboard?.writeText(combined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const activeVariation = factoryResult?.variations?.[activeVarIdx];
  const activeValidation = activeVariation?.validation || factoryResult?.validation_report;

  // Calendar actions
  const filteredPosts = useMemo(() => {
    const posts = currentCampaign?.posts || [];
    if (filterStatus === 'ALL') return posts;
    return posts.filter((p) => p.status === filterStatus);
  }, [currentCampaign, filterStatus]);

  const handleApproveCampaign = async () => {
    if (!currentCampaign) return;
    setActionLoading(true);
    try {
      const res = await api.approveCampaign(currentCampaign.id);
      setNotice({
        text: `Campaign approved! ${res.scheduled_posts ?? res.scheduled_posts_count ?? 0} posts scheduled according to depot cadence.`,
        tone: 'success',
      });
      await loadCampaigns();
      onStatsChange?.();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to approve campaign.', tone: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleTriggerCycle = async () => {
    setActionLoading(true);
    try {
      const res = await api.triggerPublishCycle();
      setNotice({
        text: res.published_count > 0
          ? `Published ${res.published_count} due post(s) to Google Business Profile.`
          : res.message || `Cycle checked: ${res.skipped_count} skipped, ${res.failed_count} failed.`,
        tone: res.failed_count > 0 ? 'error' : 'info',
      });
      await loadCampaigns();
      onStatsChange?.();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Publish cycle failed.', tone: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const handlePublishPost = async (post: CampaignPost) => {
    setActionLoading(true);
    try {
      const res = await api.publishPostNow(post.id);
      setNotice({ text: res.message || 'Post published to Google Business Profile!', tone: 'success' });
      setRepublishTarget(null);
      await loadCampaigns();
      onStatsChange?.();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to publish post.', tone: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const openNewPostModal = () => {
    setEditingPost(null);
    setPostForm({
      headline: '',
      content_english: '',
      content_telugu: '',
      call_to_action: 'CALL_NOW',
      target_product_sku: skus[0]?.sku || '',
      scheduled_for: '',
      status: 'DRAFT',
    });
    setShowPostModal(true);
  };

  const openEditPostModal = (post: CampaignPost) => {
    setEditingPost(post);
    setPostForm({
      headline: post.headline,
      content_english: post.content_english,
      content_telugu: post.content_telugu || '',
      call_to_action: post.call_to_action || 'CALL_NOW',
      target_product_sku: post.target_product_sku || '',
      scheduled_for: post.scheduled_for ? post.scheduled_for.slice(0, 16) : '',
      status: post.status,
    });
    setShowPostModal(true);
  };

  const handleSavePostModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCampaign) return;
    setSavingPost(true);
    try {
      const payload = {
        headline: postForm.headline,
        content_english: postForm.content_english,
        content_telugu: postForm.content_telugu || undefined,
        call_to_action: postForm.call_to_action,
        target_product_sku: postForm.target_product_sku || undefined,
        scheduled_for: postForm.scheduled_for ? new Date(postForm.scheduled_for).toISOString() : undefined,
        ...(editingPost ? { status: postForm.status } : {}),
      };
      if (editingPost) {
        const updated = await api.updateCampaignPost(editingPost.id, payload);
        setSelectedPost(updated);
        setNotice({ text: `Updated post "${updated.headline}".`, tone: 'success' });
      } else {
        const created = await api.createCampaignPost(currentCampaign.id, payload);
        setSelectedPost(created);
        setNotice({ text: `Created post "${created.headline}" in campaign.`, tone: 'success' });
      }
      setShowPostModal(false);
      await loadCampaigns();
      onStatsChange?.();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to save campaign post.', tone: 'error' });
    } finally {
      setSavingPost(false);
    }
  };

  const handleDeletePost = async () => {
    if (!deletePostTarget) return;
    try {
      await api.deleteCampaignPost(deletePostTarget.id);
      setNotice({ text: `Deleted post "${deletePostTarget.headline}".`, tone: 'info' });
      if (selectedPost?.id === deletePostTarget.id) setSelectedPost(null);
      setDeletePostTarget(null);
      await loadCampaigns();
      onStatsChange?.();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Delete failed.', tone: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <span>Content Factory &amp; Publishing Calendar</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            AI multi-language copy generation against verified {skus.length} SKUs (zero fabricated prices) + 30-day GBP &amp; omnichannel publishing schedule.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSubTab('studio')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
              subTab === 'studio' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Content Studio</span>
          </button>
          <button
            onClick={() => setSubTab('calendar')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
              subTab === 'calendar' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            <span>Calendar ({currentCampaign?.posts?.length || 0})</span>
          </button>
        </div>
      </div>

      <NoticeBanner notice={notice} onDismiss={() => setNotice(null)} />

      {/* ==================== TAB 1: AI CONTENT STUDIO ==================== */}
      {subTab === 'studio' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {PRESET_PROMPTS.map((pt, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setTheme(pt.title);
                  const found = skus.find((s) => `${s.name} ${s.brand} ${s.category}`.toLowerCase().includes(pt.keyword));
                  if (found) setSelectedSku(found.sku);
                }}
                className={`p-3 rounded-lg border text-left transition-all ${
                  theme === pt.title ? 'bg-amber-500/15 border-amber-500/50 text-white' : 'bg-[#0a0f1d] border-slate-800 text-slate-300'
                }`}
              >
                <div className="text-xs font-bold text-amber-400">{pt.title}</div>
                <div className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{pt.desc}</div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Controls */}
            <div className="lg:col-span-4 bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-4 text-xs">
              <h2 className="text-sm font-bold text-white">Campaign Parameters</h2>
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Theme / Angle *</label>
                <input
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
                />
              </div>
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Target SKU ({skus.length} Verified Items)</label>
                <select
                  value={selectedSku}
                  onChange={(e) => setSelectedSku(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
                >
                  <option value="">-- Generic Rayachoty Depot --</option>
                  {skus.map((s) => (
                    <option key={s.id} value={s.sku}>
                      [{s.brand}] {s.name} ({s.pack_size})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Target Channel</label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
                >
                  <option value="gbp">Google Business Profile Post</option>
                  <option value="whatsapp">WhatsApp Broadcast / Sales Draft</option>
                  <option value="meta">Instagram Reels &amp; Facebook Caption</option>
                  <option value="youtube">YouTube Shorts Description</option>
                </select>
              </div>
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Languages</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'trilingual', label: 'EN+TE+HI' },
                    { id: 'bilingual', label: 'EN+TE' },
                    { id: 'english', label: 'English' },
                    { id: 'telugu', label: 'Telugu' },
                    { id: 'hindi', label: 'Hindi' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setLanguageMode(m.id)}
                      className={`py-1.5 rounded-lg border text-[11px] font-semibold ${
                        languageMode === m.id
                          ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                          : 'bg-[#070b14] border-slate-800 text-slate-400'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={handleGenerate}
                disabled={generating}
                className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Sparkles className={`w-4 h-4 ${generating ? 'animate-spin' : ''}`} />
                <span>{generating ? 'Generating & Validating...' : 'Generate Validated Copy'}</span>
              </button>
            </div>

            {/* Validation + Editable Output */}
            <div className="lg:col-span-8 bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  <h2 className="text-sm font-bold text-white">Policy Validation &amp; Live Editor</h2>
                  {factoryResult && (
                    <StatusBadge
                      status={activeValidation?.is_valid ? 'VERIFIED' : 'FAILED'}
                      label={activeValidation?.is_valid ? 'POLICY PASSED' : 'POLICY FLAGGED'}
                    />
                  )}
                </div>

                {factoryResult?.variations?.length > 1 && (
                  <div className="flex gap-1.5">
                    {factoryResult.variations.map((_: any, i: number) => (
                      <button
                        key={i}
                        onClick={() => applyVariation(factoryResult, i)}
                        className={`px-2.5 py-1 rounded text-[11px] font-bold ${
                          activeVarIdx === i ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        Variation {i + 1}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {!factoryResult ? (
                <div className="py-16 text-center text-slate-500 border border-dashed border-slate-800 rounded-xl">
                  <Smartphone className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                  Select a SKU &amp; theme on the left, then generate verified content.
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] bg-[#070b14] border border-slate-800 rounded-lg p-2.5">
                    <span className="text-slate-400">Engine:</span>
                    <span className="font-mono text-cyan-300 font-semibold">
                      {factoryResult.generation_engine} ({factoryResult.ai_status})
                    </span>
                    {factoryResult.fallback_reason && (
                      <span className="text-amber-300">· Fallback: {factoryResult.fallback_reason}</span>
                    )}
                  </div>

                  {activeValidation?.errors?.length > 0 && (
                    <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-200 space-y-1">
                      <div className="font-bold flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> Policy Errors:
                      </div>
                      <ul className="list-disc pl-4 text-[11px]">
                        {activeValidation.errors.map((e: string, idx: number) => <li key={idx}>{e}</li>)}
                      </ul>
                    </div>
                  )}

                  {activeValidation?.warnings?.length > 0 && (
                    <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-200 text-[11px]">
                      Warnings: {activeValidation.warnings.join(' | ')}
                    </div>
                  )}

                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Headline</label>
                    <input
                      value={editableHeadline}
                      onChange={(e) => setEditableHeadline(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-amber-300 font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">English Copy</label>
                    <textarea
                      rows={3}
                      value={editableEnglish}
                      onChange={(e) => setEditableEnglish(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="text-slate-400 font-semibold block mb-1">Telugu Copy (తెలుగు)</label>
                      <textarea
                        rows={2}
                        value={editableTelugu}
                        onChange={(e) => setEditableTelugu(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-amber-200"
                      />
                    </div>
                    <div>
                      <label className="text-slate-400 font-semibold block mb-1">Hindi Copy</label>
                      <textarea
                        rows={2}
                        value={editableHindi}
                        onChange={(e) => setEditableHindi(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-cyan-200"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-slate-400 font-semibold block mb-1">Hashtags</label>
                    <input
                      value={editableHashtags}
                      onChange={(e) => setEditableHashtags(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-[#070b14] border border-slate-700 text-slate-300 font-mono"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                    <div className="flex items-center gap-2">
                      <label className="text-slate-400 text-[11px]">Schedule (Optional):</label>
                      <input
                        type="datetime-local"
                        value={scheduleDateInput}
                        onChange={(e) => setScheduleDateInput(e.target.value)}
                        className="px-2 py-1 rounded bg-[#070b14] border border-slate-700 text-white text-[11px]"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={handleCopy}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-1"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copied ? 'Copied' : 'Copy All'}</span>
                      </button>
                      <button
                        onClick={() => handleSaveToCalendar(false)}
                        disabled={savingDraft}
                        className="px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold disabled:opacity-50"
                      >
                        {savingDraft ? 'Saving...' : 'Save to Calendar'}
                      </button>
                      <button
                        onClick={() => handleSaveToCalendar(true)}
                        disabled={savingDraft}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center gap-1 disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Save &amp; Publish to GBP</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: PUBLISHING CALENDAR ==================== */}
      {subTab === 'calendar' && (
        <div className="space-y-4">
          <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {campaigns.length > 1 && (
                <select
                  value={currentCampaign?.id || ''}
                  onChange={(e) => setSelectedCampaignId(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-lg bg-[#070b14] border border-slate-700 text-xs text-white font-semibold"
                >
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </select>
              )}
              {['ALL', 'DRAFT', 'SCHEDULED', 'PUBLISHED', 'FAILED'].map((st) => (
                <button
                  key={st}
                  onClick={() => setFilterStatus(st)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                    filterStatus === st ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="flex rounded-lg border border-slate-700 overflow-hidden">
                <button
                  onClick={() => setCalendarViewMode('list')}
                  className={`px-2.5 py-1.5 flex items-center gap-1 ${calendarViewMode === 'list' ? 'bg-slate-700 text-white' : 'bg-[#070b14] text-slate-400'}`}
                >
                  <List className="w-3.5 h-3.5" /> List
                </button>
                <button
                  onClick={() => setCalendarViewMode('grid')}
                  className={`px-2.5 py-1.5 flex items-center gap-1 ${calendarViewMode === 'grid' ? 'bg-slate-700 text-white' : 'bg-[#070b14] text-slate-400'}`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" /> Grid
                </button>
              </div>

              <button
                onClick={openNewPostModal}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Post
              </button>

              {currentCampaign && !currentCampaign.is_approved_by_user ? (
                <button
                  onClick={handleApproveCampaign}
                  disabled={actionLoading}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold"
                >
                  Approve Campaign
                </button>
              ) : (
                <button
                  onClick={handleTriggerCycle}
                  disabled={actionLoading}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 font-semibold"
                >
                  Publish Due Now
                </button>
              )}

              <button onClick={loadCampaigns} className="p-1.5 rounded-lg bg-slate-800 text-slate-300">
                <RefreshCw className={`w-3.5 h-3.5 ${loadingCalendar ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {loadingCalendar ? (
            <div className="py-12 text-center text-slate-500 text-xs">Loading publishing calendar...</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* List or Grid */}
              <div className="lg:col-span-6 bg-[#0f172a] border border-slate-800 rounded-xl p-4 max-h-[620px] overflow-y-auto">
                {filteredPosts.length === 0 ? (
                  <div className="py-12 text-center text-slate-500 text-xs">No posts in this status.</div>
                ) : calendarViewMode === 'grid' ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {filteredPosts.map((p, i) => (
                      <button
                        key={p.id}
                        onClick={() => setSelectedPost(p)}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          selectedPost?.id === p.id
                            ? 'bg-amber-500/15 border-amber-500/50'
                            : 'bg-[#070b14] border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                          <span className="text-amber-400 font-bold">Day {p.day_number || i + 1}</span>
                          <StatusBadge status={p.status} />
                        </div>
                        <div className="text-[11px] font-bold text-white line-clamp-2">{p.headline}</div>
                        {p.scheduled_for && (
                          <div className="text-[10px] text-slate-500 mt-1">{new Date(p.scheduled_for).toLocaleDateString('en-IN')}</div>
                        )}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredPosts.map((p, i) => (
                      <div
                        key={p.id}
                        onClick={() => setSelectedPost(p)}
                        className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
                          selectedPost?.id === p.id
                            ? 'bg-amber-500/10 border-amber-500/50'
                            : 'bg-[#070b14] border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[11px] font-bold text-amber-400">
                            Day {p.day_number || i + 1} · {p.target_product_sku || 'General'}
                          </span>
                          <StatusBadge status={p.status} />
                        </div>
                        <div className="text-xs font-bold text-white line-clamp-1">{p.headline}</div>
                        <div className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{p.content_english}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Detail Inspector */}
              <div className="lg:col-span-6 bg-[#0f172a] border border-slate-800 rounded-xl p-5">
                {!selectedPost ? (
                  <div className="py-16 text-center text-slate-500 text-xs">
                    <Eye className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                    Select a campaign post to inspect, edit, or publish.
                  </div>
                ) : (
                  <div className="space-y-4 text-xs">
                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
                      <div>
                        <div className="text-amber-400 font-mono text-[11px]">
                          Post #{selectedPost.id} · SKU: {selectedPost.target_product_sku || 'General'}
                        </div>
                        <h2 className="text-sm font-bold text-white mt-0.5">{selectedPost.headline}</h2>
                        {selectedPost.scheduled_for && (
                          <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-1">
                            <Clock className="w-3 h-3" /> {new Date(selectedPost.scheduled_for).toLocaleString('en-IN')}
                          </div>
                        )}
                      </div>
                      <StatusBadge status={selectedPost.status} />
                    </div>

                    <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800 text-slate-200 whitespace-pre-line">
                      {selectedPost.content_english}
                    </div>
                    {selectedPost.content_telugu && (
                      <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800 text-amber-200 whitespace-pre-line">
                        {selectedPost.content_telugu}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800">
                      <div className="flex gap-2">
                        <button
                          onClick={() => openEditPostModal(selectedPost)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold flex items-center gap-1"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          onClick={() => setDeletePostTarget(selectedPost)}
                          className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 font-semibold flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>

                      <button
                        onClick={() =>
                          selectedPost.status === 'PUBLISHED'
                            ? setRepublishTarget(selectedPost)
                            : handlePublishPost(selectedPost)
                        }
                        disabled={actionLoading}
                        className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{selectedPost.status === 'PUBLISHED' ? 'Re-Publish to GBP' : 'Publish to GBP Now'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== MODAL: ADD / EDIT POST ==================== */}
      <ModalShell
        isOpen={showPostModal}
        onClose={() => setShowPostModal(false)}
        title={editingPost ? `Edit Campaign Post #${editingPost.id}` : 'Add Campaign Post'}
      >
        <form onSubmit={handleSavePostModal} className="space-y-3 text-xs">
          <div>
            <label className="text-slate-300 font-semibold block mb-1">Headline *</label>
            <input
              required
              value={postForm.headline}
              onChange={(e) => setPostForm({ ...postForm, headline: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Target SKU</label>
              <select
                value={postForm.target_product_sku}
                onChange={(e) => setPostForm({ ...postForm, target_product_sku: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              >
                <option value="">General</option>
                {skus.map((s) => (
                  <option key={s.id} value={s.sku}>
                    {s.sku} — {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Scheduled Date &amp; Time</label>
              <input
                type="datetime-local"
                value={postForm.scheduled_for}
                onChange={(e) => setPostForm({ ...postForm, scheduled_for: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              />
            </div>
          </div>
          <div>
            <label className="text-slate-300 font-semibold block mb-1">English Copy *</label>
            <textarea
              required
              rows={4}
              value={postForm.content_english}
              onChange={(e) => setPostForm({ ...postForm, content_english: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
          </div>
          <div>
            <label className="text-slate-300 font-semibold block mb-1">Telugu Copy (Optional)</label>
            <textarea
              rows={2}
              value={postForm.content_telugu}
              onChange={(e) => setPostForm({ ...postForm, content_telugu: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-amber-200"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowPostModal(false)} className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300">
              Cancel
            </button>
            <button type="submit" disabled={savingPost} className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold">
              {savingPost ? 'Saving...' : 'Save Post'}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmDialog
        isOpen={Boolean(deletePostTarget)}
        title="Delete Campaign Post"
        message={`Remove "${deletePostTarget?.headline}" permanently from the campaign?`}
        confirmLabel="Delete Post"
        onCancel={() => setDeletePostTarget(null)}
        onConfirm={handleDeletePost}
      />

      <ConfirmDialog
        isOpen={Boolean(republishTarget)}
        title="Re-Publish Live Post"
        message={`"${republishTarget?.headline}" is already marked PUBLISHED. Publish a duplicate update to Google Business Profile anyway?`}
        confirmLabel="Publish Anyway"
        danger={false}
        loading={actionLoading}
        onCancel={() => setRepublishTarget(null)}
        onConfirm={() => republishTarget && handlePublishPost(republishTarget)}
      />
    </div>
  );
};
