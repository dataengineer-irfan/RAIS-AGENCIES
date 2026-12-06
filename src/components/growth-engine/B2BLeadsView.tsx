import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FileText,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  Share2,
  Star,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { api, B2BLead, CatalogSKU } from '../../services/api';
import { ConfirmDialog, ModalShell, NoticeBanner, StatusBadge } from './uiShared';

interface B2BLeadsViewProps {
  onStatsChange?: () => void;
}

const LEAD_STATUSES: B2BLead['status'][] = [
  'NEW',
  'QUALIFIED',
  'CONTACTED',
  'INTERESTED',
  'QUOTATION_REQUESTED',
  'QUOTED',
  'CONVERTED',
  'FOLLOW_UP_REQUIRED',
  'NOT_INTERESTED',
  'LOST',
];

const BUSINESS_TYPES = [
  'Restaurant & Hotel',
  'Cafe / Bistro',
  'Bakery & Pastry',
  'Fast Food / QSR',
  'Catering / Function Hall',
  'Supermarket / Retail',
  'Cloud Kitchen',
  'Other',
];

function getCleanWaDigits(phone?: string | null): string | null {
  if (!phone) return null;
  const upper = phone.toUpperCase();
  if (upper.includes('UNAVAILABLE') || upper.includes('SOCIAL_DM_PENDING') || upper.includes('UNKNOWN')) {
    return null;
  }
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) return null;
  return `91${digits.slice(-10)}`;
}

