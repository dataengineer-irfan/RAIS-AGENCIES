import React, { useEffect, useState } from 'react';
import {
  Activity, CheckCircle2, Clock, Pause, Play, RefreshCw,
  RotateCcw, ShieldCheck, XCircle, Eye, AlertTriangle, Plus, Pencil, Trash2, ArrowUp, ArrowDown
} from 'lucide-react';
import { api } from '../../services/api';
import { ConfirmDialog, ModalShell, NoticeBanner, StatusBadge } from './uiShared';

const FRIENDLY_TRIGGERS: Record<string, string> = {
  new_lead: 'New B2B Lead Captured',
  new_customer: 'Buyer Marked Converted',
  new_product: 'New SKU Added',
  stock_arrival: 'SKU Restocked',
  new_enquiry: 'New Customer Enquiry',
  new_review: 'New Google Review Synced',
  new_media_upload: 'New Media Photo Uploaded',
  campaign_approval: 'Campaign Approved',
  publishing_completion: 'Post Published',
  publishing_failure: 'Publishing Failed',
  customer_inactivity: 'CRM Contact Idle > 14 Days (No Interaction)',
  scheduled_time: 'One-Time Scheduled Run',
  daily_schedule: 'Daily Auto Schedule',
  weekly_schedule: 'Weekly Audit Schedule',
  manual_execution: 'Manual Test / Trigger',
};

const renderFormattedOutput = (obj: any) => {
  if (!obj || typeof obj !== 'object') return <span className="text-slate-400">—</span>;
  const entries = Object.entries(obj);
  if (entries.length === 0) return <span className="text-slate-500">No output data</span>;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
      {entries.map(([k, v]) => (
        <div key={k} className="px-2.5 py-1.5 rounded bg-slate-900/90 border border-slate-800/80 text-[11px]">
          <span className="text-slate-400 font-mono mr-1.5">{k.replace(/_/g, ' ')}:</span>
          <span className="text-slate-200 break-words">
            {typeof v === 'object' ? JSON.stringify(v) : String(v)}
          </span>
        </div>
      ))}
    </div>
  );
};

