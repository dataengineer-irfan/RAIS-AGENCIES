import React, { useState } from 'react';
import { Bot, Send, Database, Trash2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { api } from '../../services/api';
import { NoticeBanner, StatusBadge } from './uiShared';

const QUICK_QUESTIONS = [
  'Which leads need follow-up today?',
  'Which cafes have shown interest?',
  'Which products generated the most enquiries?',
  'Which automations failed or need approval?',
  'Which reviews need responses?',
];

export const AIAssistantView: React.FC = () => {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [history, setHistory] = useState<any[]>([]);

  const ask = async (qText: string) => {
    if (!qText.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.askBusinessIntelligence(qText.trim());
      setHistory((prev) => [res, ...prev]);
      setQuestion('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to query business intelligence engine.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Bot className="w-5 h-5 text-amber-400" />
            <span>AI Business Analyst</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Queries live wholesale CRM leads, product enquiries, Google reviews, 100-SKU stock &amp; workflows with source records.
          </p>
        </div>
        {history.length > 0 && (
          <button
            onClick={() => setHistory([])}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-300 flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      <NoticeBanner
        notice={errorMsg ? { text: errorMsg, tone: 'error' } : null}
        onDismiss={() => setErrorMsg(null)}
      />

      <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          {QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => ask(q)}
              disabled={loading}
              className="px-3 py-1.5 rounded-lg bg-[#070b14] hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(question);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about leads, top enquired products, reviews, stock, or failed workflows..."
            className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#070b14] border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{loading ? 'Analyzing...' : 'Ask Analyst'}</span>
          </button>
        </form>
      </div>

      <div className="space-y-4">
        {history.map((item, idx) => (
          <div key={idx} className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-white">{item.question}</div>
              <div className="flex items-center gap-2">
                <StatusBadge
                  status={item.ai_status === 'SUCCESS' ? 'CONNECTED' : 'PAUSED'}
                  label={item.ai_status === 'SUCCESS' ? item.provider : `DB Rules (${item.ai_status || 'FALLBACK'})`}
                />
              </div>
            </div>

            {item.fallback_reason && (
              <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 text-amber-400" />
                <span>Gemini summary bypassed: {item.fallback_reason}. Showing verified database aggregation instead.</span>
              </div>
            )}

            <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">{item.answer}</p>

            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-slate-400">
              <Database className="w-3 h-3 text-emerald-400" />
              <span>Tables: {(item.sources || []).join(', ')}</span>
            </div>

            {Array.isArray(item.supporting_records) && item.supporting_records.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                {item.supporting_records.map((rec: any, rIdx: number) => (
                  <div key={rIdx} className="p-3 rounded-lg bg-[#070b14] border border-slate-800 text-xs flex items-start justify-between gap-2">
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-bold text-white truncate">
                        {rec.business_name || rec.customer_name || rec.product || rec.name || rec.author || rec.execution_uid || `Record #${rec.id}`}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {rec.location || rec.product_sku || rec.sku || rec.error || (rec.rating ? `${rec.rating}★ Google Review` : '')}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0 space-y-1">
                      <span className="block text-[9px] font-mono text-slate-500 uppercase">{rec.table}</span>
                      {rec.enquiry_count !== undefined ? (
                        <span className="inline-block px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-mono text-[10px] font-bold">
                          {rec.enquiry_count} enquiries
                        </span>
                      ) : rec.status ? (
                        <StatusBadge status={rec.status} />
                      ) : rec.in_stock !== undefined ? (
                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold ${rec.in_stock ? 'text-emerald-400' : 'text-rose-400'}`}>
                          <CheckCircle2 className="w-3 h-3" />
                          {rec.in_stock ? 'In Stock' : 'Out'}
                        </span>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