function escapeHtml(text: unknown): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export const B2BLeadsView: React.FC<B2BLeadsViewProps> = ({ onStatsChange }) => {
  const [subTab, setSubTab] = useState<'crm' | 'quotes' | 'discovery' | 'inactive'>('crm');
  const [notice, setNotice] = useState<{ text: string; tone?: 'success' | 'error' | 'info' } | null>(null);

  // CRM Leads state
  const [leads, setLeads] = useState<any[]>([]);
  const [loadingLeads, setLoadingLeads] = useState(true);
  const [searchQ, setSearchQ] = useState('');
  const [segmentFilter, setSegmentFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Lead modals
  const [showAddLead, setShowAddLead] = useState(false);
  const [editingLead, setEditingLead] = useState<any | null>(null);
  const [leadForm, setLeadForm] = useState({
    business_name: '',
    contact_person: '',
    phone: '',
    business_type: 'Cafe / Bistro',
    location: 'Rayachoty',
    product_interest: '',
    status: 'NEW' as B2BLead['status'],
    assigned_owner: '',
    notes: '',
    opted_out_whatsapp: false,
  });
  const [savingLead, setSavingLead] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deletingLead, setDeletingLead] = useState(false);

  // Bulk import
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkCsvText, setBulkCsvText] = useState(
    'Sri Balaji Bakehouse,Ramesh,+919848011223,Bakery & Pastry,Rayachoty,Sudarshan Cream & Mozzarella\nRoyal Burger Hub,Kiran,+919848099887,Fast Food / QSR,Kadapa Road,French Fries & Nuggets'
  );
  const [importingBulk, setImportingBulk] = useState(false);

  // Interactions modal
  const [interactionLead, setInteractionLead] = useState<any | null>(null);
  const [interactions, setInteractions] = useState<any[]>([]);
  const [loadingInteractions, setLoadingInteractions] = useState(false);
  const [newInteractionText, setNewInteractionText] = useState('');
  const [newInteractionChannel, setNewInteractionChannel] = useState('WHATSAPP');
  const [savingInteraction, setSavingInteraction] = useState(false);

  // Quotes & Enquiries state
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [loadingEnquiries, setLoadingEnquiries] = useState(false);
  const [skus, setSkus] = useState<CatalogSKU[]>([]);
  const [activeQuote, setActiveQuote] = useState<any | null>(null);
  const [copiedQuote, setCopiedQuote] = useState(false);
  const [showNewEnquiryModal, setShowNewEnquiryModal] = useState(false);
  const [newEnqForm, setNewEnqForm] = useState({
    customer_name: '',
    phone: '',
    channel: 'PHONE',
    product_sku: '',
    quantity_text: '2 Cases',
    notes: '',
  });
  const [creatingEnq, setCreatingEnq] = useState(false);

  // Google Places Discovery state
  const [discoveryCat, setDiscoveryCat] = useState('cafe');
  const [discoveryLoc, setDiscoveryLoc] = useState('Rayachoty, Andhra Pradesh');
  const [placesConfigured, setPlacesConfigured] = useState(false);
  const [discoveries, setDiscoveries] = useState<any[]>([]);
  const [loadingDiscovery, setLoadingDiscovery] = useState(false);
  const [searchingPlaces, setSearchingPlaces] = useState(false);

  // Inactive buyers state (Option C)
  const [inactiveDays, setInactiveDays] = useState(14);
  const [inactiveBuyers, setInactiveBuyers] = useState<any[]>([]);
  const [loadingInactive, setLoadingInactive] = useState(false);
  const [triggeringInactive, setTriggeringInactive] = useState(false);

  const loadLeads = async () => {
    setLoadingLeads(true);
    try {
      const data = await api.listCrmLeads({
        segment: segmentFilter !== 'ALL' ? segmentFilter : undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        q: searchQ.trim() || undefined,
      });
      setLeads(data);
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to load CRM leads', tone: 'error' });
    } finally {
      setLoadingLeads(false);
    }
  };

  const loadEnquiriesAndSkus = async () => {
    setLoadingEnquiries(true);
    try {
      const [enqRows, skuRows] = await Promise.all([api.listEnquiries(), api.listSkus()]);
      setEnquiries(enqRows || []);
      setSkus(skuRows || []);
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to load enquiries', tone: 'error' });
    } finally {
      setLoadingEnquiries(false);
    }
  };

  const loadDiscoveries = async () => {
    setLoadingDiscovery(true);
    try {
      const res = await api.listDiscoveries();
      setPlacesConfigured(Boolean(res.api_configured));
      setDiscoveries(res.results || []);
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to load discovered businesses', tone: 'error' });
    } finally {
      setLoadingDiscovery(false);
    }
  };

  const loadInactiveBuyers = async (days: number = inactiveDays) => {
    setLoadingInactive(true);
    try {
      const res = await api.listInactiveBuyers(days);
      setInactiveBuyers(res.buyers || []);
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to load inactive buyers', tone: 'error' });
    } finally {
      setLoadingInactive(false);
    }
  };

  useEffect(() => {
    loadLeads();
  }, [segmentFilter, statusFilter]);

  useEffect(() => {
    if (subTab === 'quotes' && enquiries.length === 0) {
      loadEnquiriesAndSkus();
    } else if (subTab === 'discovery' && discoveries.length === 0) {
      loadDiscoveries();
    } else if (subTab === 'inactive') {
      loadInactiveBuyers(inactiveDays);
    }
  }, [subTab]);

  const openAddLeadModal = () => {
    setEditingLead(null);
    setLeadForm({
      business_name: '',
      contact_person: '',
      phone: '',
      business_type: 'Cafe / Bistro',
      location: 'Rayachoty',
      product_interest: '',
      status: 'NEW',
      assigned_owner: '',
      notes: '',
      opted_out_whatsapp: false,
    });
    setShowAddLead(true);
  };

  const openEditLeadModal = (lead: any) => {
    setEditingLead(lead);
    setLeadForm({
      business_name: lead.business_name || '',
      contact_person: lead.contact_person || '',
      phone: lead.phone || '',
      business_type: lead.business_type || 'Cafe / Bistro',
      location: lead.location || 'Rayachoty',
      product_interest: lead.product_interest || '',
      status: (lead.status || 'NEW') as B2BLead['status'],
      assigned_owner: lead.assigned_owner || '',
      notes: lead.notes || '',
      opted_out_whatsapp: Boolean(lead.opted_out_whatsapp),
    });
    setShowAddLead(true);
  };

  const handleSaveLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLead(true);
    try {
      if (editingLead) {
        await api.updateLead(editingLead.id, leadForm);
        setNotice({ text: `Updated ${leadForm.business_name} in CRM.`, tone: 'success' });
      } else {
        await api.createLead(leadForm);
        setNotice({ text: `Added ${leadForm.business_name} to B2B CRM.`, tone: 'success' });
      }
      setShowAddLead(false);
      await loadLeads();
      onStatsChange?.();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to save B2B lead', tone: 'error' });
    } finally {
      setSavingLead(false);
    }
  };

  const handleInlineStatusChange = async (leadId: number, status: B2BLead['status']) => {
    try {
      await api.updateLead(leadId, { status });
      setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status } : l)));
      setNotice({ text: `Lead #${leadId} status updated to ${status.replace(/_/g, ' ')}.`, tone: 'success' });
      onStatsChange?.();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Status update failed', tone: 'error' });
    }
  };

  const handleConfirmDeleteLead = async () => {
    if (!deleteTarget) return;
    setDeletingLead(true);
    try {
      await api.deleteLead(deleteTarget.id);
      setLeads((prev) => prev.filter((l) => l.id !== deleteTarget.id));
      setNotice({ text: `Deleted ${deleteTarget.business_name} from CRM.`, tone: 'info' });
      setDeleteTarget(null);
      onStatsChange?.();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to delete lead', tone: 'error' });
    } finally {
      setDeletingLead(false);
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setImportingBulk(true);
    try {
      const items = bulkCsvText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [business_name, contact_person, phone, business_type, location, product_interest] = line
            .split(',')
            .map((s) => s.trim());
          return {
            business_name: business_name || 'Wholesale Buyer',
            contact_person: contact_person || undefined,
            phone: phone || '',
            business_type: business_type || 'Cafe',
            location: location || 'Rayachoty',
            product_interest: product_interest || undefined,
          };
        })
        .filter((item) => item.phone);

      const res = await api.bulkImportLeads(items);
      setNotice({
        text: `Imported ${res.created} leads (${res.skipped_duplicates} duplicates skipped).`,
        tone: 'success',
      });
      setShowBulkModal(false);
      await loadLeads();
      onStatsChange?.();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Bulk CSV import failed', tone: 'error' });
    } finally {
      setImportingBulk(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const csvText = await api.downloadLeadsCsv();
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rais_b2b_leads_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setNotice({ text: err?.message || 'CSV export failed', tone: 'error' });
    }
  };

  const openInteractions = async (lead: any) => {
    setInteractionLead(lead);
    setLoadingInteractions(true);
    try {
      const rows = await api.listLeadInteractions(lead.id);
      setInteractions(rows);
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to load interactions', tone: 'error' });
    } finally {
      setLoadingInteractions(false);
    }
  };

  const handleAddInteraction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interactionLead || !newInteractionText.trim()) return;
    setSavingInteraction(true);
    try {
      const rec = await api.addLeadInteraction(interactionLead.id, newInteractionText.trim(), newInteractionChannel);
      setInteractions((prev) => [rec, ...prev]);
      setNewInteractionText('');
      await loadLeads();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to log interaction', tone: 'error' });
    } finally {
      setSavingInteraction(false);
    }
  };

  const handleTriggerReviewRequest = async (lead: any) => {
    try {
      const res = await api.triggerLeadReviewRequest(lead.id);
      if (res.whatsapp_dispatch_url) {
        window.open(res.whatsapp_dispatch_url, '_blank', 'noopener,noreferrer');
      }
      setNotice({ text: `Generated 1-click Google Review request for ${lead.business_name}.`, tone: 'success' });
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to generate review request', tone: 'error' });
    }
  };

  const handleBuildQuotation = async (enq: any) => {
    try {
      const q = await api.buildQuotation(enq.id);
      setActiveQuote(q);
      await loadEnquiriesAndSkus();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to prepare quotation', tone: 'error' });
    }
  };

  const handleConfirmEnquiry = async (enquiryId: number) => {
    try {
      await api.confirmEnquiry(enquiryId);
      setNotice({ text: `Enquiry #${enquiryId} confirmed and logged to CRM interactions.`, tone: 'success' });
      setActiveQuote((prev: any) => (prev && prev.enquiry_id === enquiryId ? { ...prev, requires_confirmation: false } : prev));
      await loadEnquiriesAndSkus();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Confirmation failed', tone: 'error' });
    }
  };

  const handleCreateEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingEnq(true);
    try {
      await api.createEnquiry({
        ...newEnqForm,
        product_sku: newEnqForm.product_sku || undefined,
      });
      setShowNewEnquiryModal(false);
      setNewEnqForm({ customer_name: '', phone: '', channel: 'PHONE', product_sku: '', quantity_text: '2 Cases', notes: '' });
      setNotice({ text: 'Enquiry recorded. Click Prepare Quotation to generate the quote sheet.', tone: 'success' });
      await loadEnquiriesAndSkus();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to record enquiry', tone: 'error' });
    } finally {
      setCreatingEnq(false);
    }
  };

  const printQuotationSheet = (q: any) => {
    const win = window.open('', '_blank', 'width=860,height=920');
    if (!win) {
      setNotice({ text: 'Pop-up blocked — allow pop-ups or use Copy WhatsApp Text.', tone: 'info' });
      return;
    }
    const lineRows = (q.line_items && q.line_items.length > 0
      ? q.line_items
      : [{ sku: q.sku || 'CUSTOM', name: q.product_name, pack_size: q.pack_size || '-', qty: 1, in_stock: q.in_stock, verified_selling_price: q.verified_selling_price, price_unit: '' }]
    )
      .map(
        (it: any, idx: number) => `
        <tr>
          <td>${idx + 1}</td>
          <td><strong>${escapeHtml(it.name)}</strong><br/><small>${escapeHtml(it.sku || '')}</small></td>
          <td>${escapeHtml(it.pack_size || '-')}</td>
          <td>${escapeHtml(it.qty || 1)}</td>
          <td>${it.in_stock === true ? 'In Stock (-18°C)' : it.in_stock === false ? 'Out of Stock' : 'Check Depot'}</td>
          <td>${it.verified_selling_price != null ? `₹${escapeHtml(it.verified_selling_price)} / ${escapeHtml(it.price_unit || it.pack_size)}` : 'Confirmed via +91 9347453135'}</td>
        </tr>`
      )
      .join('');

    win.document.write(`<!doctype html>
      <html>
        <head>
          <title>RAIS Agencies — Wholesale Quote #${escapeHtml(q.enquiry_id)}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 32px; color: #111; }
            .hdr { border-bottom: 2px solid #111; padding-bottom: 12px; margin-bottom: 20px; display:flex; justify-content:space-between; }
            table { width: 100%; border-collapse: collapse; margin: 18px 0; }
            th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; font-size: 13px; }
            th { background: #f1f5f9; }
            .ftr { margin-top: 28px; font-size: 12px; color: #475569; border-top: 1px solid #cbd5e1; padding-top: 12px; }
          </style>
        </head>
        <body>
          <div class="hdr">
            <div>
              <h2 style="margin:0;">RAIS AGENCIES — Wholesale Supply Sheet</h2>
              <p style="margin:4px 0 0;font-size:13px;">Beside Indel Money Bank, Sundupalli Road, Rayachoty (516269)</p>
              <p style="margin:2px 0 0;font-size:13px;">Phone / WhatsApp: +91 9347453135</p>
            </div>
            <div style="text-align:right;font-size:13px;">
              <strong>Quote Ref:</strong> #ENQ-${escapeHtml(q.enquiry_id)}<br/>
              <strong>Date:</strong> ${escapeHtml(new Date(q.prepared_at || Date.now()).toLocaleDateString('en-IN'))}<br/>
              <strong>Prepared By:</strong> ${escapeHtml(q.prepared_by || 'Depot Desk')}
            </div>
          </div>
          <p style="font-size:13px;"><strong>Customer:</strong> ${escapeHtml(q.customer_name)} &nbsp;|&nbsp; <strong>Phone:</strong> ${escapeHtml(q.phone)}</p>
          <table>
            <thead>
              <tr><th>#</th><th>Item & SKU</th><th>Pack Size</th><th>Qty</th><th>Cold-Chain Stock</th><th>Wholesale Rate</th></tr>
            </thead>
            <tbody>${lineRows}</tbody>
          </table>
          <p style="font-size:12px;color:#475569;"><strong>Note:</strong> Unpriced SKUs are intentionally left for live trade confirmation via +91 9347453135 so wholesale rates remain accurate on dispatch day.</p>
          <div class="ftr">Delivered across Rayachoty Town, Galiveedu, Lakkireddypalli, Veeraballi, T. Sundupalle, Sambepalle, Chinnamandem & Kadapa Corridor.</div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>`);
    win.document.close();
  };

  const handlePlacesSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearchingPlaces(true);
    try {
      const res = await api.searchGooglePlaces(discoveryCat, discoveryLoc);
      setPlacesConfigured(Boolean(res.api_configured));
      if (res.status === 'NOT_CONFIGURED' || res.status === 'PERMISSION_MISSING') {
        setNotice({ text: res.message, tone: 'info' });
      } else {
        setNotice({ text: `Discovered ${res.discovered_count} businesses from Google Places API.`, tone: 'success' });
        await loadDiscoveries();
      }
    } catch (err: any) {
      setNotice({ text: err?.message || 'Places search failed', tone: 'error' });
    } finally {
      setSearchingPlaces(false);
    }
  };

  const handleConvertDiscovery = async (discoveryId: number) => {
    try {
      const res = await api.convertDiscoveryToCrm(discoveryId);
      setNotice({
        text: res.duplicate
          ? `Matched existing CRM Lead #${res.lead_id}.`
          : `Added to B2B CRM as Lead #${res.lead_id} & triggered qualification workflow.`,
        tone: 'success',
      });
      await Promise.all([loadDiscoveries(), loadLeads()]);
      onStatsChange?.();
    } catch (err: any) {
      setNotice({ text: err?.message || 'Conversion to CRM failed', tone: 'error' });
    }
  };

  const handleTriggerInactiveAlerts = async () => {
    setTriggeringInactive(true);
    try {
      const res = await api.triggerInactiveBuyerAlerts(inactiveDays);
      setInactiveBuyers(res.buyers || []);
      setNotice({
        text: `Scanned ${res.inactive_count} CONVERTED/QUOTED CRM leads (${inactiveDays}+ days without logged CRM interaction); triggered ${res.workflows_triggered} follow-up workflow(s). Note: based on CRM interaction timestamps, not billing/purchase history.`,
        tone: 'success',
      });
    } catch (err: any) {
      setNotice({ text: err?.message || 'Failed to trigger re-order alerts', tone: 'error' });
    } finally {
      setTriggeringInactive(false);
    }
  };

  const pipelineCounts = useMemo(() => {
    const map: Record<string, number> = { HOT: 0, CONVERTED: 0, QUOTED: 0 };
    leads.forEach((l) => {
      if (l.segment === 'HOT') map.HOT += 1;
      if (l.status === 'CONVERTED') map.CONVERTED += 1;
      if (l.status === 'QUOTED' || l.status === 'QUOTATION_REQUESTED') map.QUOTED += 1;
    });
    return map;
  }, [leads]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-400" />
            <span>B2B CRM, Quotes &amp; Lead Discovery</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Commercial accounts pipeline, structured multi-SKU storefront quotes, Google Places prospect discovery, and 14-day buyer re-order alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 font-mono">
            {leads.length} Accounts · {pipelineCounts.HOT} HOT · {pipelineCounts.CONVERTED} Converted
          </span>
          <button
            onClick={openAddLeadModal}
            className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Lead</span>
          </button>
        </div>
      </div>

      <NoticeBanner notice={notice} onDismiss={() => setNotice(null)} />

      {/* Subtabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'crm', label: `CRM Pipeline (${leads.length})`, icon: Users },
          { id: 'quotes', label: `Wholesale Quotes (${enquiries.length || 'Desk'})`, icon: FileText },
          { id: 'discovery', label: 'Google Places Discovery', icon: Compass },
          { id: 'inactive', label: 'CRM Inactivity Nudge', icon: Clock },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as any)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                active
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-[#0f172a] text-slate-300 border border-slate-800 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================== TAB 1: CRM PIPELINE ==================== */}
      {subTab === 'crm' && (
        <div className="space-y-4">
          <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                <input
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadLeads()}
                  placeholder="Search business, phone, location, product..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-xs text-white"
                />
              </div>
              <select
                value={segmentFilter}
                onChange={(e) => setSegmentFilter(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-xs text-white"
              >
                <option value="ALL">All Segments</option>
                <option value="HOT">HOT</option>
                <option value="WARM">WARM</option>
                <option value="COLD">COLD</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-xs text-white"
              >
                <option value="ALL">All Statuses</option>
                {LEAD_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
              <button
                onClick={loadLeads}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingLeads ? 'animate-spin' : ''}`} />
                <span>Apply</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                onClick={() => setShowBulkModal(true)}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Bulk CSV</span>
              </button>
              <button
                onClick={handleExportCsv}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {loadingLeads ? (
            <div className="py-12 text-center text-slate-500 text-xs">Loading commercial CRM leads...</div>
          ) : leads.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs bg-[#0f172a] border border-slate-800 rounded-xl">
              No commercial leads match your current filter. Click Add Lead or discover prospects via Google Places.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {leads.map((lead) => {
                const waDigits = getCleanWaDigits(lead.phone);
                return (
                  <div key={lead.id} className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-white">{lead.business_name}</h3>
                          {lead.segment && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                              {lead.segment} · {lead.lead_score ?? 0}
                            </span>
                          )}
                          {lead.opted_out_whatsapp && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
                              WA OPTED-OUT
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1 flex flex-wrap items-center gap-2">
                          <span>{lead.business_type}</span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {lead.location || 'Rayachoty'}
                          </span>
                          {lead.lead_source && (
                            <>
                              <span>•</span>
                              <span className="text-slate-500">{lead.lead_source}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <select
                        value={lead.status}
                        onChange={(e) => handleInlineStatusChange(lead.id, e.target.value as B2BLead['status'])}
                        className="px-2 py-1 rounded bg-[#070b14] border border-slate-700 text-[11px] font-mono text-cyan-300"
                      >
                        {LEAD_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="text-xs text-slate-300 space-y-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono text-amber-300 flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {lead.phone}
                        </span>
                        {lead.contact_person && (
                          <span className="text-slate-400">Contact: {lead.contact_person}</span>
                        )}
                      </div>
                      {lead.product_interest && (
                        <div className="text-[11px] text-slate-300 bg-[#070b14] px-2.5 py-1.5 rounded border border-slate-800">
                          Interest: {lead.product_interest}
                        </div>
                      )}
                      {lead.notes && (
                        <div className="text-[11px] text-slate-400 italic">{lead.notes}</div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800 text-[11px]">
                      {waDigits && !lead.opted_out_whatsapp && (
                        <a
                          href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                            `Namaste ${lead.contact_person || lead.business_name}, checking wholesale frozen food requirements from RAIS Agencies Rayachoty (+91 9347453135).`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-semibold flex items-center gap-1 border border-emerald-500/30"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                      <button
                        onClick={() => openInteractions(lead)}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
                      >
                        History / Log
                      </button>
                      <button
                        onClick={() => handleTriggerReviewRequest(lead)}
                        className="px-2.5 py-1 rounded bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 font-semibold flex items-center gap-1 border border-cyan-500/30"
                      >
                        <Star className="w-3 h-3" />
                        <span>Review Link</span>
                      </button>
                      <button
                        onClick={() => openEditLeadModal(lead)}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold flex items-center gap-1 ml-auto"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => setDeleteTarget(lead)}
                        className="p-1.5 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-300"
                        title="Delete lead"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: WHOLESALE QUOTES & ENQUIRIES ==================== */}
      {subTab === 'quotes' && (
        <div className="space-y-4">
          <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-white">Storefront &amp; Desk Wholesale Quote Requests</h2>
              <p className="text-xs text-slate-400">
                Multi-SKU buyer cart enquiries, stock verification against Neon Catalog, and A4 Printable / WhatsApp quote sheets.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowNewEnquiryModal(true)}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log Desk Quote</span>
              </button>
              <button
                onClick={loadEnquiriesAndSkus}
                className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingEnquiries ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {loadingEnquiries ? (
            <div className="py-12 text-center text-slate-500 text-xs">Loading enquiries &amp; quotes...</div>
          ) : enquiries.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs bg-[#0f172a] border border-slate-800 rounded-xl">
              No enquiries logged yet. Requests submitted via the website Quote Cart appear here automatically.
            </div>
          ) : (
            <div className="space-y-3">
              {enquiries.map((enq) => {
                const items = Array.isArray(enq.line_items) ? enq.line_items : [];
                return (
                  <div key={enq.id} className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 space-y-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs text-amber-400">#ENQ-{enq.id}</span>
                          <h3 className="text-sm font-bold text-white">{enq.customer_name}</h3>
                          <StatusBadge status={enq.status} />
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                            {enq.channel}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 mt-1 flex flex-wrap gap-3">
                          <span className="font-mono">{enq.phone}</span>
                          {enq.quantity_text && <span>Qty: {enq.quantity_text}</span>}
                          {enq.created_at && <span>{new Date(enq.created_at).toLocaleString('en-IN')}</span>}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => handleBuildQuotation(enq)}
                          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>{enq.quotation ? 'Open Quote Sheet' : 'Prepare Quotation'}</span>
                        </button>
                        {enq.status !== 'CONFIRMED' && (
                          <button
                            onClick={() => handleConfirmEnquiry(enq.id)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-bold text-xs border border-emerald-500/30 flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Confirm Quote</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {items.length > 0 ? (
                      <div className="bg-[#070b14] border border-slate-800 rounded-lg p-3 space-y-1.5">
                        <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                          Requested Line Items ({items.length})
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-xs">
                          {items.map((it: any, idx: number) => (
                            <div key={idx} className="flex items-center justify-between bg-slate-900/70 px-2.5 py-1.5 rounded border border-slate-800">
                              <span className="text-slate-200 truncate">{it.name || it.product_name || it.sku}</span>
                              <span className="font-mono text-amber-300 text-[11px] ml-2 flex-shrink-0">
                                {it.pack_size ? `${it.pack_size} × ` : '×'}
                                {it.qty || 1}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      enq.product_name && (
                        <div className="text-xs text-slate-300 bg-[#070b14] px-3 py-2 rounded border border-slate-800">
                          Product: <strong>{enq.product_name}</strong> ({enq.product_sku || 'General'})
                        </div>
                      )
                    )}

                    {enq.notes && <div className="text-xs text-slate-400">Notes: {enq.notes}</div>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: GOOGLE PLACES DISCOVERY ==================== */}
      {subTab === 'discovery' && (
        <div className="space-y-4">
          {!placesConfigured && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <strong>Authorization Boundary:</strong> Set <code>GOOGLE_PLACES_API_KEY</code> on the backend (Render) to enable live Google Places API (New) discovery. No simulated leads are generated.
              </div>
            </div>
          )}

          <form onSubmit={handlePlacesSearch} className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end text-xs">
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Business Category</label>
              <select
                value={discoveryCat}
                onChange={(e) => setDiscoveryCat(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              >
                <option value="cafe">Cafes</option>
                <option value="restaurant">Restaurants</option>
                <option value="bakery">Bakeries</option>
                <option value="hotel">Hotels</option>
                <option value="fast food restaurant">Fast Food / QSR</option>
                <option value="pizza restaurant">Pizza Outlets</option>
                <option value="burger restaurant">Burger Outlets</option>
                <option value="catering">Catering Businesses</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="text-slate-300 font-semibold block mb-1">Target Location</label>
              <input
                value={discoveryLoc}
                onChange={(e) => setDiscoveryLoc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              />
            </div>
            <button
              type="submit"
              disabled={searchingPlaces}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center justify-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{searchingPlaces ? 'Searching...' : 'Discover Businesses'}</span>
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {loadingDiscovery ? (
              <div className="col-span-full py-10 text-center text-slate-500 text-xs">Loading discovered places...</div>
            ) : discoveries.length === 0 ? (
              <div className="col-span-full py-12 text-center text-slate-500 text-xs bg-[#0f172a] border border-slate-800 rounded-xl">
                No discovered businesses saved yet. Run a Google Places search once <code>GOOGLE_PLACES_API_KEY</code> is set.
              </div>
            ) : (
              discoveries.map((r) => (
                <div key={r.id} className="bg-[#0f172a] border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-white">{r.business_name}</h3>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                        Score {r.lead_score}
                      </span>
                    </div>
                    <div className="text-[11px] text-cyan-300">{r.category}</div>
                    <div className="text-[11px] text-slate-400 flex items-start gap-1">
                      <MapPin className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                      <span>{r.address || r.location_query}</span>
                    </div>
                    {r.phone && <div className="text-[11px] font-mono text-amber-300">{r.phone}</div>}
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                    <button
                      onClick={() => handleConvertDiscovery(r.id)}
                      className="flex-1 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{r.converted_lead_id ? `In CRM (#${r.converted_lead_id})` : 'Add to B2B CRM'}</span>
                    </button>
                    {r.maps_url && (
                      <a href={r.maps_url} target="_blank" rel="noreferrer" className="p-1.5 rounded bg-slate-800 text-slate-300">
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: INACTIVE BUYER RE-ORDER ALERTS (OPTION C) ==================== */}
      {subTab === 'inactive' && (
        <div className="space-y-4">
          <div className="bg-[#0f172a] border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-white">CRM Interaction Inactivity Radar (Lead Touchpoints)</h2>
                <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold">
                  CRM Interactions Only · Purchase History Not Connected
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Flags CONVERTED &amp; QUOTED CRM accounts with zero logged CRM calls, WhatsApp messages, or notes in the last {inactiveDays}+ days and triggers `customer_inactivity` workflows. Calculated from <code>last_interaction_at</code> / <code>created_at</code>, NOT billing or invoice order history.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={inactiveDays}
                onChange={(e) => {
                  const d = Number(e.target.value);
                  setInactiveDays(d);
                  loadInactiveBuyers(d);
                }}
                className="px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              >
                <option value={7}>7+ Days No CRM Touchpoint</option>
                <option value={14}>14+ Days No CRM Touchpoint</option>
                <option value={21}>21+ Days No CRM Touchpoint</option>
                <option value={30}>30+ Days No CRM Touchpoint</option>
              </select>
              <button
                onClick={handleTriggerInactiveAlerts}
                disabled={triggeringInactive}
                className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{triggeringInactive ? 'Running Alerts...' : 'Trigger CRM Follow-Up Workflows'}</span>
              </button>
            </div>
          </div>

          {loadingInactive ? (
            <div className="py-12 text-center text-slate-500 text-xs">Scanning CRM B2B interaction logs...</div>
          ) : inactiveBuyers.length === 0 ? (
            <div className="py-12 text-center text-emerald-400 text-xs bg-[#0f172a] border border-slate-800 rounded-xl">
              All CONVERTED/QUOTED CRM accounts have a logged CRM interaction within the last {inactiveDays} days. (Note: billing invoice purchase dates are not tracked here.)
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {inactiveBuyers.map((b) => {
                const waDigits = getCleanWaDigits(b.phone);
                return (
                  <div key={b.id} className="bg-[#0f172a] border border-amber-500/25 rounded-xl p-4 space-y-2.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-white">{b.business_name}</h3>
                        <div className="text-slate-400 mt-0.5">
                          {b.location} · Status: <StatusBadge status={b.status} />
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 font-mono text-[10px] font-bold">
                        {b.days_since_interaction}d since CRM touchpoint
                      </span>
                    </div>
                    {b.product_interest && (
                      <div className="text-[11px] text-slate-300 bg-[#070b14] p-2 rounded border border-slate-800">
                        Usual Stock: {b.product_interest}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {waDigits && (
                        <a
                          href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                            `Namaste ${b.contact_person || b.business_name}, checking if your kitchen needs fresh frozen stock replenishment this week from RAIS Agencies Rayachoty (+91 9347453135).`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center gap-1"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Send Re-Order Ping</span>
                        </a>
                      )}
                      <button
                        onClick={async () => {
                          await api.addLeadInteraction(b.id, `Wholesale re-order check-in sent (${inactiveDays}d inactivity radar).`, 'CRM');
                          setNotice({ text: `Logged follow-up for ${b.business_name}.`, tone: 'success' });
                          await loadInactiveBuyers(inactiveDays);
                        }}
                        className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold"
                      >
                        Mark Followed Up
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== MODAL: ADD / EDIT LEAD ==================== */}
      <ModalShell
        isOpen={showAddLead}
        onClose={() => setShowAddLead(false)}
        title={editingLead ? `Edit B2B Account: ${editingLead.business_name}` : 'Add Commercial B2B Lead'}
      >
        <form onSubmit={handleSaveLead} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Business / Hotel / Cafe Name *</label>
              <input
                required
                value={leadForm.business_name}
                onChange={(e) => setLeadForm({ ...leadForm, business_name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Contact Person</label>
              <input
                value={leadForm.contact_person}
                onChange={(e) => setLeadForm({ ...leadForm, contact_person: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Phone / WhatsApp *</label>
              <input
                required
                value={leadForm.phone}
                onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Business Type</label>
              <select
                value={leadForm.business_type}
                onChange={(e) => setLeadForm({ ...leadForm, business_type: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              >
                {BUSINESS_TYPES.map((bt) => (
                  <option key={bt} value={bt}>
                    {bt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Town / Corridor</label>
              <input
                value={leadForm.location}
                onChange={(e) => setLeadForm({ ...leadForm, location: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Pipeline Status</label>
              <select
                value={leadForm.status}
                onChange={(e) => setLeadForm({ ...leadForm, status: e.target.value as B2BLead['status'] })}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              >
                {LEAD_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-slate-300 font-semibold block mb-1">Product Interest</label>
            <input
              value={leadForm.product_interest}
              onChange={(e) => setLeadForm({ ...leadForm, product_interest: e.target.value })}
              placeholder="e.g., Mozzarella 2kg, Sudarshan Cream 1L, 9mm French Fries"
              className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
          </div>

          <div>
            <label className="text-slate-300 font-semibold block mb-1">Notes</label>
            <textarea
              rows={2}
              value={leadForm.notes}
              onChange={(e) => setLeadForm({ ...leadForm, notes: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
          </div>

          <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={leadForm.opted_out_whatsapp}
              onChange={(e) => setLeadForm({ ...leadForm, opted_out_whatsapp: e.target.checked })}
            />
            <span>Opted out of WhatsApp automated broadcasts</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowAddLead(false)} className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300">
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingLead}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
            >
              {savingLead ? 'Saving...' : editingLead ? 'Save Changes' : 'Create Lead'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* ==================== MODAL: BULK CSV IMPORT ==================== */}
      <ModalShell isOpen={showBulkModal} onClose={() => setShowBulkModal(false)} title="Bulk CSV B2B Lead Import">
        <form onSubmit={handleBulkImport} className="space-y-3 text-xs">
          <p className="text-slate-400">
            Format per line: <code>Business Name, Contact Person, Phone, Business Type, Location, Product Interest</code>
          </p>
          <textarea
            rows={6}
            value={bulkCsvText}
            onChange={(e) => setBulkCsvText(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white font-mono"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowBulkModal(false)} className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300">
              Cancel
            </button>
            <button type="submit" disabled={importingBulk} className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold">
              {importingBulk ? 'Importing...' : 'Import Leads'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* ==================== MODAL: INTERACTION HISTORY ==================== */}
      <ModalShell
        isOpen={Boolean(interactionLead)}
        onClose={() => setInteractionLead(null)}
        title={`Interactions: ${interactionLead?.business_name || ''}`}
      >
        <div className="space-y-4 text-xs">
          <form onSubmit={handleAddInteraction} className="flex flex-col sm:flex-row gap-2">
            <select
              value={newInteractionChannel}
              onChange={(e) => setNewInteractionChannel(e.target.value)}
              className="px-2.5 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            >
              <option value="WHATSAPP">WhatsApp</option>
              <option value="PHONE">Phone Call</option>
              <option value="VISIT">Depot Visit</option>
              <option value="CRM">CRM Note</option>
            </select>
            <input
              required
              value={newInteractionText}
              onChange={(e) => setNewInteractionText(e.target.value)}
              placeholder="Log order requirement, rate discussed, or next follow-up..."
              className="flex-1 px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
            <button
              type="submit"
              disabled={savingInteraction}
              className="px-3.5 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold"
            >
              {savingInteraction ? 'Saving...' : 'Log'}
            </button>
          </form>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {loadingInteractions ? (
              <div className="text-slate-500">Loading interactions...</div>
            ) : interactions.length === 0 ? (
              <div className="text-slate-500">No logged interactions yet.</div>
            ) : (
              interactions.map((i) => (
                <div key={i.id} className="p-2.5 rounded-lg bg-[#070b14] border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                    <span>{i.channel} · {i.created_by}</span>
                    <span>{i.created_at ? new Date(i.created_at).toLocaleString('en-IN') : ''}</span>
                  </div>
                  <p className="text-slate-200">{i.summary}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </ModalShell>

      {/* ==================== MODAL: NEW DESK ENQUIRY ==================== */}
      <ModalShell isOpen={showNewEnquiryModal} onClose={() => setShowNewEnquiryModal(false)} title="Log Wholesale Quote Request">
        <form onSubmit={handleCreateEnquiry} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Customer / Kitchen Name *</label>
              <input
                required
                value={newEnqForm.customer_name}
                onChange={(e) => setNewEnqForm({ ...newEnqForm, customer_name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              />
            </div>
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Phone *</label>
              <input
                required
                value={newEnqForm.phone}
                onChange={(e) => setNewEnqForm({ ...newEnqForm, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white font-mono"
              />
            </div>
            <div>
              <label className="text-slate-300 font-semibold block mb-1">SKU from 100-SKU Catalog</label>
              <select
                value={newEnqForm.product_sku}
                onChange={(e) => setNewEnqForm({ ...newEnqForm, product_sku: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              >
                <option value="">General / Custom List</option>
                {skus.map((s) => (
                  <option key={s.id} value={s.sku}>
                    {s.sku} — {s.name} ({s.pack_size})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Quantity</label>
              <input
                value={newEnqForm.quantity_text}
                onChange={(e) => setNewEnqForm({ ...newEnqForm, quantity_text: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
              />
            </div>
          </div>
          <div>
            <label className="text-slate-300 font-semibold block mb-1">Notes</label>
            <textarea
              rows={2}
              value={newEnqForm.notes}
              onChange={(e) => setNewEnqForm({ ...newEnqForm, notes: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[#070b14] border border-slate-700 text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowNewEnquiryModal(false)} className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300">
              Cancel
            </button>
            <button type="submit" disabled={creatingEnq} className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold">
              {creatingEnq ? 'Saving...' : 'Save Quote Request'}
            </button>
          </div>
        </form>
      </ModalShell>

      {/* ==================== MODAL: PRINTABLE WHOLESALE QUOTATION SHEET ==================== */}
      <ModalShell
        isOpen={Boolean(activeQuote)}
        onClose={() => setActiveQuote(null)}
        title={`Wholesale Quote Sheet — #ENQ-${activeQuote?.enquiry_id || ''}`}
        subtitle={`Prepared for ${activeQuote?.customer_name || ''} (${activeQuote?.phone || ''})`}
        maxWidth="max-w-3xl"
      >
        {activeQuote && (
          <div className="space-y-4 text-xs">
            <div className="overflow-x-auto border border-slate-800 rounded-xl">
              <table className="w-full text-left">
                <thead className="bg-[#070b14] text-slate-400 text-[10px] uppercase">
                  <tr>
                    <th className="px-3 py-2">Item</th>
                    <th className="px-3 py-2">Pack</th>
                    <th className="px-3 py-2">Qty</th>
                    <th className="px-3 py-2">Stock Status</th>
                    <th className="px-3 py-2">Trade Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {(activeQuote.line_items?.length
                    ? activeQuote.line_items
                    : [
                        {
                          sku: activeQuote.sku,
                          name: activeQuote.product_name,
                          pack_size: activeQuote.pack_size,
                          qty: 1,
                          in_stock: activeQuote.in_stock,
                          verified_selling_price: activeQuote.verified_selling_price,
                        },
                      ]
                  ).map((it: any, idx: number) => (
                    <tr key={idx} className="text-slate-200">
                      <td className="px-3 py-2 font-semibold">
                        {it.name}
                        <div className="text-[10px] font-mono text-slate-500">{it.sku}</div>
                      </td>
                      <td className="px-3 py-2">{it.pack_size}</td>
                      <td className="px-3 py-2 font-mono">{it.qty}</td>
                      <td className="px-3 py-2">
                        <StatusBadge
                          status={it.in_stock === true ? 'LIVE' : it.in_stock === false ? 'UNAVAILABLE' : 'PENDING'}
                          label={it.in_stock === true ? 'In Stock (-18°C)' : it.in_stock === false ? 'Out of Stock' : 'Check Depot'}
                        />
                      </td>
                      <td className="px-3 py-2 font-mono text-amber-300">
                        {it.verified_selling_price != null
                          ? `₹${it.verified_selling_price}/${it.price_unit || it.pack_size}`
                          : 'Confirm on call/WA'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {activeQuote.whatsapp_quote_text && (
              <div className="bg-[#070b14] border border-slate-800 rounded-xl p-3 space-y-1.5">
                <div className="text-[10px] font-bold uppercase text-slate-400">WhatsApp Dispatch Preview</div>
                <pre className="whitespace-pre-wrap text-[11px] font-mono text-slate-200">{activeQuote.whatsapp_quote_text}</pre>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => printQuotationSheet(activeQuote)}
                  className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print A4 Sheet</span>
                </button>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(activeQuote.whatsapp_quote_text || '');
                    setCopiedQuote(true);
                    setTimeout(() => setCopiedQuote(false), 2000);
                  }}
                  className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-1.5"
                >
                  {copiedQuote ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedQuote ? 'Copied' : 'Copy Text'}</span>
                </button>
                {activeQuote.whatsapp_url && (
                  <a
                    href={activeQuote.whatsapp_url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center gap-1.5"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>1-Click WhatsApp Share</span>
                  </a>
                )}
              </div>

              {activeQuote.requires_confirmation && (
                <button
                  onClick={() => handleConfirmEnquiry(activeQuote.enquiry_id)}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Confirm &amp; Log Interaction</span>
                </button>
              )}
            </div>
          </div>
        )}
      </ModalShell>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete B2B Lead"
        message={`Remove ${deleteTarget?.business_name || 'this account'} permanently from CRM? This action is recorded in Audit Logs.`}
        confirmLabel="Delete Lead"
        loading={deletingLead}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteLead}
      />
    </div>
  );
};
