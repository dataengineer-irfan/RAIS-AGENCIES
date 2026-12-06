import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Check,
  ExternalLink,
  Eye,
  Globe,
  Navigation,
  Phone,
  RefreshCw,
  Save,
  TrendingUp,
  Video,
} from 'lucide-react';
import { api } from '../../services/api';
import { NoticeBanner, StatusBadge } from './uiShared';

export const AnalyticsView: React.FC = () => {
  const [days, setDays] = useState<number>(30);
  const [loading, setLoading] = useState<boolean>(true);
  const [summary, setSummary] = useState<any>(null);
  const [social, setSocial] = useState<any>(null);
  const [gbpPerf, setGbpPerf] = useState<any>(null);
  const [ga4, setGa4] = useState<any>(null);
  const [ga4PropertyId, setGa4PropertyId] = useState<string>('');
  const [savingGa4, setSavingGa4] = useState<boolean>(false);
  const [notice, setNotice] = useState<{ text: string; tone?: 'success' | 'error' | 'info' } | null>(null);

  const loadAll = async (windowDays: number = days) => {
    setLoading(true);
    try {
      const [sumRes, socRes, gbpRes, ga4Res, stgRes] = await Promise.allSettled([
        api.getAnalyticsSummary(windowDays),
        api.getSocialAnalytics(),
        api.getGooglePerformance(),
        api.getGa4Analytics(windowDays),
        api.getAutomationSettings(),
      ]);
      if (sumRes.status === 'fulfilled') setSummary(sumRes.value);
      if (socRes.status === 'fulfilled') setSocial(socRes.value);
      if (gbpRes.status === 'fulfilled') setGbpPerf(gbpRes.value);
      if (ga4Res.status === 'fulfilled') setGa4(ga4Res.value);
      if (stgRes.status === 'fulfilled' && stgRes.value?.ga4_property_id) {
        setGa4PropertyId(stgRes.value.ga4_property_id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll(days);
  }, [days]);

  const handleSaveGa4 = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGa4(true);
    try {
      await api.updateAutomationSettings({ ga4_property_id: ga4PropertyId.trim() });
      const freshGa4 = await api.getGa4Analytics(days);
      setGa4(freshGa4);
      setNotice({ text: 'Saved GA4 Property ID to backend configuration.', tone: 'success' });
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to save GA4 Property ID', tone: 'error' });
    } finally {
      setSavingGa4(false);
    }
  };

  // Acquisition source percentages covering ALL sources so sum is 100%
  const sourceEntries = useMemo(() => {
    const entries = Object.entries(summary?.sources || {}).map(([name, count]) => ({
      name,
      count: Number(count) || 0,
    }));
    const total = entries.reduce((acc, s) => acc + s.count, 0) || 1;
    return entries
      .sort((a, b) => b.count - a.count)
      .map((s) => ({
        ...s,
        pct: Math.round((s.count / total) * 1000) / 10,
      }));
  }, [summary]);

  const dailySeries: Array<{ date: string; events: number }> = summary?.daily_series || [];
  const maxDaily = Math.max(1, ...dailySeries.map((d) => d.events));

  const gbpMetrics = gbpPerf?.metrics || null;
  const totalGbpViews = gbpMetrics
    ? (gbpMetrics.search_impressions_mobile || 0) +
      (gbpMetrics.search_impressions_desktop || 0) +
      (gbpMetrics.maps_impressions_mobile || 0) +
      (gbpMetrics.maps_impressions_desktop || 0)
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-amber-400" />
            <span>Unified Analytics (Storefront, GA4, Social &amp; Google Maps)</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real PostgreSQL visitor events, per-video YouTube/IG/FB API statistics, GA4 Data API v1beta, and Google Maps telemetry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded-lg font-bold ${
                days === d ? 'bg-amber-500 text-slate-950' : 'bg-[#070b14] text-slate-300 border border-slate-700'
              }`}
            >
              {d}d
            </button>
          ))}
          <button
            onClick={() => loadAll(days)}
            disabled={loading}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-1"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-amber-400' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <NoticeBanner notice={notice} onDismiss={() => setNotice(null)} />

      {/* Storefront Neon Telemetry KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4">
          <div className="text-slate-400">Unique Visitors ({days}d)</div>
          <div className="text-2xl font-black text-white mt-1">{summary?.unique_visitors ?? 0}</div>
        </div>
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4">
          <div className="text-slate-400">Page Views</div>
          <div className="text-2xl font-black text-cyan-300 mt-1">{summary?.page_views ?? 0}</div>
        </div>
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4">
          <div className="text-slate-400">Catalogue Opens</div>
          <div className="text-2xl font-black text-amber-400 mt-1">{summary?.catalogue_opens ?? 0}</div>
        </div>
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4">
          <div className="text-slate-400">WhatsApp Clicks</div>
          <div className="text-2xl font-black text-emerald-400 mt-1">{summary?.whatsapp_clicks ?? 0}</div>
        </div>
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4">
          <div className="text-slate-400">Quote Cart Adds</div>
          <div className="text-2xl font-black text-purple-300 mt-1">{summary?.quote_adds ?? 0}</div>
        </div>
      </div>

      {/* Daily Trend SVG + Acquisition Channels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-400" /> Daily Storefront Event Activity ({days}d)
            </h2>
            <span className="font-mono text-slate-400">{summary?.total_events ?? 0} total events</span>
          </div>

          {dailySeries.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              No storefront visitor telemetry events recorded in this window yet.
            </div>
          ) : (
            <div className="bg-[#070b14] border border-slate-800 rounded-xl p-4">
              <svg viewBox={`0 0 ${Math.max(dailySeries.length * 28, 280)} 110`} className="w-full h-36 overflow-visible">
                {dailySeries.map((pt, idx) => {
                  const barH = Math.max(4, Math.round((pt.events / maxDaily) * 80));
                  const x = idx * 28 + 6;
                  const y = 90 - barH;
                  return (
                    <g key={pt.date}>
                      <rect x={x} y={y} width={18} height={barH} rx={3} fill="#f59e0b" opacity={0.85} />
                      <title>{`${pt.date}: ${pt.events} events`}</title>
                    </g>
                  );
                })}
              </svg>
              <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                <span>{dailySeries[0]?.date}</span>
                <span>{dailySeries[dailySeries.length - 1]?.date}</span>
              </div>
            </div>
          )}

          {/* Top Products */}
          {summary?.top_products?.length > 0 && (
            <div className="pt-2 space-y-1.5">
              <div className="font-semibold text-slate-300">Top Viewed / Quoted Products</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {summary.top_products.map((p: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between px-3 py-1.5 rounded bg-[#070b14] border border-slate-800">
                    <span className="text-slate-200 truncate">{p.name}</span>
                    <span className="font-mono text-amber-300 font-bold ml-2">{p.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-4 text-xs">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-400" /> Acquisition Sources (100% Share)
          </h2>
          {sourceEntries.length === 0 ? (
            <div className="py-10 text-center text-slate-500">No source attribution data recorded yet.</div>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {sourceEntries.map((src) => (
                <div key={src.name} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-200 font-medium truncate">{src.name}</span>
                    <span className="font-mono text-amber-300">
                      {src.count} ({src.pct}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#070b14] rounded-full overflow-hidden">
                    <div className="h-full bg-cyan-400 rounded-full" style={{ width: `${Math.min(100, src.pct)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Recent Events Feed */}
          {summary?.recent_events?.length > 0 && (
            <div className="pt-2 border-t border-slate-800 space-y-1.5">
              <div className="font-semibold text-slate-400">Latest Storefront Events</div>
              <div className="max-h-36 overflow-y-auto space-y-1">
                {summary.recent_events.slice(0, 8).map((ev: any) => (
                  <div key={ev.id} className="flex items-center justify-between text-[11px] bg-[#070b14] px-2.5 py-1 rounded">
                    <span className="font-mono text-cyan-300">{ev.event_type}</span>
                    <span className="text-slate-400 truncate mx-2">{ev.product_name || ev.path}</span>
                    <span className="text-slate-500 font-mono text-[10px]">
                      {ev.created_at ? new Date(ev.created_at).toLocaleTimeString('en-IN') : ''}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Social Video Telemetry (YT + IG + FB) */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Video className="w-4 h-4 text-red-400" /> Live Social Video Performance (YouTube, Instagram Reels &amp; Facebook)
          </h2>
          {social?.summary && (
            <div className="flex flex-wrap gap-2 font-mono text-[11px]">
              <span className="px-2 py-0.5 rounded bg-[#070b14] border border-slate-800 text-red-300">YT Views: {social.summary.youtube_views}</span>
              <span className="px-2 py-0.5 rounded bg-[#070b14] border border-slate-800 text-pink-300">IG Likes: {social.summary.instagram_likes}</span>
              <span className="px-2 py-0.5 rounded bg-[#070b14] border border-slate-800 text-blue-300">FB Views: {social.summary.facebook_views}</span>
            </div>
          )}
        </div>

        {!social?.videos?.length ? (
          <div className="py-8 text-center text-slate-500">
            No published YouTube Shorts, Instagram Reels, or Facebook Videos yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[#070b14] text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 px-3">Video Title</th>
                  <th className="py-2 px-3">YouTube</th>
                  <th className="py-2 px-3">Instagram</th>
                  <th className="py-2 px-3">Facebook</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {social.videos.map((v: any) => (
                  <tr key={v.id}>
                    <td className="py-2.5 px-3 font-semibold text-white">
                      {v.video_title}
                      <div className="text-[10px] text-slate-400">{v.product_name}</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-300">
                      {v.youtube ? `${v.youtube.views} views · ${v.youtube.likes} likes` : v.youtube_url ? 'Published' : '—'}
                      {v.youtube_url && (
                        <a href={v.youtube_url} target="_blank" rel="noreferrer" className="ml-1.5 inline text-cyan-400">
                          <ExternalLink className="w-3 h-3 inline" />
                        </a>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-300">
                      {v.instagram ? `${v.instagram.plays ?? '—'} plays · ${v.instagram.likes} likes` : v.ig_url ? 'Published' : '—'}
                      {v.ig_url && (
                        <a href={v.ig_url} target="_blank" rel="noreferrer" className="ml-1.5 inline text-pink-400">
                          <ExternalLink className="w-3 h-3 inline" />
                        </a>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-300">
                      {v.facebook ? `${v.facebook.views} views · ${v.facebook.likes} likes` : v.fb_url ? 'Published' : '—'}
                      {v.fb_url && (
                        <a href={v.fb_url} target="_blank" rel="noreferrer" className="ml-1.5 inline text-blue-400">
                          <ExternalLink className="w-3 h-3 inline" />
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* GA4 + Google Business Profile Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
        {/* GA4 Data API */}
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-amber-400" /> Google Analytics 4 Data API
            </h2>
            <StatusBadge status={ga4?.status || 'NOT_CONFIGURED'} />
          </div>

          <form onSubmit={handleSaveGa4} className="flex gap-2">
            <input
              value={ga4PropertyId}
              onChange={(e) => setGa4PropertyId(e.target.value)}
              placeholder="Numeric GA4 Property ID (e.g., 423198765)"
              className="flex-1 px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white font-mono"
            />
            <button
              type="submit"
              disabled={savingGa4}
              className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingGa4 ? 'Saving...' : 'Save ID'}</span>
            </button>
          </form>

          {ga4?.metrics ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800">
                <div className="text-slate-400">GA4 Sessions</div>
                <div className="text-lg font-bold text-white">{ga4.metrics.sessions}</div>
              </div>
              <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800">
                <div className="text-slate-400">GA4 Total Users</div>
                <div className="text-lg font-bold text-white">{ga4.metrics.users}</div>
              </div>
              <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800">
                <div className="text-slate-400">Page Views</div>
                <div className="text-lg font-bold text-white">{ga4.metrics.page_views}</div>
              </div>
              <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800">
                <div className="text-slate-400">Conversions</div>
                <div className="text-lg font-bold text-emerald-300">{ga4.metrics.conversions}</div>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800 text-slate-400">
              {ga4?.message || 'Enter your numeric GA4 Property ID and authorize analytics.readonly scope to stream GA4 reports.'}
            </div>
          )}
        </div>

        {/* Google Business Profile Maps Performance */}
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Navigation className="w-4 h-4 text-emerald-400" /> Google Maps &amp; Search Telemetry
            </h2>
            <StatusBadge status={gbpPerf?.status || 'NOT_CONNECTED'} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800">
              <div className="text-slate-400 flex items-center gap-1"><Eye className="w-3 h-3" /> Search &amp; Maps Views</div>
              <div className="text-lg font-bold text-white mt-0.5">{totalGbpViews !== null ? totalGbpViews.toLocaleString() : '—'}</div>
            </div>
            <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800">
              <div className="text-slate-400 flex items-center gap-1"><Phone className="w-3 h-3" /> Call Clicks</div>
              <div className="text-lg font-bold text-white mt-0.5">{gbpMetrics?.call_clicks ?? '—'}</div>
            </div>
            <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800">
              <div className="text-slate-400 flex items-center gap-1"><Navigation className="w-3 h-3" /> Direction Requests</div>
              <div className="text-lg font-bold text-white mt-0.5">{gbpMetrics?.direction_requests ?? '—'}</div>
            </div>
            <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800">
              <div className="text-slate-400 flex items-center gap-1"><Globe className="w-3 h-3" /> Website Clicks</div>
              <div className="text-lg font-bold text-white mt-0.5">{gbpMetrics?.website_clicks ?? '—'}</div>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800 text-slate-400">
            {gbpPerf?.notice || gbpPerf?.error_message || gbpPerf?.actionable_instruction || 'Real telemetry only — metrics show "—" when OAuth or Google Performance API quota approval is pending.'}
          </div>
        </div>
      </div>
    </div>
  );
};
