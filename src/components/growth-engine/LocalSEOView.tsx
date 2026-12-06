import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  History,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { api, Competitor, KeywordTarget } from '../../services/api';
import { ConfirmDialog, ModalShell, NoticeBanner, StatusBadge } from './uiShared';

export const LocalSEOView: React.FC = () => {
  const [subTab, setSubTab] = useState<'keywords' | 'gsc' | 'competitors' | 'qna' | 'audit'>('keywords');
  const [notice, setNotice] = useState<{ text: string; tone?: 'success' | 'error' | 'info' } | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Keywords
  const [keywords, setKeywords] = useState<KeywordTarget[]>([]);
  const [newKeyword, setNewKeyword] = useState('');
  const [newIntent, setNewIntent] = useState('Commercial B2B');
  const [newRelevance, setNewRelevance] = useState(90);
  const [newLang, setNewLang] = useState('en');
  const [deleteKwTarget, setDeleteKwTarget] = useState<KeywordTarget | null>(null);

  // Search Console & Audit
  const [gscData, setGscData] = useState<any>(null);
  const [audit, setAudit] = useState<any>(null);

  // Competitors
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [checkingCompId, setCheckingCompId] = useState<number | null>(null);
  const [showCompModal, setShowCompModal] = useState<boolean>(false);
  const [editingComp, setEditingComp] = useState<Competitor | null>(null);
  const [compForm, setCompForm] = useState({
    competitor_name: '',
    location_area: 'Rayachoty',
    public_category: 'Wholesale Food Store',
    rating: '',
    review_count: '',
    website_url: '',
    notes: '',
  });
  const [deleteCompTarget, setDeleteCompTarget] = useState<Competitor | null>(null);
  const [historyComp, setHistoryComp] = useState<Competitor | null>(null);

  // DB-backed FAQ Q&A
  const [qnaList, setQnaList] = useState<any[]>([]);
  const [copiedQnaId, setCopiedQnaId] = useState<number | null>(null);
  const [showQnaModal, setShowQnaModal] = useState<boolean>(false);
  const [qnaForm, setQnaForm] = useState({
    question: '',
    answer: '',
    category: 'Commercial Food Products',
    target_keywords: 'frozen food wholesale rayachoty, mozzarella rayachoty',
  });
  const [deleteQnaTarget, setDeleteQnaTarget] = useState<any | null>(null);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [kwRes, compRes, qnaRes, auditRes, gscRes] = await Promise.allSettled([
        api.listKeywords(),
        api.listCompetitors(),
        api.getGoogleQnA(),
        api.getSeoAudit(),
        api.getSearchConsoleData(),
      ]);
      if (kwRes.status === 'fulfilled') setKeywords(kwRes.value || []);
      if (compRes.status === 'fulfilled') setCompetitors(compRes.value || []);
      if (qnaRes.status === 'fulfilled') setQnaList(qnaRes.value?.qna_list || []);
      if (auditRes.status === 'fulfilled') setAudit(auditRes.value);
      if (gscRes.status === 'fulfilled') setGscData(gscRes.value);
    } finally {
      setLoading(false);
    }
  };

  // Keyword handlers
  const handleAddKeyword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyword.trim()) return;
    try {
      const created = await api.createKeyword({
        keyword: newKeyword.trim(),
        intent: newIntent,
        relevance_score: Number(newRelevance) || 85,
        language: newLang,
      });
      setKeywords((prev) => [created, ...prev]);
      setNewKeyword('');
      setNotice({ text: `Added SEO target "${created.keyword}" to Neon Postgres.`, tone: 'success' });
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to add keyword', tone: 'error' });
    }
  };

  const handleConfirmDeleteKeyword = async () => {
    if (!deleteKwTarget) return;
    try {
      await api.deleteKeyword(deleteKwTarget.id);
      setKeywords((prev) => prev.filter((k) => k.id !== deleteKwTarget.id));
      setDeleteKwTarget(null);
      setNotice({ text: 'Keyword deleted.', tone: 'info' });
    } catch (err: any) {
      setNotice({ text: err?.message || 'Delete failed', tone: 'error' });
    }
  };

  // Competitor handlers
  const openCompCreate = () => {
    setEditingComp(null);
    setCompForm({
      competitor_name: '',
      location_area: 'Rayachoty',
      public_category: 'Wholesale Food Store',
      rating: '',
      review_count: '',
      website_url: '',
      notes: '',
    });
    setShowCompModal(true);
  };

  const openCompEdit = (c: Competitor) => {
    setEditingComp(c);
    setCompForm({
      competitor_name: c.competitor_name,
      location_area: c.location_area,
      public_category: c.public_category || '',
      rating: c.rating != null ? String(c.rating) : '',
      review_count: c.review_count != null ? String(c.review_count) : '',
      website_url: c.website_url || '',
      notes: c.notes || '',
    });
    setShowCompModal(true);
  };

  const handleSaveCompetitor = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      competitor_name: compForm.competitor_name.trim(),
      location_area: compForm.location_area.trim(),
      public_category: compForm.public_category.trim() || undefined,
      rating: compForm.rating ? parseFloat(compForm.rating) : undefined,
      review_count: compForm.review_count ? parseInt(compForm.review_count, 10) : 0,
      website_url: compForm.website_url.trim() || undefined,
      notes: compForm.notes.trim() || undefined,
    };
    try {
      if (editingComp) {
        const updated = await api.updateCompetitor(editingComp.id, payload);
        setCompetitors((prev) => prev.map((c) => (c.id === editingComp.id ? updated : c)));
        setNotice({ text: `Updated competitor "${updated.competitor_name}".`, tone: 'success' });
      } else {
        const created = await api.createCompetitor(payload);
        setCompetitors((prev) => [created, ...prev]);
        setNotice({ text: `Added competitor "${created.competitor_name}".`, tone: 'success' });
      }
      setShowCompModal(false);
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to save competitor', tone: 'error' });
    }
  };

  const handleCheckCompetitorSite = async (compId: number) => {
    setCheckingCompId(compId);
    try {
      await api.checkCompetitorSite(compId);
      const refreshed = await api.listCompetitors();
      setCompetitors(refreshed);
      setNotice({ text: 'Checked public website HTML & logged snapshot change history.', tone: 'success' });
    } catch (err: any) {
      setNotice({ text: err?.message || 'Public site check failed', tone: 'error' });
    } finally {
      setCheckingCompId(null);
    }
  };

  // FAQ Q&A handlers
  const handleAddQna = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createGoogleQnA({
        question: qnaForm.question.trim(),
        answer: qnaForm.answer.trim(),
        category: qnaForm.category.trim(),
        target_keywords: qnaForm.target_keywords.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setShowQnaModal(false);
      setQnaForm({ question: '', answer: '', category: 'Commercial Food Products', target_keywords: '' });
      const res = await api.getGoogleQnA();
      setQnaList(res.qna_list || []);
      setNotice({ text: 'Saved FAQ entry to Schema.org FAQPage database.', tone: 'success' });
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to save FAQ entry', tone: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Search className="w-5 h-5 text-amber-400" />
            <span>Local SEO, Search Console, FAQs &amp; Competitors</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Rayachoty keyword tracking, Search Console telemetry, verified Schema.org FAQ entries, and HTTP-monitored local traders.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-[#070b14] border border-slate-800 font-mono text-emerald-300">
            DB Readiness: {typeof audit?.completeness_score === 'number' ? `${audit.completeness_score}%` : '—'}
          </span>
          <button onClick={loadAll} className="p-2 rounded-lg bg-slate-800 text-slate-200 border border-slate-700">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <NoticeBanner notice={notice} onDismiss={() => setNotice(null)} />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'keywords', label: `Keywords (${keywords.length})` },
          { id: 'gsc', label: 'Search Console' },
          { id: 'competitors', label: `Competitors (${competitors.length})` },
          { id: 'qna', label: `Schema FAQs (${qnaList.length})` },
          { id: 'audit', label: 'Audit & Guidelines' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id as any)}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold ${
              subTab === t.id ? 'bg-amber-500 text-slate-950' : 'bg-[#0f172a] text-slate-300 border border-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ==================== TAB 1: KEYWORDS ==================== */}
      {subTab === 'keywords' && (
        <div className="space-y-4">
          <form onSubmit={handleAddKeyword} className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 text-xs items-end">
            <div className="md:col-span-5">
              <label className="text-slate-400 block mb-1">New Search Keyword</label>
              <input
                required
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                placeholder="e.g., frozen fries wholesale madanapalle"
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              />
            </div>
            <div className="md:col-span-3">
              <label className="text-slate-400 block mb-1">Intent</label>
              <input
                value={newIntent}
                onChange={(e) => setNewIntent(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-slate-400 block mb-1">Score (1-100)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={newRelevance}
                onChange={(e) => setNewRelevance(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              />
            </div>
            <div className="md:col-span-2">
              <button type="submit" className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center justify-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Add Keyword
              </button>
            </div>
          </form>

          <div className="bg-[#0f172a] border border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0a0f1d] text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Keyword</th>
                  <th className="py-3 px-4">Intent</th>
                  <th className="py-3 px-4">Language</th>
                  <th className="py-3 px-4 text-center">Relevance</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {keywords.map((kw) => (
                  <tr key={kw.id} className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-bold text-white">{kw.keyword}</td>
                    <td className="py-2.5 px-4 text-amber-300">{kw.intent}</td>
                    <td className="py-2.5 px-4 uppercase font-mono text-slate-400">{kw.language}</td>
                    <td className="py-2.5 px-4 text-center font-mono text-emerald-400 font-bold">{kw.relevance_score}/100</td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        onClick={() => setDeleteKwTarget(kw)}
                        className="p-1.5 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: SEARCH CONSOLE ==================== */}
      {subTab === 'gsc' && (
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-white">Google Search Console Query Performance (28d)</h2>
              <p className="text-slate-400 mt-0.5">{gscData?.site_url || 'https://dataengineer-irfan.github.io/RAIS-AGENCIES/'}</p>
            </div>
            <StatusBadge status={gscData?.status || 'UNAVAILABLE'} />
          </div>

          {gscData?.rows?.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[#070b14] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2 px-3">Search Query</th>
                    <th className="py-2 px-3 text-right">Clicks</th>
                    <th className="py-2 px-3 text-right">Impressions</th>
                    <th className="py-2 px-3 text-right">CTR</th>
                    <th className="py-2 px-3 text-right">Avg Position</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {gscData.rows.map((r: any, i: number) => (
                    <tr key={i}>
                      <td className="py-2 px-3 font-semibold text-white">{(r.keys || []).join(' ')}</td>
                      <td className="py-2 px-3 text-right font-mono text-emerald-300">{r.clicks}</td>
                      <td className="py-2 px-3 text-right font-mono text-cyan-300">{r.impressions}</td>
                      <td className="py-2 px-3 text-right font-mono text-amber-300">{((r.ctr || 0) * 100).toFixed(1)}%</td>
                      <td className="py-2 px-3 text-right font-mono text-slate-300">{Number(r.position || 0).toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-4 rounded-lg bg-[#070b14] border border-amber-500/30 text-amber-200">
              {gscData?.message || 'Grant Search Console readonly scope in OAuth & Profile tab to stream live search impressions.'}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: COMPETITORS ==================== */}
      {subTab === 'competitors' && (
        <div className="space-y-4">
          <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
            <span className="text-slate-300">
              Manually observed regional wholesale suppliers + HTTP public website monitoring.
            </span>
            <button
              onClick={openCompCreate}
              className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Add Competitor
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {competitors.map((comp) => (
              <div key={comp.id} className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-3 text-xs">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white">{comp.competitor_name}</h3>
                      <div className="text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3" /> {comp.location_area}
                      </div>
                    </div>
                    <StatusBadge status={comp.verified_status} />
                  </div>

                  <div className="p-2.5 rounded-lg bg-[#070b14] border border-slate-800 space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Category</span>
                      <span className="text-slate-200">{comp.public_category || '-'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Maps Rating</span>
                      <span className="text-amber-400 font-bold flex items-center gap-1">
                        <Star className="w-3 h-3 fill-amber-400" />
                        {comp.rating ?? '—'} ({comp.review_count ?? 0})
                      </span>
                    </div>
                  </div>

                  {comp.public_offers && (
                    <div className="p-2 rounded bg-cyan-500/10 border border-cyan-500/20 text-[11px] text-cyan-200">
                      <strong>Observed Title/Meta:</strong> {comp.public_offers}
                    </div>
                  )}
                  {comp.notes && <p className="text-[11px] text-slate-400 italic">{comp.notes}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
                  {comp.website_url && (
                    <button
                      onClick={() => handleCheckCompetitorSite(comp.id)}
                      disabled={checkingCompId === comp.id}
                      className="px-2.5 py-1 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-semibold"
                    >
                      {checkingCompId === comp.id ? 'Checking...' : 'Check Site'}
                    </button>
                  )}
                  {comp.change_history_json && (
                    <button
                      onClick={() => setHistoryComp(comp)}
                      className="px-2.5 py-1 rounded bg-slate-800 text-slate-200 flex items-center gap-1"
                    >
                      <History className="w-3 h-3" /> History
                    </button>
                  )}
                  <a
                    href={`https://www.google.com/maps/search/${encodeURIComponent(`${comp.competitor_name} ${comp.location_area}`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-amber-400 hover:underline flex items-center gap-1"
                  >
                    Maps <ExternalLink className="w-3 h-3" />
                  </a>
                  <div className="ml-auto flex gap-1">
                    <button onClick={() => openCompEdit(comp)} className="p-1.5 rounded bg-slate-800 text-amber-300">
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDeleteCompTarget(comp)} className="p-1.5 rounded bg-rose-500/15 text-rose-300">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: WEBSITE SCHEMA FAQ ==================== */}
      {subTab === 'qna' && (
        <div className="space-y-4">
          <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
            <span className="text-slate-300">
              Persisted in Neon Postgres and served as <code>Schema.org FAQPage</code>. (Not synced to Google Maps Q&amp;A API automatically.)
            </span>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  await api.seedGoogleQnA();
                  const res = await api.getGoogleQnA();
                  setQnaList(res.qna_list || []);
                  setNotice({ text: 'Verified FAQ entries synced.', tone: 'success' });
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 font-semibold"
              >
                Ensure Default FAQs
              </button>
              <button
                onClick={() => setShowQnaModal(true)}
                className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add FAQ
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {qnaList.map((q) => (
              <div key={q.id} className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-mono text-[10px] font-bold">
                    {q.category}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(`Q: ${q.question}\nA: ${q.answer}`);
                        setCopiedQnaId(q.id);
                        setTimeout(() => setCopiedQnaId(null), 2000);
                      }}
                      className="px-2 py-1 rounded bg-slate-800 text-slate-200 flex items-center gap-1"
                    >
                      {copiedQnaId === q.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedQnaId === q.id ? 'Copied' : 'Copy'}</span>
                    </button>
                    <button
                      onClick={() => setDeleteQnaTarget(q)}
                      className="p-1.5 rounded bg-rose-500/15 text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="font-bold text-white text-sm">Q: {q.question}</div>
                <div className="p-3 rounded-lg bg-[#070b14] border border-slate-800 text-slate-300">A: {q.answer}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 5: AUDIT & GUIDELINES ==================== */}
      {subTab === 'audit' && (
        <div className="space-y-5">
          <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-amber-400" /> GBP Readiness &amp; Completeness Checks
              </h2>
              <span className="text-xl font-black text-emerald-400">
                {typeof audit?.completeness_score === 'number' ? `${audit.completeness_score}%` : '—'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {(audit?.audit_items || []).map((it: any, idx: number) => (
                <div key={idx} className="p-3 rounded-lg bg-[#070b14] border border-slate-800 flex items-start gap-2.5">
                  {it.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-bold text-white">{it.check}</div>
                    <div className="text-slate-400">Impact: {it.impact}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-2">
              <h3 className="text-sm font-bold text-emerald-400">Documented Local Ranking Factors</h3>
              <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                <li>Strict canonical NAP: <code>RAIS Agencies</code> · <code>9347453135</code> · Sundupalli Road, Rayachoty.</li>
                <li>Primary Category: <code>Wholesale food store</code>.</li>
                <li>Authentic buyer reviews mentioning core B2B product categories.</li>
              </ul>
            </div>
            <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-2">
              <h3 className="text-sm font-bold text-rose-400">Disproven Myths We Never Automate</h3>
              <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                <li>EXIF geotagging (Google strips upload metadata).</li>
                <li>Keyword-stuffed business titles or fake/incentivized reviews.</li>
                <li>Publicly leaking unconfirmed wholesale per-kg prices in social posts.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: COMPETITOR ADD / EDIT ==================== */}
      <ModalShell
        isOpen={showCompModal}
        onClose={() => setShowCompModal(false)}
        title={editingComp ? `Edit Competitor: ${editingComp.competitor_name}` : 'Add Local Competitor'}
      >
        <form onSubmit={handleSaveCompetitor} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              required
              value={compForm.competitor_name}
              onChange={(e) => setCompForm({ ...compForm, competitor_name: e.target.value })}
              placeholder="Business Name *"
              className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
            <input
              required
              value={compForm.location_area}
              onChange={(e) => setCompForm({ ...compForm, location_area: e.target.value })}
              placeholder="Location Area *"
              className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
            <input
              value={compForm.public_category}
              onChange={(e) => setCompForm({ ...compForm, public_category: e.target.value })}
              placeholder="Category"
              className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
            <input
              type="url"
              value={compForm.website_url}
              onChange={(e) => setCompForm({ ...compForm, website_url: e.target.value })}
              placeholder="https://competitor-site.com"
              className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
            <input
              type="number"
              step="0.1"
              min={1}
              max={5}
              value={compForm.rating}
              onChange={(e) => setCompForm({ ...compForm, rating: e.target.value })}
              placeholder="Observed Rating (1-5)"
              className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
            <input
              type="number"
              min={0}
              value={compForm.review_count}
              onChange={(e) => setCompForm({ ...compForm, review_count: e.target.value })}
              placeholder="Review Count"
              className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
          </div>
          <textarea
            rows={2}
            value={compForm.notes}
            onChange={(e) => setCompForm({ ...compForm, notes: e.target.value })}
            placeholder="Field notes..."
            className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCompModal(false)} className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold">Save</button>
          </div>
        </form>
      </ModalShell>

      {/* ==================== MODAL: COMPETITOR CHANGE HISTORY ==================== */}
      <ModalShell
        isOpen={Boolean(historyComp)}
        onClose={() => setHistoryComp(null)}
        title={`Site Check History: ${historyComp?.competitor_name || ''}`}
      >
        <div className="space-y-2 text-xs">
          {(() => {
            try {
              const items = JSON.parse(historyComp?.change_history_json || '[]');
              if (!Array.isArray(items) || items.length === 0) return <div className="text-slate-400">No snapshots recorded yet.</div>;
              return items.map((snap: any, i: number) => (
                <div key={i} className="p-3 rounded-lg bg-[#070b14] border border-slate-800 font-mono text-[11px] space-y-1">
                  <div className="text-amber-300">{snap.checked_at || 'Snapshot'}</div>
                  <div className="text-slate-300">Title: {snap.title || '-'}</div>
                  <div className="text-slate-400">Status: HTTP {snap.status_code ?? '-'}</div>
                </div>
              ));
            } catch {
              return <pre className="text-slate-300">{historyComp?.change_history_json}</pre>;
            }
          })()}
        </div>
      </ModalShell>

      {/* ==================== MODAL: ADD FAQ ==================== */}
      <ModalShell isOpen={showQnaModal} onClose={() => setShowQnaModal(false)} title="Add Verified Website FAQ">
        <form onSubmit={handleAddQna} className="space-y-3 text-xs">
          <input
            required
            value={qnaForm.question}
            onChange={(e) => setQnaForm({ ...qnaForm, question: e.target.value })}
            placeholder="Customer question..."
            className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
          />
          <textarea
            required
            rows={3}
            value={qnaForm.answer}
            onChange={(e) => setQnaForm({ ...qnaForm, answer: e.target.value })}
            placeholder="Verified depot answer (never fabricate pricing)..."
            className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              value={qnaForm.category}
              onChange={(e) => setQnaForm({ ...qnaForm, category: e.target.value })}
              placeholder="Category"
              className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
            <input
              value={qnaForm.target_keywords}
              onChange={(e) => setQnaForm({ ...qnaForm, target_keywords: e.target.value })}
              placeholder="Comma-separated target keywords"
              className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowQnaModal(false)} className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold">Save FAQ</button>
          </div>
        </form>
      </ModalShell>

      <ConfirmDialog
        isOpen={Boolean(deleteKwTarget)}
        title="Delete Keyword"
        message={`Stop tracking "${deleteKwTarget?.keyword}"?`}
        confirmLabel="Delete Keyword"
        onCancel={() => setDeleteKwTarget(null)}
        onConfirm={handleConfirmDeleteKeyword}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteCompTarget)}
        title="Remove Competitor"
        message={`Delete "${deleteCompTarget?.competitor_name}" from Competitor Intelligence?`}
        confirmLabel="Remove"
        onCancel={() => setDeleteCompTarget(null)}
        onConfirm={async () => {
          if (!deleteCompTarget) return;
          await api.deleteCompetitor(deleteCompTarget.id);
          setCompetitors((prev) => prev.filter((c) => c.id !== deleteCompTarget.id));
          setDeleteCompTarget(null);
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteQnaTarget)}
        title="Delete FAQ Entry"
        message={`Delete FAQ "${deleteQnaTarget?.question}" from Schema.org FAQPage?`}
        confirmLabel="Delete FAQ"
        onCancel={() => setDeleteQnaTarget(null)}
        onConfirm={async () => {
          if (!deleteQnaTarget) return;
          await api.deleteGoogleQnA(deleteQnaTarget.id);
          setQnaList((prev) => prev.filter((q) => q.id !== deleteQnaTarget.id));
          setDeleteQnaTarget(null);
        }}
      />
    </div>
  );
};
