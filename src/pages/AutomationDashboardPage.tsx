import React, { useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { Sidebar } from '../components/growth-engine/Sidebar';
import { Overview, OverviewStats } from '../components/growth-engine/Overview';
import { WorkflowsCenterView } from '../components/growth-engine/WorkflowsCenterView';
import { AIAssistantView } from '../components/growth-engine/AIAssistantView';
import { B2BLeadsView } from '../components/growth-engine/B2BLeadsView';
import { WhatsAppSalesView } from '../components/growth-engine/WhatsAppSalesView';
import { YouTubeStudioView } from '../components/growth-engine/YouTubeStudioView';
import { ContentStudioView } from '../components/growth-engine/ContentStudioView';
import { GoogleConnectionView } from '../components/growth-engine/GoogleConnectionView';
import { LocalSEOView } from '../components/growth-engine/LocalSEOView';
import { AnalyticsView } from '../components/growth-engine/AnalyticsView';
import { BusinessInfoManagerView } from '../components/growth-engine/BusinessInfoManagerView';
import { AutomationControlView } from '../components/growth-engine/AutomationControlView';
import { api } from '../services/api';

interface AutomationDashboardPageProps {
  onLogout?: () => void;
  onBackToHome?: () => void;
}

const LEGACY_TAB_ALIASES: Record<string, string> = {
  workflow_builder: 'workflows',
  leads: 'crm',
  discovery: 'crm',
  enquiries: 'messaging',
  reels: 'video_pipeline',
  meta_publishing: 'video_pipeline',
  youtube_drive: 'video_pipeline',
  content: 'content_calendar',
  calendar: 'content_calendar',
  google: 'gbp_reviews',
  reviews: 'gbp_reviews',
  seo: 'seo_competitors',
  competitors: 'seo_competitors',
  ga4_traffic: 'analytics',
  media: 'catalogue',
  business_info: 'catalogue',
  business: 'catalogue',
  automation: 'safety_logs',
  integrations: 'safety_logs',
};

function normalizeTab(tab: string): string {
  return LEGACY_TAB_ALIASES[tab] || tab;
}

export const AutomationDashboardPage: React.FC<AutomationDashboardPageProps> = ({
  onLogout,
  onBackToHome,
}) => {
  const [currentTab, setCurrentTab] = useState<string>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [killSwitchActive, setKillSwitchActive] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [stats, setStats] = useState<OverviewStats>({
    totalCampaigns: 0,
    pendingReviews: 0,
    totalLeads: 0,
    seoScore: null,
    killSwitchActive: false,
    googleConnected: false,
    googleStatusMode: 'CHECKING',
    publishedReelsCount: 0,
    totalReelsCount: 0,
    ytPublishedCount: 0,
    igPublishedCount: 0,
    fbPublishedCount: 0,
    queuedVideosCount: 0,
    metaConnected: false,
    metaUsername: 'rais_agencies_frozen_foods',
    autoPilotEnabled: true,
    geminiConnected: false,
    skuCount: 0,
    pendingApprovalsCount: 0,
    workerStatus: null,
    workerLastRun: null,
    locationName: null,
    backendReachable: true,
  });

  const navigateTab = (tab: string) => {
    setCurrentTab(normalizeTab(tab));
    setMobileMenuOpen(false);
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('google_auth')) {
      setCurrentTab('gbp_reviews');
    } else if (window.location.hash.replace(/^#\/?/, '').toLowerCase() === 'reels') {
      setCurrentTab('video_pipeline');
    }
    loadAppInitialState();
  }, []);

  const loadAppInitialState = async () => {
    setRefreshing(true);
    try {
      const [
        settings,
        leads,
        reviews,
        seo,
        campaigns,
        googleStatus,
        ytQueue,
        metaStatus,
        ytSettings,
        skusRes,
        approvalsRes,
        workersRes,
      ] = await Promise.allSettled([
        api.getAutomationSettings(),
        api.listLeads(),
        api.listReviews(),
        api.getSeoAudit(),
        api.listCampaigns(),
        api.getGoogleStatus(),
        api.listYouTubeQueue(),
        api.getMetaStatus(),
        api.getYouTubeSettings(),
        api.listSkus(),
        api.listApprovals('PENDING'),
        api.getWorkerStatus(),
      ]);

      const reachable = [settings, seo, campaigns, skusRes].some((r) => r.status === 'fulfilled');
      const isKillSwitch = settings.status === 'fulfilled' ? Boolean(settings.value?.emergency_kill_switch) : false;
      const leadsCount = leads.status === 'fulfilled' && Array.isArray(leads.value) ? leads.value.length : 0;
      const pendingRev =
        reviews.status === 'fulfilled' && Array.isArray(reviews.value)
          ? reviews.value.filter(
              (r) =>
                !r.has_replied &&
                (!r.reply_drafts ||
                  r.reply_drafts.length === 0 ||
                  r.reply_drafts.some((d) => !d.is_approved || d.status === 'APPROVED_NOT_PUBLISHED'))
            ).length
          : 0;
      const seoCompleteness =
        seo.status === 'fulfilled' && seo.value && typeof seo.value.completeness_score === 'number'
          ? seo.value.completeness_score
          : null;
      const campaignsCount =
        campaigns.status === 'fulfilled' && Array.isArray(campaigns.value) ? campaigns.value.length : 0;
      const gVal = googleStatus.status === 'fulfilled' ? googleStatus.value : null;
      const isGoogleConnected = Boolean(gVal?.connected);
      const gMode = gVal?.status || 'BACKEND_UNREACHABLE';

      const qItems = ytQueue.status === 'fulfilled' && Array.isArray(ytQueue.value) ? ytQueue.value : [];
      const ytPub = qItems.filter((q) => q.status === 'PUBLISHED').length;
      const igPub = qItems.filter((q) => q.ig_status === 'PUBLISHED').length;
      const fbPub = qItems.filter((q) => q.fb_status === 'PUBLISHED').length;
      const queuedCnt = qItems.filter((q) => q.status === 'QUEUED').length;
      const metaVal = metaStatus.status === 'fulfilled' ? metaStatus.value : null;
      const ytSetVal = ytSettings.status === 'fulfilled' ? ytSettings.value : null;
      const skuCount = skusRes.status === 'fulfilled' && Array.isArray(skusRes.value) ? skusRes.value.length : 0;
      const pendingApprovalsCount =
        approvalsRes.status === 'fulfilled' && Array.isArray(approvalsRes.value) ? approvalsRes.value.length : 0;
      const workersArr = workersRes.status === 'fulfilled' && Array.isArray(workersRes.value) ? workersRes.value : [];
      const driveWorker = workersArr.find((w: any) => w.worker_name === 'drive_autopilot') || workersArr[0] || null;

      setKillSwitchActive(isKillSwitch);
      setStats({
        totalCampaigns: campaignsCount,
        pendingReviews: pendingRev,
        totalLeads: leadsCount,
        seoScore: seoCompleteness,
        killSwitchActive: isKillSwitch,
        googleConnected: isGoogleConnected,
        googleStatusMode: gMode,
        publishedReelsCount: igPub,
        totalReelsCount: qItems.length,
        ytPublishedCount: ytPub,
        igPublishedCount: igPub,
        fbPublishedCount: fbPub,
        queuedVideosCount: queuedCnt,
        metaConnected: Boolean(metaVal?.connected),
        metaUsername: metaVal?.ig_username || 'rais_agencies_frozen_foods',
        autoPilotEnabled: Boolean(ytSetVal?.auto_post_immediately ?? true),
        geminiConnected: Boolean(ytSetVal?.gemini_connected),
        skuCount,
        pendingApprovalsCount,
        workerStatus: driveWorker?.status || null,
        workerLastRun: driveWorker?.last_finished_at || driveWorker?.updated_at || null,
        locationName: gVal?.location_name || null,
        backendReachable: reachable,
      });
    } catch (err) {
      console.warn('Backend offline or initializing', err);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#070b14] text-slate-100 font-sans">
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={navigateTab}
        killSwitchActive={killSwitchActive}
        googleConnected={stats.googleConnected}
        totalReelsCount={stats.totalReelsCount}
        metaUsername={stats.metaUsername}
        metaConnected={stats.metaConnected}
        pendingApprovalsCount={stats.pendingApprovalsCount}
        isMobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onBackToHome={onBackToHome}
        onLogout={onLogout}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header Bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-[#0a0f1d] border-b border-slate-800 px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-lg bg-slate-800 text-slate-200 border border-slate-700 flex items-center gap-2 text-xs font-bold"
          >
            <Menu className="w-4 h-4 text-amber-400" />
            <span>Menu</span>
          </button>
          <div className="text-xs font-extrabold tracking-wider text-white">
            RAIS <span className="text-amber-400">OPS</span>
          </div>
          {onLogout && (
            <button onClick={onLogout} className="text-xs text-slate-400 hover:text-white font-semibold">
              Lock
            </button>
          )}
        </header>

        {/* Main Content Pane */}
        <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto max-w-7xl w-full mx-auto">
          {currentTab === 'overview' && (
            <Overview
              onNavigate={navigateTab}
              onRefresh={loadAppInitialState}
              refreshing={refreshing}
              stats={stats}
            />
          )}
          {currentTab === 'workflows' && <WorkflowsCenterView onStatsChange={loadAppInitialState} />}
          {currentTab === 'ai_assistant' && <AIAssistantView />}
          {currentTab === 'crm' && <B2BLeadsView onStatsChange={loadAppInitialState} />}
          {currentTab === 'messaging' && <WhatsAppSalesView />}
          {currentTab === 'video_pipeline' && <YouTubeStudioView onStatsChange={loadAppInitialState} />}
          {currentTab === 'content_calendar' && <ContentStudioView onStatsChange={loadAppInitialState} />}
          {currentTab === 'gbp_reviews' && <GoogleConnectionView onStatsChange={loadAppInitialState} />}
          {currentTab === 'seo_competitors' && <LocalSEOView />}
          {currentTab === 'analytics' && <AnalyticsView />}
          {currentTab === 'catalogue' && <BusinessInfoManagerView onStatsChange={loadAppInitialState} />}
          {currentTab === 'safety_logs' && (
            <AutomationControlView
              killSwitchActive={killSwitchActive}
              setKillSwitchActive={(val) => {
                setKillSwitchActive(val);
                setStats((prev) => ({ ...prev, killSwitchActive: val }));
              }}
              onNavigate={navigateTab}
              onStatsChange={loadAppInitialState}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default AutomationDashboardPage;
