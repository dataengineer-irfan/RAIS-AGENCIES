import React from 'react';
import {
  Calendar, MessageSquare, UserCheck, TrendingUp,
  ArrowRight, Film, Send, Globe, ExternalLink, RefreshCw, ShieldAlert, Activity, Bot
} from 'lucide-react';
import { StatusBadge } from './uiShared';

export interface OverviewStats {
  totalCampaigns: number;
  pendingReviews: number;
  totalLeads: number;
  seoScore: number | null;
  killSwitchActive: boolean;
  googleConnected: boolean;
  googleStatusMode: string;
  publishedReelsCount: number;
  totalReelsCount: number;
  ytPublishedCount: number;
  igPublishedCount: number;
  fbPublishedCount: number;
  queuedVideosCount: number;
  metaConnected: boolean;
  metaUsername: string;
  autoPilotEnabled: boolean;
  geminiConnected: boolean;
  skuCount?: number;
  pendingApprovalsCount?: number;
  workerStatus?: string | null;
  workerLastRun?: string | null;
  locationName?: string | null;
  backendReachable?: boolean;
}

interface OverviewProps {
  onNavigate: (tab: string) => void;
  onRefresh?: () => void;
  refreshing?: boolean;
  stats: OverviewStats;
}

export const Overview: React.FC<OverviewProps> = ({ onNavigate, onRefresh, refreshing = false, stats }) => {
  const igHandle = stats.metaUsername || 'rais_agencies_frozen_foods';

  return (
    <div className="space-y-6">
      {/* Header Command Strip */}
      <div className="bg-gradient-to-r from-[#0f172a] via-[#111c33] to-[#0f172a] border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                status={stats.backendReachable === false ? 'UNAVAILABLE' : stats.killSwitchActive ? 'HALTED' : 'CONNECTED'}
                label={
                  stats.backendReachable === false
                    ? 'Backend Unreachable'
                    : stats.killSwitchActive
                    ? 'Kill Switch Engaged'
                    : 'Backend Online'
                }
              />
              {stats.workerStatus && (
                <StatusBadge
                  status={stats.workerStatus}
                  label={`Worker: ${stats.workerStatus}`}
                />
              )}
              <StatusBadge status={stats.geminiConnected ? 'CONNECTED' : 'PAUSED'} label={stats.geminiConnected ? 'Gemini AI Active' : 'Gemini Key Unset'} />
            </div>
            <h1 className="text-2xl font-black text-white tracking-tight">
              RAIS Agencies — Operations Command Center
            </h1>
            <p className="text-xs text-slate-400">
              {stats.locationName || 'RAIS Agencies'} · Wholesale B2B CRM, Drive → YT/IG/FB Video Pipeline, Google Profile &amp; Depot Inventory
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onRefresh && (
              <button
                onClick={onRefresh}
                disabled={refreshing}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-amber-400' : ''}`} />
                <span>Refresh Live State</span>
              </button>
            )}
            <button
              onClick={() => onNavigate('ai_assistant')}
              className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-lg flex items-center gap-1.5 shadow"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Ask AI Analyst</span>
            </button>
          </div>
        </div>

        {/* Quick Operational Shortcuts */}
        <div className="flex flex-wrap gap-2.5 pt-2 border-t border-slate-800/80">
          <button
            onClick={() => onNavigate('video_pipeline')}
            className="px-3.5 py-2 bg-gradient-to-r from-pink-600/90 to-purple-600/90 hover:brightness-110 text-white font-bold text-xs rounded-lg flex items-center gap-1.5"
          >
            <Film className="w-3.5 h-3.5" />
            <span>Video Pipeline ({stats.queuedVideosCount} Queued)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onNavigate('crm')}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs rounded-lg flex items-center gap-1.5"
          >
            <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>CRM &amp; Quotes ({stats.totalLeads})</span>
          </button>
          <button
            onClick={() => onNavigate('gbp_reviews')}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs rounded-lg flex items-center gap-1.5"
          >
            <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
            <span>Reviews ({stats.pendingReviews} Pending)</span>
          </button>
          <button
            onClick={() => onNavigate('safety_logs')}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs rounded-lg flex items-center gap-1.5"
          >
            <ShieldAlert className={`w-3.5 h-3.5 ${stats.killSwitchActive ? 'text-rose-400' : 'text-amber-400'}`} />
            <span>Safety &amp; Logs</span>
          </button>
        </div>
      </div>

      {/* 4 Interactive Drill-Down KPI Tiles (Zero Duplication) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => onNavigate('crm')}
          className="text-left bg-[#0f172a] hover:border-emerald-500/40 border border-slate-800 rounded-xl p-4 flex flex-col justify-between transition-all group"
        >
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Wholesale Leads CRM</span>
            <UserCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white mb-1">{stats.totalLeads}</div>
          <div className="text-[11px] text-emerald-400 flex items-center justify-between">
            <span>Open CRM &amp; Quotes</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>

        <button
          onClick={() => onNavigate('gbp_reviews')}
          className="text-left bg-[#0f172a] hover:border-amber-500/40 border border-slate-800 rounded-xl p-4 flex flex-col justify-between transition-all group"
        >
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Review Approval Queue</span>
            <MessageSquare className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-white mb-1">{stats.pendingReviews} Pending</div>
          <div className="text-[11px] text-amber-400 flex items-center justify-between">
            <span>Google: {stats.googleConnected ? 'Connected' : stats.googleStatusMode}</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>

        <button
          onClick={() => onNavigate('video_pipeline')}
          className="text-left bg-[#0f172a] hover:border-pink-500/40 border border-slate-800 rounded-xl p-4 flex flex-col justify-between transition-all group"
        >
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Multi-Channel Reels</span>
            <Film className="w-4 h-4 text-pink-400" />
          </div>
          <div className="text-xl font-bold text-white mb-1">
            YT {stats.ytPublishedCount} · IG {stats.igPublishedCount} · FB {stats.fbPublishedCount}
          </div>
          <div className="text-[11px] text-pink-400 flex items-center justify-between">
            <span>{stats.totalReelsCount} total clips · @{igHandle}</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>

        <button
          onClick={() => onNavigate('seo_competitors')}
          className="text-left bg-[#0f172a] hover:border-cyan-500/40 border border-slate-800 rounded-xl p-4 flex flex-col justify-between transition-all group"
        >
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Local SEO Completeness</span>
            <TrendingUp className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-white mb-1">
            {stats.seoScore !== null ? `${stats.seoScore}%` : '—'}
          </div>
          <div className="text-[11px] text-cyan-400 flex items-center justify-between">
            <span>{stats.skuCount ?? '—'} SKUs synced in DB</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>
      </div>

      {/* Live Channel & Operations Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="p-5 rounded-2xl bg-[#0f172a] border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Globe className="w-4 h-4 text-cyan-400" />
              <h2 className="text-sm font-bold text-white">Google Business Profile &amp; Calendar</h2>
            </div>
            <StatusBadge status={stats.googleConnected ? 'CONNECTED' : stats.googleStatusMode} />
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800">
              <div className="text-slate-400">Active Campaigns</div>
              <div className="text-lg font-bold text-white mt-0.5">{stats.totalCampaigns}</div>
            </div>
            <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800">
              <div className="text-slate-400">Approval Gates</div>
              <div className="text-lg font-bold text-amber-300 mt-0.5">{stats.pendingApprovalsCount ?? 0} Pending</div>
            </div>
          </div>
          <div className="flex items-center justify-between pt-1 text-xs">
            <button onClick={() => onNavigate('content_calendar')} className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>Open Content &amp; Calendar</span>
            </button>
            <button onClick={() => onNavigate('analytics')} className="text-slate-400 hover:text-white font-semibold flex items-center gap-1">
              <span>View Traffic &amp; Views</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#0f172a] border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Activity className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-bold text-white">Automation Dispatch &amp; Social Presence</h2>
            </div>
            <a
              href={`https://www.instagram.com/${igHandle}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-mono text-pink-300 hover:underline flex items-center gap-1"
            >
              <span>@{igHandle}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800">
              <div className="text-slate-400">Video Auto-Pilot Mode</div>
              <div className={`text-sm font-bold mt-1 ${stats.killSwitchActive ? 'text-rose-400' : 'text-emerald-300'}`}>
                {stats.killSwitchActive ? 'Halted (Kill Switch)' : stats.autoPilotEnabled ? 'Instant Auto-Publish' : 'Daily IST Schedule'}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800">
              <div className="text-slate-400">Last Worker Heartbeat</div>
              <div className="text-xs font-mono text-slate-200 mt-1 truncate">
                {stats.workerLastRun ? new Date(stats.workerLastRun).toLocaleString() : 'Awaiting 1st cycle'}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between pt-1 text-xs">
            <button onClick={() => onNavigate('workflows')} className="text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1">
              <span>Manage Workflows &amp; Rules</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => onNavigate('messaging')} className="text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1">
              <Send className="w-3.5 h-3.5" />
              <span>WhatsApp &amp; IG Inbox</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