export const WorkflowsCenterView: React.FC<{ onStatsChange?: () => void }> = ({ onStatsChange }) => {
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [executions, setExecutions] = useState<any[]>([]);
  const [approvals, setApprovals] = useState<any[]>([]);
  const [triggersMeta, setTriggersMeta] = useState<{ triggers: string[]; actions: any[] }>({ triggers: [], actions: [] });
  const [selectedExec, setSelectedExec] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ text: string; tone?: 'success' | 'error' | 'info' } | null>(null);

  // Builder Modal state (Create / Edit)
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingWfId, setEditingWfId] = useState<number | null>(null);
  const [wfName, setWfName] = useState('');
  const [wfSlug, setWfSlug] = useState('');
  const [wfDesc, setWfDesc] = useState('');
  const [wfTrigger, setWfTrigger] = useState('new_lead');
  const [wfCron, setWfCron] = useState('');
  const [wfApprovalRequired, setWfApprovalRequired] = useState(true);
  const [wfConditions, setWfConditions] = useState<Array<{ field: string; operator: string; value: string }>>([]);
  const [wfActions, setWfActions] = useState<Array<{ type: string; name: string; hours?: number }>>([
    { type: 'score_lead', name: 'Score & Segment Lead' },
    { type: 'prepare_whatsapp_draft', name: 'Prepare WhatsApp Draft' },
  ]);
  const [savingWf, setSavingWf] = useState(false);

  // Confirm delete + sample payload run modal
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);
  const [runModalWf, setRunModalWf] = useState<any>(null);
  const [sampleLeadId, setSampleLeadId] = useState('');
  const [samplePhone, setSamplePhone] = useState('9347453135');
  const [sampleBiz, setSampleBiz] = useState('Rayachoty Test Cafe');
  const [sampleProduct, setSampleProduct] = useState('Milky Mist Diced Mozzarella 2kg');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [w, e, a, meta] = await Promise.all([
        api.listWorkflows(),
        api.listExecutions(40),
        api.listApprovals('PENDING'),
        api.getWorkflowTriggersMeta().catch(() => ({ triggers: [], actions: [] })),
      ]);
      setWorkflows(w);
      setExecutions(e);
      setApprovals(a);
      setTriggersMeta({ triggers: meta?.triggers || [], actions: meta?.actions || [] });
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to load workflows from backend.', tone: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const flash = (text: string, tone: 'success' | 'error' | 'info' = 'info') => {
    setNotice({ text, tone });
    if (onStatsChange) onStatsChange();
  };

  const openCreateModal = () => {
    setEditingWfId(null);
    setWfName('');
    setWfSlug('');
    setWfDesc('');
    setWfTrigger('new_lead');
    setWfCron('');
    setWfApprovalRequired(true);
    setWfConditions([]);
    setWfActions([
      { type: 'score_lead', name: 'Score & Segment Lead' },
      { type: 'prepare_whatsapp_draft', name: 'Prepare WhatsApp Draft' },
    ]);
    setBuilderOpen(true);
  };

  const openEditModal = (wf: any) => {
    setEditingWfId(wf.id);
    setWfName(wf.name || '');
    setWfSlug(wf.slug || '');
    setWfDesc(wf.description || '');
    setWfTrigger(wf.trigger_type || 'manual_execution');
    setWfCron(wf.schedule_cron || '');
    setWfApprovalRequired(Boolean(wf.approval_required));
    setWfConditions(Array.isArray(wf.conditions) ? wf.conditions.map((c: any) => ({ ...c })) : []);
    setWfActions(Array.isArray(wf.actions) ? wf.actions.map((a: any) => ({ ...a })) : []);
    setBuilderOpen(true);
  };

  const handleSaveWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wfName.trim() || wfActions.length === 0) return;
    setSavingWf(true);
    try {
      const slugVal = (wfSlug || wfName).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const cleanConditions = wfConditions.map((c) => ({
        field: c.field.trim(),
        operator: c.operator,
        value: c.value,
      }));
      if (editingWfId) {
        await api.updateWorkflow(editingWfId, {
          name: wfName.trim(),
          description: wfDesc.trim() || null,
          trigger_type: wfTrigger,
          conditions: cleanConditions,
          actions: wfActions,
          approval_required: wfApprovalRequired,
          schedule_cron: wfCron.trim() || null,
        });
        flash(`Workflow "${wfName.trim()}" updated.`, 'success');
      } else {
        await api.createWorkflow({
          slug: slugVal,
          name: wfName.trim(),
          description: wfDesc.trim() || null,
          trigger_type: wfTrigger,
          conditions: cleanConditions,
          actions: wfActions,
          approval_required: wfApprovalRequired,
          schedule_cron: wfCron.trim() || null,
        });
        flash(`Workflow "${wfName.trim()}" created and active.`, 'success');
      }
      setBuilderOpen(false);
      await loadAll();
    } catch (err: any) {
      flash(err?.message || 'Failed to save workflow.', 'error');
    } finally {
      setSavingWf(false);
    }
  };

  const handleRunWithSample = async (wf: any, customPayload: Record<string, any>) => {
    try {
      const ex = await api.runWorkflow(wf.id, customPayload);
      flash(`Workflow executed (${ex.status}) — Run ${ex.execution_uid.slice(0, 10)}`, ex.status === 'FAILED' ? 'error' : 'success');
      setRunModalWf(null);
      await loadAll();
    } catch (err: any) {
      flash(err?.message || 'Workflow execution failed.', 'error');
    }
  };

  const handleTogglePause = async (wf: any) => {
    try {
      if (wf.is_paused) {
        await api.resumeWorkflow(wf.id);
        flash(`Resumed workflow "${wf.name}".`, 'success');
      } else {
        await api.pauseWorkflow(wf.id);
        flash(`Paused workflow "${wf.name}".`, 'info');
      }
      await loadAll();
    } catch (err: any) {
      flash(err?.message || 'Failed to update workflow status.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteWorkflow(deleteTarget.id);
      flash(`Deleted workflow "${deleteTarget.name}".`, 'info');
      setDeleteTarget(null);
      await loadAll();
    } catch (err: any) {
      flash(err?.message || 'Failed to delete workflow.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleRetry = async (exId: number) => {
    try {
      await api.retryExecution(exId);
      flash('Execution retried successfully.', 'success');
      await loadAll();
    } catch (err: any) {
      flash(`Retry failed: ${err?.message}`, 'error');
    }
  };

  const handleCancel = async (exId: number) => {
    try {
      await api.cancelExecution(exId);
      flash('Execution cancelled.', 'info');
      await loadAll();
    } catch (err: any) {
      flash(err?.message || 'Failed to cancel execution.', 'error');
    }
  };

  const handleApprove = async (apId: number) => {
    try {
      await api.approveWorkflowStep(apId, 'Approved via Workflows & Rules');
      flash('Approval granted and workflow resumed.', 'success');
      await loadAll();
    } catch (err: any) {
      flash(err?.message || 'Failed to approve workflow step.', 'error');
    }
  };

  const handleReject = async (apId: number) => {
    try {
      await api.rejectWorkflowStep(apId, 'Rejected via Workflows & Rules');
      flash('Approval rejected and execution cancelled.', 'info');
      await loadAll();
    } catch (err: any) {
      flash(err?.message || 'Failed to reject workflow step.', 'error');
    }
  };

  const handleViewDetails = async (exId: number) => {
    try {
      const detail = await api.getExecutionDetail(exId);
      setSelectedExec(detail);
    } catch (err: any) {
      flash(err?.message || 'Failed to fetch execution trace.', 'error');
    }
  };

  const moveAction = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= wfActions.length) return;
    const copy = [...wfActions];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    setWfActions(copy);
  };

  const activeCount = workflows.filter((w) => w.is_active && !w.is_paused).length;
  const pausedCount = workflows.filter((w) => w.is_paused).length;
  const succeededCount = executions.filter((e) => e.status === 'SUCCEEDED').length;
  const failedCount = executions.filter((e) => e.status === 'FAILED').length;

  return (
    <div className="space-y-6">
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-amber-400" />
            <span>Workflows &amp; Automation Rules</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Automated Trigger → Condition → Action pipelines with human approval gates, retries &amp; scheduled audits.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={openCreateModal}
            className="px-3.5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg text-xs font-bold flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Workflow</span>
          </button>
          <button
            onClick={async () => {
              try {
                const res = await api.triggerSchedulerTick();
                flash(`Scheduler run complete: ${res.executed_count} executed, ${res.recovered_stale} recovered.`, 'success');
                await loadAll();
              } catch (err: any) {
                flash(err?.message || 'Scheduler run failed.', 'error');
              }
            }}
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold flex items-center gap-1.5"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Process Due Schedules</span>
          </button>
          <button
            onClick={loadAll}
            disabled={loading}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-amber-400' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <NoticeBanner notice={notice} onDismiss={() => setNotice(null)} />

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4">
          <div className="text-[11px] text-slate-400">Active Rules</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">{activeCount}</div>
        </div>
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4">
          <div className="text-[11px] text-slate-400">Paused Rules</div>
          <div className="text-2xl font-bold text-amber-400 mt-1">{pausedCount}</div>
        </div>
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4">
          <div className="text-[11px] text-slate-400">Completed Runs</div>
          <div className="text-2xl font-bold text-cyan-400 mt-1">{succeededCount}</div>
        </div>
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4">
          <div className="text-[11px] text-slate-400">Failed Runs</div>
          <div className="text-2xl font-bold text-rose-400 mt-1">{failedCount}</div>
        </div>
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4">
          <div className="text-[11px] text-slate-400">Pending Approvals</div>
          <div className="text-2xl font-bold text-purple-400 mt-1">{approvals.length}</div>
        </div>
      </div>

      {/* Pending Approvals Queue */}
      {approvals.length > 0 && (
        <div className="bg-[#0f172a] border border-purple-500/30 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-purple-400" />
            <span>Pending Human Approvals ({approvals.length})</span>
          </h2>
          <div className="space-y-2.5">
            {approvals.map((ap) => (
              <div key={ap.id} className="p-3.5 rounded-lg bg-[#070b14] border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-white">{ap.title}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{ap.description}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleApprove(ap.id)}
                    className="px-3 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>
                  <button
                    onClick={() => handleReject(ap.id)}
                    className="px-3 py-1.5 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 font-bold text-xs flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Workflows List */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Automation Rules ({workflows.length})</h2>
        </div>
        <div className="divide-y divide-slate-800/70">
          {workflows.map((wf) => (
            <div key={wf.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold text-white">{wf.name}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700">
                    {FRIENDLY_TRIGGERS[wf.trigger_type] || wf.trigger_type}
                  </span>
                  <StatusBadge status={wf.is_paused ? 'PAUSED' : 'CONNECTED'} label={wf.is_paused ? 'Paused' : 'Active'} />
                  {wf.approval_required && <StatusBadge status="AWAITING_APPROVAL" label="Approval Gate" />}
                </div>
                <p className="text-xs text-slate-400">{wf.description}</p>
                <div className="text-[11px] text-slate-500 font-mono">
                  {wf.actions?.length || 0} steps · Last run: {wf.last_run_at ? new Date(wf.last_run_at).toLocaleString() : 'Never'}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => setRunModalWf(wf)}
                  disabled={wf.is_paused}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-xs flex items-center gap-1"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Test / Run</span>
                </button>
                <button
                  onClick={() => handleTogglePause(wf)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold flex items-center gap-1"
                >
                  {wf.is_paused ? <Play className="w-3.5 h-3.5 text-emerald-400" /> : <Pause className="w-3.5 h-3.5 text-amber-400" />}
                  <span>{wf.is_paused ? 'Resume' : 'Pause'}</span>
                </button>
                <button
                  onClick={() => openEditModal(wf)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-xs flex items-center gap-1"
                  title="Edit rule"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => setDeleteTarget(wf)}
                  className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs"
                  title="Delete rule"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Execution History */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-800">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-400" />
            <span>Execution History</span>
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0a0f1d] text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-4">Run Time</th>
                <th className="py-2.5 px-4">Workflow</th>
                <th className="py-2.5 px-4">Trigger</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Attempts</th>
                <th className="py-2.5 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {executions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">No workflow executions recorded yet.</td>
                </tr>
              ) : (
                executions.map((ex) => (
                  <tr key={ex.id} className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      {ex.created_at ? new Date(ex.created_at).toLocaleString() : ex.execution_uid.slice(0, 10)}
                    </td>
                    <td className="py-2.5 px-4 text-white font-semibold">{ex.workflow_name || `Workflow #${ex.workflow_id}`}</td>
                    <td className="py-2.5 px-4 text-[11px] text-cyan-300">{FRIENDLY_TRIGGERS[ex.trigger_type] || ex.trigger_type}</td>
                    <td className="py-2.5 px-4">
                      <StatusBadge status={ex.status} />
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-400">{ex.attempt_count}/{ex.max_attempts}</td>
                    <td className="py-2.5 px-4 flex items-center gap-1.5">
                      <button
                        onClick={() => handleViewDetails(ex.id)}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Inspect</span>
                      </button>
                      {ex.status === 'FAILED' && (
                        <button
                          onClick={() => handleRetry(ex.id)}
                          className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[11px] flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Retry</span>
                        </button>
                      )}
                      {(ex.status === 'RUNNING' || ex.status === 'AWAITING_APPROVAL') && (
                        <button
                          onClick={() => handleCancel(ex.id)}
                          className="px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-[11px]"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Execution Trace Modal */}
      <ModalShell
        isOpen={Boolean(selectedExec)}
        onClose={() => setSelectedExec(null)}
        title={selectedExec ? `Run Details — ${selectedExec.workflow_name || selectedExec.execution_uid}` : ''}
        subtitle={selectedExec?.execution_uid}
      >
        {selectedExec && (
          <div className="space-y-3">
            {selectedExec.error_message && (
              <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{selectedExec.error_message}</span>
              </div>
            )}
            <div className="space-y-2.5">
              {(selectedExec.steps || []).map((st: any) => (
                <div key={st.id} className="p-3.5 rounded-xl bg-[#070b14] border border-slate-800 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">
                      Step {st.step_index + 1}: {st.step_name}
                    </span>
                    <StatusBadge status={st.status} />
                  </div>
                  {st.error_message && (
                    <div className="mt-1.5 text-[11px] text-rose-400">{st.error_message}</div>
                  )}
                  {renderFormattedOutput(st.output)}
                </div>
              ))}
            </div>
          </div>
        )}
      </ModalShell>

      {/* Run With Sample Payload Modal */}
      <ModalShell
        isOpen={Boolean(runModalWf)}
        onClose={() => setRunModalWf(null)}
        title={runModalWf ? `Run "${runModalWf.name}"` : ''}
        subtitle="Provide optional sample CRM context so lead scoring & draft steps execute realistically"
        maxWidth="max-w-lg"
      >
        {runModalWf && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleRunWithSample(runModalWf, {
                ...(sampleLeadId ? { lead_id: Number(sampleLeadId) } : {}),
                business_name: sampleBiz,
                phone: samplePhone,
                product_interest: sampleProduct,
              });
            }}
            className="space-y-3 text-xs"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Business Name</label>
                <input value={sampleBiz} onChange={(e) => setSampleBiz(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white" />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Phone</label>
                <input value={samplePhone} onChange={(e) => setSamplePhone(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white" />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Optional Lead ID</label>
                <input value={sampleLeadId} onChange={(e) => setSampleLeadId(e.target.value)} placeholder="Leave blank for general run" className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white" />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Product Interest / SKU</label>
                <input value={sampleProduct} onChange={(e) => setSampleProduct(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setRunModalWf(null)} className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 font-semibold">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5">
                <Play className="w-3.5 h-3.5" />
                <span>Execute Now</span>
              </button>
            </div>
          </form>
        )}
      </ModalShell>

      {/* Create / Edit Workflow Modal */}
      <ModalShell
        isOpen={builderOpen}
        onClose={() => setBuilderOpen(false)}
        title={editingWfId ? 'Edit Automation Rule' : 'Create Automation Rule'}
        subtitle="Trigger -> Conditions -> Ordered Action Steps -> Approval Gate"
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSaveWorkflow} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Rule Name *</label>
              <input
                required
                value={wfName}
                onChange={(e) => setWfName(e.target.value)}
                placeholder="e.g. Inactive Cafe Follow-Up"
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Unique Rule Slug (auto if blank)</label>
              <input
                disabled={Boolean(editingWfId)}
                value={wfSlug}
                onChange={(e) => setWfSlug(e.target.value)}
                placeholder="e.g. inactive-cafe-followup"
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white disabled:opacity-50 font-mono"
              />
            </div>
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Trigger Event *</label>
              <select
                value={wfTrigger}
                onChange={(e) => setWfTrigger(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              >
                {(triggersMeta.triggers.length ? triggersMeta.triggers : Object.keys(FRIENDLY_TRIGGERS)).map((t) => (
                  <option key={t} value={t}>
                    {FRIENDLY_TRIGGERS[t] || t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Cron Schedule (optional)</label>
              <input
                value={wfCron}
                onChange={(e) => setWfCron(e.target.value)}
                placeholder="e.g. 0 10 * * *"
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Description</label>
              <input
                value={wfDesc}
                onChange={(e) => setWfDesc(e.target.value)}
                placeholder="What this automation handles..."
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              />
            </div>
            <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={wfApprovalRequired}
                onChange={(e) => setWfApprovalRequired(e.target.checked)}
              />
              <span>Require Admin Approval Before Outbound Steps</span>
            </label>
          </div>

          {/* Conditions */}
          <div className="p-3.5 rounded-xl bg-[#070b14] border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-cyan-300 uppercase">Conditions ({wfConditions.length})</span>
              <button
                type="button"
                onClick={() => setWfConditions((prev) => [...prev, { field: 'business_type', operator: 'contains', value: 'Cafe' }])}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Add Condition
              </button>
            </div>
            {wfConditions.length === 0 ? (
              <div className="text-slate-500">Runs on every matching trigger event.</div>
            ) : (
              wfConditions.map((c, idx) => (
                <div key={idx} className="grid grid-cols-4 gap-2">
                  <input
                    value={c.field}
                    onChange={(e) => setWfConditions((prev) => prev.map((it, i) => (i === idx ? { ...it, field: e.target.value } : it)))}
                    placeholder="Payload field"
                    className="px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white"
                  />
                  <select
                    value={c.operator}
                    onChange={(e) => setWfConditions((prev) => prev.map((it, i) => (i === idx ? { ...it, operator: e.target.value } : it)))}
                    className="px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white"
                  >
                    <option value="equals">equals</option>
                    <option value="contains">contains</option>
                    <option value="exists">exists</option>
                    <option value="gt">greater than</option>
                    <option value="lt">less than</option>
                  </select>
                  <input
                    value={c.value}
                    onChange={(e) => setWfConditions((prev) => prev.map((it, i) => (i === idx ? { ...it, value: e.target.value } : it)))}
                    placeholder="Value"
                    className="px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setWfConditions((prev) => prev.filter((_, i) => i !== idx))}
                    className="px-2 py-1 rounded bg-rose-500/20 text-rose-300"
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Actions */}
          <div className="p-3.5 rounded-xl bg-[#070b14] border border-slate-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-amber-300 uppercase">Action Sequence ({wfActions.length})</span>
              <div className="flex flex-wrap gap-1.5">
                {triggersMeta.actions.map((act) => (
                  <button
                    key={act.type}
                    type="button"
                    onClick={() => setWfActions((prev) => [...prev, { type: act.type, name: act.label, ...(act.type === 'delay_wait' ? { hours: 24 } : {}) }])}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 border border-slate-700"
                  >
                    + {act.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              {wfActions.map((act, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-amber-400">#{idx + 1}</span>
                    <span className="font-bold text-white truncate">{act.name}</span>
                    {(act.type === 'delay_wait' || act.type === 'create_followup_task') && (
                      <input
                        type="number"
                        min={1}
                        max={720}
                        value={act.hours ?? 24}
                        onChange={(e) =>
                          setWfActions((prev) => prev.map((it, i) => (i === idx ? { ...it, hours: Number(e.target.value) } : it)))
                        }
                        className="w-16 px-2 py-0.5 rounded bg-[#070b14] border border-slate-700 text-white text-[11px] font-mono"
                        title="Hours"
                      />
                    )}
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button type="button" onClick={() => moveAction(idx, -1)} className="p-1 text-slate-400 hover:text-white" title="Move up">
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => moveAction(idx, 1)} className="p-1 text-slate-400 hover:text-white" title="Move down">
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setWfActions((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1 text-rose-400 hover:text-rose-300"
                      title="Delete step"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setBuilderOpen(false)} className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 font-semibold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingWf || wfActions.length === 0}
              className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold disabled:opacity-50"
            >
              {savingWf ? 'Saving...' : editingWfId ? 'Save Changes' : 'Create Workflow'}
            </button>
          </div>
        </form>
      </ModalShell>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Automation Rule?"
        message={`Permanently delete workflow "${deleteTarget?.name || ''}" and its execution history?`}
        confirmLabel="Delete Workflow"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
