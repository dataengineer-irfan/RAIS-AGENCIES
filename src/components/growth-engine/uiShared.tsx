import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, X } from 'lucide-react';

export const StatusBadge: React.FC<{ status?: string | null; label?: string }> = ({ status, label }) => {
  const s = (status || '').toUpperCase();
  const display = label || (status || 'UNKNOWN').replace(/_/g, ' ');
  const cls =
    ['CONNECTED', 'LIVE', 'PUBLISHED', 'SUCCEEDED', 'APPROVED', 'OK', 'CONVERTED', 'VERIFIED'].includes(s)
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : ['FAILED', 'ERROR', 'TOKEN_INVALID', 'API_ERROR', 'HALTED', 'LOST', 'REJECTED', 'UNAVAILABLE'].includes(s)
      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
      : ['QUEUED', 'RUNNING', 'PUBLISHING', 'SCHEDULED', 'IN_PROGRESS'].includes(s)
      ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
      : ['AWAITING_APPROVAL', 'PENDING', 'PERMISSION_MISSING', 'PAUSED', 'QUOTED', 'NEW', 'IDLE'].includes(s)
      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
      : 'bg-slate-800 text-slate-300 border-slate-700';

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${cls}`}>
      {display}
    </span>
  );
};

export const NoticeBanner: React.FC<{
  notice: { text: string; tone?: 'success' | 'error' | 'info' } | null;
  onDismiss?: () => void;
}> = ({ notice, onDismiss }) => {
  if (!notice) return null;
  const tone = notice.tone || (notice.text.toLowerCase().includes('fail') || notice.text.toLowerCase().includes('error') ? 'error' : 'info');
  const style =
    tone === 'error'
      ? 'bg-rose-500/15 border-rose-500/35 text-rose-200'
      : tone === 'success'
      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
      : 'bg-amber-500/15 border-amber-500/35 text-amber-200';
  const Icon = tone === 'error' ? AlertCircle : tone === 'success' ? CheckCircle2 : AlertTriangle;

  return (
    <div className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${style}`}>
      <div className="flex items-start gap-2.5">
        <Icon className="w-4 h-4 flex-shrink-0 mt-0.5" />
        <span className="leading-relaxed">{notice.text}</span>
      </div>
      {onDismiss && (
        <button onClick={onDismiss} className="p-1 rounded hover:bg-white/10 transition-colors" aria-label="Dismiss">
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};

export const ModalShell: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ isOpen, onClose, title, subtitle, maxWidth = 'max-w-2xl', children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm" onClick={onClose}>
      <div
        className={`w-full ${maxWidth} bg-[#0f172a] border border-slate-700 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3 bg-[#0a0f1d]">
          <div>
            <h3 className="text-sm font-bold text-white">{title}</h3>
            {subtitle && <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ isOpen, title, message, confirmLabel = 'Confirm', danger = true, loading = false, onConfirm, onCancel }) => {
  if (!isOpen) return null;
  return (
    <ModalShell isOpen={isOpen} onClose={onCancel} title={title} maxWidth="max-w-md">
      <div className="space-y-4">
        <p className="text-xs text-slate-300 leading-relaxed">{message}</p>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-xs font-bold ${
              danger ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
            } disabled:opacity-50`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
