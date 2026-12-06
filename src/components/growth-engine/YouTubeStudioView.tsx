import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  ExternalLink,
  Facebook,
  Film,
  FolderSync,
  HelpCircle,
  Instagram,
  Key,
  Pencil,
  Play,
  RefreshCw,
  Save,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Video,
} from 'lucide-react';
import { growthEngineApi as api, MetaStatus, YouTubeDriveSetting, YouTubeQueueItem } from '../../services/api';
import { shareOrDownloadForWhatsAppStatus } from '../../utils/whatsappShare';
import { MetaConnectCard } from './MetaConnectCard';
import { ConfirmDialog, ModalShell, NoticeBanner, StatusBadge } from './uiShared';

interface YouTubeStudioViewProps {
  onStatsChange?: () => void;
}

const REEL_STATUS_FILTERS = ['ALL', 'DRAFT', 'AWAITING_APPROVAL', 'SCHEDULED', 'PUBLISHING', 'PUBLISHED', 'FAILED'];

export const YouTubeStudioView: React.FC<YouTubeStudioViewProps> = ({ onStatsChange }) => {
  const [subTab, setSubTab] = useState<'pipeline' | 'reels'>('pipeline');
  const [settings, setSettings] = useState<YouTubeDriveSetting>({
    folder_id: '1Bm_WjSGQb_KQSRz6i08DSsp2mtzOborn',
    folder_name: 'RAIS_Daily_Promotion_Videos',
    auto_publish_daily: false,
    auto_publish_instagram: true,
    auto_publish_facebook: true,
    auto_post_immediately: true,
    auto_first_comment: true,
    gemini_connected: false,
    daily_publish_hour: 10,
    is_connected: false,
    oauth_connected: false,
  });
  const [geminiKeyInput, setGeminiKeyInput] = useState<string>('');
  const [folderInput, setFolderInput] = useState<string>('https://drive.google.com/drive/folders/1Bm_WjSGQb_KQSRz6i08DSsp2mtzOborn');
  const [metaStatus, setMetaStatus] = useState<MetaStatus | null>(null);
  const [queue, setQueue] = useState<YouTubeQueueItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [publishing, setPublishing] = useState<boolean>(false);
  const [autoRunning, setAutoRunning] = useState<boolean>(false);
  const [analyzingId, setAnalyzingId] = useState<number | null>(null);
  const [publishingId, setPublishingId] = useState<number | null>(null);
  const [sharingId, setSharingId] = useState<number | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  const [notice, setNotice] = useState<{ text: string; tone?: 'success' | 'error' | 'info' } | null>(null);
  const [expandedDescId, setExpandedDescId] = useState<number | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Edit Modal state
  const [editingItem, setEditingItem] = useState<YouTubeQueueItem | null>(null);
  const [editDraft, setEditDraft] = useState({
    video_title: '',
    product_name: '',
    product_sku: '',
    description: '',
    first_comment: '',
    tags: '',
  });
  const [savingEdit, setSavingEdit] = useState<boolean>(false);

  // Video Preview Modal state (Blob URL cleanup safe)
  const [previewItem, setPreviewItem] = useState<YouTubeQueueItem | null>(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState<boolean>(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const activeBlobRef = useRef<string | null>(null);

  // Collapsible Meta / Setup Help Modals
  const [showMetaModal, setShowMetaModal] = useState<boolean>(false);
  const [showSetupHelpModal, setShowSetupHelpModal] = useState<boolean>(false);
  const [ytGuide, setYtGuide] = useState<any>(null);
  const [metaGuide, setMetaGuide] = useState<any>(null);

  // Confirm dialogs
  const [confirmClearQueue, setConfirmClearQueue] = useState<boolean>(false);
  const [clearingQueue, setClearingQueue] = useState<boolean>(false);
  const [deleteQueueTarget, setDeleteQueueTarget] = useState<YouTubeQueueItem | null>(null);
  const [deletingQueueItem, setDeletingQueueItem] = useState<boolean>(false);

  // Persistent Reels Studio subtab state
  const [reels, setReels] = useState<any[]>([]);
  const [reelFilter, setReelFilter] = useState<string>('ALL');
  const [loadingReels, setLoadingReels] = useState<boolean>(false);
  const [syncingReels, setSyncingReels] = useState<boolean>(false);
  const [deleteReelTarget, setDeleteReelTarget] = useState<any | null>(null);

  const showNotice = (text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setNotice({ text, tone: type });
  };

  useEffect(() => {
    loadData();
    return () => {
      if (activeBlobRef.current) {
        URL.revokeObjectURL(activeBlobRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (subTab === 'reels') {
      loadReels(reelFilter);
    }
  }, [subTab, reelFilter]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [stg, q, meta] = await Promise.all([
        api.getYouTubeSettings(),
        api.listYouTubeQueue(),
        api.getMetaStatus(),
      ]);
      setSettings(stg);
      setMetaStatus(meta);
      const activeFolder = stg.folder_id || '1Bm_WjSGQb_KQSRz6i08DSsp2mtzOborn';
      setFolderInput(`https://drive.google.com/drive/folders/${activeFolder}`);
      setQueue(q || []);
    } catch (err: any) {
      showNotice(err?.message || 'Failed to load Video Auto-Pilot queue', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadReels = async (status: string = reelFilter) => {
    setLoadingReels(true);
    try {
      const rows = await api.listReels(status);
      setReels(rows || []);
    } catch (err: any) {
      showNotice(err?.message || 'Failed to load persistent Reels assets', 'error');
    } finally {
      setLoadingReels(false);
    }
  };

  const closePreviewModal = () => {
    if (activeBlobRef.current) {
      URL.revokeObjectURL(activeBlobRef.current);
      activeBlobRef.current = null;
    }
    setPreviewBlobUrl(null);
    setPreviewError(null);
    setPreviewItem(null);
  };

  const openPreviewModal = async (item: YouTubeQueueItem) => {
    if (!item.drive_file_id) {
      showNotice('This queue item has no Drive file ID to stream.', 'error');
      return;
    }
    closePreviewModal();
    setPreviewItem(item);
    setLoadingPreview(true);
    try {
      const url = await api.fetchDriveVideoBlobUrl(item.drive_file_id);
      activeBlobRef.current = url;
      setPreviewBlobUrl(url);
    } catch (err: any) {
      setPreviewError(err?.message || 'Failed to stream MP4 video from backend.');
    } finally {
      setLoadingPreview(false);
    }
  };

  const openSetupHelp = async () => {
    setShowSetupHelpModal(true);
    if (!ytGuide || !metaGuide) {
      try {
        const [yg, mg] = await Promise.all([
          api.getYouTubeSetupGuide().catch(() => null),
          api.getMetaSetupGuide().catch(() => null),
        ]);
        setYtGuide(yg);
        setMetaGuide(mg);
      } catch {}
    }
  };

  const handleSaveSettings = async () => {
    try {
      const updated = await api.updateYouTubeSettings({
        folder_id: folderInput,
        folder_name: settings.folder_name,
        auto_publish_daily: settings.auto_publish_daily,
        auto_publish_instagram: settings.auto_publish_instagram ?? true,
        auto_publish_facebook: settings.auto_publish_facebook ?? true,
        auto_post_immediately: settings.auto_post_immediately ?? true,
        auto_first_comment: settings.auto_first_comment ?? true,
        daily_publish_hour: settings.daily_publish_hour ?? 10,
        ...(geminiKeyInput.trim() ? { gemini_api_key: geminiKeyInput.trim() } : {}),
      });
      setSettings(updated);
      setGeminiKeyInput('');
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      showNotice('Drive folder & Auto-Pilot settings saved.', 'success');
      onStatsChange?.();
    } catch (err: any) {
      showNotice(err?.message || 'Failed to save settings.', 'error');
    }
  };

  const handleSyncDrive = async () => {
    setSyncing(true);
    try {
      const res = await api.syncGoogleDrive();
      await loadData();
      onStatsChange?.();
      showNotice(res.message, res.status === 'OAUTH_REQUIRED' || res.status === 'ERROR' ? 'error' : 'success');
    } catch (err: any) {
      showNotice(err?.message || 'Drive sync failed.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handlePublishNext = async () => {
    setPublishing(true);
    try {
      const res = await api.publishNextYouTubeVideo();
      await loadData();
      onStatsChange?.();
      showNotice(res.message, res.status === 'SUCCESS' ? 'success' : 'error');
    } catch (err: any) {
      showNotice(err?.message || 'Publish next failed.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handleRunAutoPilot = async () => {
    setAutoRunning(true);
    try {
      const res = await api.runYouTubeAutoPilot();
      await loadData();
      onStatsChange?.();
      showNotice(res.message || 'Auto-Pilot finished.', res.errors?.length && !res.published_count ? 'error' : 'success');
    } catch (err: any) {
      showNotice(err?.message || 'Auto-Pilot run failed.', 'error');
    } finally {
      setAutoRunning(false);
    }
  };

  const handleAnalyzeItem = async (id: number) => {
    setAnalyzingId(id);
    try {
      await api.analyzeYouTubeQueueItem(id);
      await loadData();
      showNotice('Regenerated video title, caption, hashtags & first comment.', 'success');
    } catch (err: any) {
      showNotice(err?.message || 'Video analysis failed.', 'error');
    } finally {
      setAnalyzingId(null);
    }
  };

  const handlePublishItem = async (id: number) => {
    setPublishingId(id);
    try {
      const res = await api.publishYouTubeItem(id);
      await loadData();
      onStatsChange?.();
      showNotice(res.message, res.status === 'SUCCESS' ? 'success' : 'error');
    } catch (err: any) {
      showNotice(err?.message || 'YouTube publish failed.', 'error');
    } finally {
      setPublishingId(null);
    }
  };

  const handlePublishMeta = async (id: number, platforms: string[] = ['instagram', 'facebook']) => {
    setPublishingId(id);
    try {
      const res = await api.publishMetaDriveItem(id, platforms);
      await loadData();
      onStatsChange?.();
      showNotice(
        res.status === 'PARTIAL'
          ? `Partial Meta publish: ${res.errors.join(' | ')}`
          : `Published cleanly to ${Object.keys(res.results).join(' & ')}!`,
        res.status === 'PARTIAL' ? 'info' : 'success'
      );
    } catch (err: any) {
      await loadData();
      showNotice(err?.message || 'Meta publishing failed.', 'error');
    } finally {
      setPublishingId(null);
    }
  };

  const handlePublishMulti = async (id: number) => {
    setPublishingId(id);
    try {
      const res = await api.publishMultiPlatformItem(id);
      await loadData();
      onStatsChange?.();
      const okChannels = Object.keys(res.results || {});
      if (res.errors?.length) {
        showNotice(`Published to [${okChannels.join(', ') || 'none'}]. Warnings: ${res.errors.join(' | ')}`, okChannels.length ? 'info' : 'error');
      } else {
        showNotice(`Published cleanly across ${okChannels.join(', ').toUpperCase()}!`, 'success');
      }
    } catch (err: any) {
      await loadData();
      showNotice(err?.message || 'Multi-platform publish failed.', 'error');
    } finally {
      setPublishingId(null);
    }
  };

  const handleShareWhatsAppStatus = async (item: YouTubeQueueItem) => {
    if (!item.drive_file_id) {
      showNotice('Sync item from Google Drive first before sharing to WhatsApp Status.', 'error');
      return;
    }
    setSharingId(item.id);
    try {
      const caption = `${item.video_title}\n\n${item.description}\n\nWhatsApp Order: 9347453135 | RAIS Agencies Rayachoty`;
      const outcome = await shareOrDownloadForWhatsAppStatus({
        videoUrl: api.getDriveDownloadUrl(item.drive_file_id),
        filename: item.file_name,
        captionText: caption,
        headers: api.getAuthHeaders(),
      });
      if (outcome.method !== 'cancelled') showNotice(outcome.message, 'success');
    } catch (err: any) {
      showNotice(err?.message || 'Failed to download MP4 for WhatsApp Status.', 'error');
    } finally {
      setSharingId(null);
    }
  };

  const openEditModal = (item: YouTubeQueueItem) => {
    setEditingItem(item);
    setEditDraft({
      video_title: item.video_title || '',
      product_name: item.product_name || '',
      product_sku: item.product_sku || '',
      description: item.description || '',
      first_comment: item.first_comment || '',
      tags: item.tags || '',
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setSavingEdit(true);
    try {
      const updated = await api.updateYouTubeQueueItem(editingItem.id, editDraft);
      setQueue((prev) => prev.map((q) => (q.id === editingItem.id ? updated : q)));
      setEditingItem(null);
      showNotice('Updated video title, SKU, tags, caption & first comment.', 'success');
    } catch (err: any) {
      showNotice(err?.message || 'Failed to update video metadata.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDeleteQueueItem = async () => {
    if (!deleteQueueTarget) return;
    setDeletingQueueItem(true);
    try {
      await api.deleteYouTubeQueueItem(deleteQueueTarget.id);
      setQueue((prev) => prev.filter((q) => q.id !== deleteQueueTarget.id));
      setDeleteQueueTarget(null);
      onStatsChange?.();
      showNotice('Removed video item from queue.', 'info');
    } catch (err: any) {
      showNotice(err?.message || 'Delete failed.', 'error');
    } finally {
      setDeletingQueueItem(false);
    }
  };

  const handleConfirmClearQueue = async () => {
    setClearingQueue(true);
    try {
      const res = await api.clearYouTubeQueue();
      setQueue([]);
      setConfirmClearQueue(false);
      onStatsChange?.();
      showNotice(res.message || 'Video queue cleared.', 'info');
    } catch (err: any) {
      showNotice(err?.message || 'Clear queue failed.', 'error');
    } finally {
      setClearingQueue(false);
    }
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const publishedCount = queue.filter((q) => q.status === 'PUBLISHED').length;
  const igPublishedCount = queue.filter((q) => q.ig_status === 'PUBLISHED').length;
  const fbPublishedCount = queue.filter((q) => q.fb_status === 'PUBLISHED').length;
  const queuedCount = queue.filter((q) => q.status === 'QUEUED').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Video className="w-5 h-5 text-amber-400" />
            <span>Video Auto-Pilot (YouTube Shorts, IG Reels &amp; FB Page)</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Google Drive MP4 sync, Gemini Vision copywriting, unified 3-platform dispatch, safe video preview streaming, and persistent Reels asset management.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowMetaModal(true)}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5"
          >
            <Instagram className="w-3.5 h-3.5 text-pink-400" />
            <span>Meta: {metaStatus?.connected ? `@${metaStatus.ig_username || 'Connected'}` : 'Connect IG/FB'}</span>
          </button>
          <button
            onClick={openSetupHelp}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5"
          >
            <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
            <span>Setup Help</span>
          </button>
          <button
            onClick={loadData}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-400' : ''}`} />
          </button>
        </div>
      </div>

      <NoticeBanner notice={notice} onDismiss={() => setNotice(null)} />

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4">
          <div className="text-slate-400">Queued Drive Videos</div>
          <div className="text-xl font-bold text-amber-400 mt-1">{queuedCount} / {queue.length}</div>
        </div>
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4">
          <div className="text-slate-400">YouTube Shorts Live</div>
          <div className="text-xl font-bold text-red-400 mt-1">{publishedCount}</div>
        </div>
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4">
          <div className="text-slate-400">Instagram Reels Live</div>
          <div className="text-xl font-bold text-pink-400 mt-1">{igPublishedCount}</div>
        </div>
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4">
          <div className="text-slate-400">Facebook Page Videos</div>
          <div className="text-xl font-bold text-blue-400 mt-1">{fbPublishedCount}</div>
        </div>
      </div>

      {/* Subtabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSubTab('pipeline')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
            subTab === 'pipeline'
              ? 'bg-amber-500 text-slate-950'
              : 'bg-[#0f172a] text-slate-300 border border-slate-800 hover:bg-slate-800'
          }`}
        >
          <FolderSync className="w-3.5 h-3.5" />
          <span>Drive Sync &amp; 3-Channel Queue ({queue.length})</span>
        </button>
        <button
          onClick={() => setSubTab('reels')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
            subTab === 'reels'
              ? 'bg-amber-500 text-slate-950'
              : 'bg-[#0f172a] text-slate-300 border border-slate-800 hover:bg-slate-800'
          }`}
        >
          <Film className="w-3.5 h-3.5" />
          <span>Persistent Reels Assets</span>
        </button>
      </div>

      {/* ==================== TAB 1: DRIVE PIPELINE ==================== */}
      {subTab === 'pipeline' && (
        <div className="space-y-5">
          {/* Drive & Auto-Pilot Controls */}
          <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-4 text-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="font-bold text-white">Drive Source &amp; Zero-Touch Dispatch Rules</span>
                <StatusBadge
                  status={settings.oauth_connected ? 'CONNECTED' : 'PENDING'}
                  label={settings.oauth_connected ? 'Google OAuth Active' : 'Google OAuth Needed'}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleSyncDrive}
                  disabled={syncing}
                  className="px-3.5 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border border-cyan-500/35 font-bold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <FolderSync className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                  <span>{syncing ? 'Syncing Drive...' : 'Sync Drive Now'}</span>
                </button>
                <button
                  onClick={handlePublishNext}
                  disabled={publishing || queuedCount === 0}
                  className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{publishing ? 'Uploading...' : 'Publish Next YT'}</span>
                </button>
                <button
                  onClick={handleRunAutoPilot}
                  disabled={autoRunning}
                  className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{autoRunning ? 'Running...' : 'Run Auto-Pilot Cycle'}</span>
                </button>
                <button
                  onClick={() => setConfirmClearQueue(true)}
                  disabled={queue.length === 0}
                  className="px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-semibold disabled:opacity-40"
                >
                  Clear Queue
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-6">
                <label className="text-slate-400 font-semibold block mb-1">Google Drive Folder Link or ID</label>
                <input
                  value={folderInput}
                  onChange={(e) => setFolderInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white font-mono"
                />
              </div>
              <div className="md:col-span-4">
                <label className="text-slate-400 font-semibold block mb-1 flex items-center gap-1">
                  <Key className="w-3 h-3 text-amber-400" />
                  <span>Gemini Video Vision Key ({settings.gemini_connected ? 'ACTIVE' : 'Optional'})</span>
                </label>
                <input
                  type="password"
                  value={geminiKeyInput}
                  onChange={(e) => setGeminiKeyInput(e.target.value)}
                  placeholder={settings.gemini_connected ? 'Encrypted key saved (paste to replace)' : 'Paste AIza... key'}
                  className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white font-mono"
                />
              </div>
              <div className="md:col-span-2">
                <button
                  onClick={handleSaveSettings}
                  className="w-full px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold border border-slate-700 flex items-center justify-center gap-1"
                >
                  {saveSuccess ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
                  <span>{saveSuccess ? 'Saved' : 'Save Settings'}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-[11px] text-slate-300">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(settings.auto_publish_daily)}
                  onChange={(e) => setSettings({ ...settings, auto_publish_daily: e.target.checked })}
                />
                <span>Auto-Dispatch Daily Queue</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(settings.auto_post_immediately ?? true)}
                  onChange={(e) => setSettings({ ...settings, auto_post_immediately: e.target.checked })}
                />
                <span>Auto-Post Immediately on Sync</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(settings.auto_publish_instagram ?? true)}
                  onChange={(e) => setSettings({ ...settings, auto_publish_instagram: e.target.checked })}
                />
                <span>Instagram Reels</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(settings.auto_publish_facebook ?? true)}
                  onChange={(e) => setSettings({ ...settings, auto_publish_facebook: e.target.checked })}
                />
                <span>Facebook Page Video</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(settings.auto_first_comment ?? true)}
                  onChange={(e) => setSettings({ ...settings, auto_first_comment: e.target.checked })}
                />
                <span>Auto Pinned First Comment</span>
              </label>
            </div>
          </div>

          {/* Video Queue */}
          <div className="space-y-3">
            {loading ? (
              <div className="py-12 text-center text-slate-500 text-xs">Loading video pipeline queue...</div>
            ) : queue.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs bg-[#0f172a] border border-slate-800 rounded-xl">
                No videos queued yet. Upload MP4 clips to your Google Drive folder and click <strong>Sync Drive Now</strong>.
              </div>
            ) : (
              queue.map((item, idx) => {
                const isExpanded = expandedDescId === item.id;
                const isBusy = publishingId === item.id;
                return (
                  <div key={item.id} className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-3">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-white">{item.video_title}</h3>
                          {item.product_sku && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30">
                              {item.product_sku}
                            </span>
                          )}
                          <StatusBadge status={item.status} />
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-400">
                          <span className="font-mono text-slate-500">{item.file_name}</span>
                          <span>•</span>
                          <span>Product: {item.product_name}</span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {item.status === 'PUBLISHED'
                              ? `Published ${item.published_at ? new Date(item.published_at).toLocaleDateString('en-IN') : ''}`
                              : `Slot #${idx + 1} (${new Date(item.scheduled_for).toLocaleDateString('en-IN')})`}
                          </span>
                        </div>

                        {/* Channel Status Row */}
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px] font-mono">
                          {item.youtube_url ? (
                            <a href={item.youtube_url} target="_blank" rel="noreferrer" className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-1">
                              YT Live <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">YT: {item.status}</span>
                          )}

                          {item.ig_url ? (
                            <a href={item.ig_url} target="_blank" rel="noreferrer" className="px-2 py-0.5 rounded bg-pink-500/15 text-pink-300 border border-pink-500/30 inline-flex items-center gap-1">
                              IG Live <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          ) : (
                            <span className={`px-2 py-0.5 rounded ${item.ig_status === 'FAILED' ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30' : 'bg-slate-800 text-slate-300'}`}>
                              IG: {item.ig_status || 'PENDING'}
                            </span>
                          )}

                          {item.fb_url ? (
                            <a href={item.fb_url} target="_blank" rel="noreferrer" className="px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/30 inline-flex items-center gap-1">
                              FB Live <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          ) : (
                            <span className={`px-2 py-0.5 rounded ${item.fb_status === 'FAILED' ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30' : 'bg-slate-800 text-slate-300'}`}>
                              FB: {item.fb_status || 'PENDING'}
                            </span>
                          )}
                        </div>

                        {(item.ig_error || item.fb_error) && (
                          <div className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-lg px-2.5 py-1.5">
                            {item.ig_error && <div><strong>IG Error:</strong> {item.ig_error}</div>}
                            {item.fb_error && <div><strong>FB Error:</strong> {item.fb_error}</div>}
                          </div>
                        )}
                      </div>

                      {/* Controls */}
                      <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                        {item.drive_file_id && (
                          <button
                            onClick={() => openPreviewModal(item)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1"
                          >
                            <Play className="w-3 h-3 text-amber-400" />
                            <span>Preview MP4</span>
                          </button>
                        )}
                        <button
                          onClick={() => setExpandedDescId(isExpanded ? null : item.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1"
                        >
                          <span>Copy</span>
                          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          onClick={() => handleAnalyzeItem(item.id)}
                          disabled={analyzingId === item.id}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-semibold flex items-center gap-1 disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3 h-3 ${analyzingId === item.id ? 'animate-spin' : ''}`} />
                          <span>{analyzingId === item.id ? 'Refreshing...' : 'AI Refresh'}</span>
                        </button>
                        <button
                          onClick={() => openEditModal(item)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold flex items-center gap-1"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => setDeleteQueueTarget(item)}
                          className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300"
                          title="Delete from queue"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>

                        {item.drive_file_id && (
                          <button
                            onClick={() => handleShareWhatsAppStatus(item)}
                            disabled={sharingId === item.id}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 text-xs font-bold border border-emerald-500/30 flex items-center gap-1"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>{sharingId === item.id ? 'Loading...' : 'WA Status'}</span>
                          </button>
                        )}
                        {(item.ig_status !== 'PUBLISHED' || item.fb_status !== 'PUBLISHED') && (
                          <button
                            onClick={() => handlePublishMeta(item.id, ['instagram', 'facebook'])}
                            disabled={isBusy}
                            className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-pink-600 to-blue-600 text-white text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                          >
                            <Instagram className="w-3.5 h-3.5" />
                            <span>IG + FB</span>
                          </button>
                        )}
                        {item.status !== 'PUBLISHED' && (
                          <button
                            onClick={() => handlePublishItem(item.id)}
                            disabled={isBusy}
                            className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold"
                          >
                            YT Only
                          </button>
                        )}
                        {(!item.youtube_url || item.ig_status !== 'PUBLISHED' || item.fb_status !== 'PUBLISHED') && (
                          <button
                            onClick={() => handlePublishMulti(item.id)}
                            disabled={isBusy}
                            className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1 disabled:opacity-50"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>{isBusy ? 'Posting...' : 'Post All'}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="pt-3 border-t border-slate-800 space-y-2 text-xs">
                        <div className="flex items-center justify-between text-slate-400 font-semibold">
                          <span>Caption &amp; Hashtags</span>
                          <button
                            onClick={() => copyText(`${item.video_title}\n\n${item.description}`, `cap-${item.id}`)}
                            className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 text-[11px] flex items-center gap-1"
                          >
                            {copiedText === `cap-${item.id}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            <span>{copiedText === `cap-${item.id}` ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <div className="bg-[#070b14] border border-slate-800 p-3 rounded-lg text-slate-300 whitespace-pre-line font-mono text-[11px]">
                          {item.description}
                        </div>
                        {item.first_comment && (
                          <div className="bg-emerald-950/20 border border-emerald-500/25 p-3 rounded-lg text-emerald-200 whitespace-pre-line font-mono text-[11px]">
                            <strong>Auto First Comment:</strong> {item.first_comment}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: PERSISTENT REELS ASSETS ==================== */}
      {subTab === 'reels' && (
        <div className="space-y-4">
          <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {REEL_STATUS_FILTERS.map((st) => (
                <button
                  key={st}
                  onClick={() => setReelFilter(st)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${
                    reelFilter === st ? 'bg-amber-500 text-slate-950' : 'bg-[#070b14] text-slate-300 border border-slate-800'
                  }`}
                >
                  {st.replace('_', ' ')}
                </button>
              ))}
            </div>
            <button
              onClick={async () => {
                setSyncingReels(true);
                try {
                  const res = await api.syncReelsFromDrive();
                  showNotice(`Imported ${res.imported} & updated ${res.updated} Reels records.`, 'success');
                  await loadReels(reelFilter);
                } catch (err: any) {
                  showNotice(err?.message || 'Drive import failed', 'error');
                } finally {
                  setSyncingReels(false);
                }
              }}
              disabled={syncingReels}
              className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
            >
              <FolderSync className="w-3.5 h-3.5" />
              <span>{syncingReels ? 'Importing...' : 'Import from Drive Queue'}</span>
            </button>
          </div>

          {loadingReels ? (
            <div className="py-10 text-center text-slate-500 text-xs">Loading persistent Reels...</div>
          ) : reels.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs bg-[#0f172a] border border-slate-800 rounded-xl">
              No persistent Reels records in this status. Click <strong>Import from Drive Queue</strong> to mirror Drive videos.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reels.map((r) => (
                <div key={r.id} className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white">{r.title}</h3>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                        {r.resolution} · {r.aspect_ratio} · SKU: {r.product_sku || 'General'}
                      </div>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                  {r.caption_english && (
                    <p className="text-slate-300 bg-[#070b14] p-2.5 rounded border border-slate-800 line-clamp-3">
                      {r.caption_english}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
                    {r.status !== 'PUBLISHED' && (
                      <>
                        <button
                          onClick={async () => {
                            await api.approveReel(r.id);
                            showNotice(`Reel #${r.id} approved for cadence dispatch.`, 'success');
                            await loadReels(reelFilter);
                          }}
                          className="px-3 py-1.5 rounded bg-cyan-500/20 text-cyan-300 font-bold flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          onClick={async () => {
                            try {
                              const res = await api.publishReel(r.id);
                              showNotice(`Reel #${r.id} status: ${res.reel?.status}`, 'success');
                              await loadReels(reelFilter);
                            } catch (err: any) {
                              showNotice(err?.message || 'Publish failed', 'error');
                            }
                          }}
                          className="px-3 py-1.5 rounded bg-emerald-500 text-slate-950 font-bold flex items-center gap-1"
                        >
                          <Send className="w-3.5 h-3.5" /> Publish Now
                        </button>
                      </>
                    )}
                    {r.published_url && (
                      <a href={r.published_url} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold flex items-center gap-1">
                        <ExternalLink className="w-3.5 h-3.5" /> View Live
                      </a>
                    )}
                    <button
                      onClick={() => setDeleteReelTarget(r)}
                      className="ml-auto p-1.5 rounded bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== MODAL: IN-PAGE VIDEO STREAM PREVIEW ==================== */}
      <ModalShell
        isOpen={Boolean(previewItem)}
        onClose={closePreviewModal}
        title={previewItem?.video_title || 'Video Preview'}
        subtitle={previewItem?.file_name}
        maxWidth="max-w-xl"
      >
        <div className="space-y-3 text-xs">
          {loadingPreview ? (
            <div className="py-16 text-center text-slate-400">Streaming video from Google Drive...</div>
          ) : previewError ? (
            <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200">{previewError}</div>
          ) : previewBlobUrl ? (
            <video src={previewBlobUrl} controls autoPlay className="w-full max-h-[65vh] rounded-xl bg-black" />
          ) : null}
        </div>
      </ModalShell>

      {/* ==================== MODAL: EDIT QUEUE ITEM (INCLUDING SKU & TAGS) ==================== */}
      <ModalShell
        isOpen={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title={`Edit Video Metadata: ${editingItem?.file_name || ''}`}
      >
        <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="md:col-span-2">
              <label className="text-slate-300 font-semibold block mb-1">Video Title (max 100 chars YT)</label>
              <input
                required
                value={editDraft.video_title}
                onChange={(e) => setEditDraft({ ...editDraft, video_title: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Product Name</label>
              <input
                value={editDraft.product_name}
                onChange={(e) => setEditDraft({ ...editDraft, product_name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Catalog SKU Code</label>
              <input
                value={editDraft.product_sku}
                onChange={(e) => setEditDraft({ ...editDraft, product_sku: e.target.value })}
                placeholder="e.g., DAIRY-001"
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white font-mono"
              />
            </div>
          </div>
          <div>
            <label className="text-slate-300 font-semibold block mb-1">Hashtags / Tags (comma-separated)</label>
            <input
              value={editDraft.tags}
              onChange={(e) => setEditDraft({ ...editDraft, tags: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white font-mono"
            />
          </div>
          <div>
            <label className="text-slate-300 font-semibold block mb-1">Caption / Description</label>
            <textarea
              rows={4}
              value={editDraft.description}
              onChange={(e) => setEditDraft({ ...editDraft, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-slate-200 font-mono"
            />
          </div>
          <div>
            <label className="text-slate-300 font-semibold block mb-1">Pinned First Comment</label>
            <textarea
              rows={3}
              value={editDraft.first_comment}
              onChange={(e) => setEditDraft({ ...editDraft, first_comment: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-emerald-200 font-mono"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditingItem(null)} className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300">
              Cancel
            </button>
            <button type="submit" disabled={savingEdit} className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold">
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* ==================== MODAL: META CONNECTION DRAWER ==================== */}
      <ModalShell
        isOpen={showMetaModal}
        onClose={() => setShowMetaModal(false)}
        title="Meta Graph API Connection (Instagram + Facebook)"
        maxWidth="max-w-3xl"
      >
        <MetaConnectCard
          metaStatus={metaStatus}
          onStatusChanged={(st) => {
            setMetaStatus(st);
            onStatsChange?.();
          }}
          onNotice={showNotice}
        />
      </ModalShell>

      {/* ==================== MODAL: COLLAPSIBLE SETUP HELP ==================== */}
      <ModalShell
        isOpen={showSetupHelpModal}
        onClose={() => setShowSetupHelpModal(false)}
        title="YouTube OAuth & Meta Graph Setup Guide"
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4 text-xs text-slate-300">
          {ytGuide && (
            <div className="p-4 rounded-xl bg-[#070b14] border border-slate-800 space-y-2">
              <div className="font-bold text-red-400">YouTube &amp; Google Drive Setup</div>
              <pre className="whitespace-pre-wrap font-mono text-[11px] text-slate-300">
                {JSON.stringify(ytGuide, null, 2)}
              </pre>
            </div>
          )}
          {metaGuide && (
            <div className="p-4 rounded-xl bg-[#070b14] border border-slate-800 space-y-2">
              <div className="font-bold text-pink-400">Meta Page &amp; Instagram Business Setup</div>
              {Object.values(metaGuide).map((sec: any, i: number) => (
                <div key={i} className="space-y-1 pt-1">
                  <div className="font-semibold text-white">{sec.title}</div>
                  {Array.isArray(sec.instructions) && (
                    <ul className="list-disc pl-5 space-y-0.5 text-slate-400">
                      {sec.instructions.map((line: string, j: number) => (
                        <li key={j}>{line}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </ModalShell>

      <ConfirmDialog
        isOpen={confirmClearQueue}
        title="Clear Video Queue"
        message="Remove all pending items from the Video Auto-Pilot queue? Google Drive files themselves are untouched."
        confirmLabel="Clear Queue"
        loading={clearingQueue}
        onCancel={() => setConfirmClearQueue(false)}
        onConfirm={handleConfirmClearQueue}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteQueueTarget)}
        title="Remove Queued Video"
        message={`Delete "${deleteQueueTarget?.video_title}" from the publishing queue?`}
        confirmLabel="Remove"
        loading={deletingQueueItem}
        onCancel={() => setDeleteQueueTarget(null)}
        onConfirm={handleConfirmDeleteQueueItem}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteReelTarget)}
        title="Delete Reel Record"
        message={`Remove "${deleteReelTarget?.title}" from persistent Reels Studio?`}
        confirmLabel="Delete Reel"
        onCancel={() => setDeleteReelTarget(null)}
        onConfirm={async () => {
          if (!deleteReelTarget) return;
          await api.deleteReel(deleteReelTarget.id);
          setDeleteReelTarget(null);
          await loadReels(reelFilter);
        }}
      />
    </div>
  );
};
