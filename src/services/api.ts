import { AuthService } from './authService';

export const API_HOST = (import.meta as any).env?.VITE_GROWTH_ENGINE_API_URL || 'https://rais-growth-backend-us.onrender.com';
const BASE_URL = `${API_HOST.replace(/\/$/, '')}/api/v1`;

async function authFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const headers: Record<string, string> = {
    ...AuthService.getAuthHeaders(),
    ...((init.headers as Record<string, string>) || {}),
  };
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401 && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('rais:auth-expired'));
  }
  return res;
}

async function parseJson<T>(res: Response, fallbackMsg: string): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = (data as any)?.detail;
    throw new Error(typeof detail === 'string' && detail ? detail : `HTTP ${res.status}: ${fallbackMsg}`);
  }
  return data as T;
}

export interface BusinessProfile {
  id: number;
  business_name: string;
  tagline: string;
  address: string;
  city: string;
  state: string;
  pin_code: string;
  primary_phone: string;
  secondary_phone?: string;
  whatsapp_number: string;
  website_url: string;
  catalogue_url: string;
  google_maps_url?: string;
  primary_category: string;
  secondary_categories: string;
  description?: string;
}

export interface CatalogSKU {
  id: number;
  sku: string;
  name: string;
  brand: string;
  category: string;
  pack_size: string;
  hsn_code?: string | null;
  in_stock: boolean;
  is_commercial_focus: boolean;
  description?: string;
  verification_status: string;
  source?: string;
  selling_price?: number | null;
  price_unit?: string | null;
  stock_quantity?: number | null;
}

export interface ServiceArea {
  id: number;
  area_name: string;
  is_primary: boolean;
  delivery_frequency: string;
  notes?: string;
  verification_status: string;
}

export interface PublishCycleResult {
  status: string;
  published_count: number;
  simulated_count: number;
  failed_count: number;
  skipped_count: number;
  message?: string;
}

export interface YouTubeDriveSetting {
  id?: number;
  folder_id: string | null;
  folder_name: string;
  auto_publish_daily: boolean;
  auto_publish_instagram?: boolean;
  auto_publish_facebook?: boolean;
  auto_post_immediately?: boolean;
  auto_first_comment?: boolean;
  gemini_connected?: boolean;
  gemini_api_key?: string;
  daily_publish_hour: number;
  is_connected: boolean;
  oauth_connected?: boolean;
  last_synced_at?: string | null;
  backend_offline?: boolean;
}

export interface YouTubeQueueItem {
  id: number;
  drive_file_id?: string | null;
  file_name: string;
  product_sku?: string | null;
  product_name: string;
  video_title: string;
  description: string;
  first_comment?: string | null;
  ig_comment_id?: string | null;
  fb_comment_id?: string | null;
  ai_analyzed?: boolean;
  tags?: string | null;
  status: 'QUEUED' | 'UPLOADING' | 'PUBLISHED' | 'FAILED';
  scheduled_for: string;
  published_at?: string | null;
  youtube_video_id?: string | null;
  youtube_url?: string | null;
  ig_status?: 'PENDING' | 'PUBLISHED' | 'FAILED' | string;
  ig_media_id?: string | null;
  ig_url?: string | null;
  ig_published_at?: string | null;
  ig_error?: string | null;
  fb_status?: 'PENDING' | 'PUBLISHED' | 'FAILED' | string;
  fb_video_id?: string | null;
  fb_url?: string | null;
  fb_published_at?: string | null;
  fb_error?: string | null;
  created_at?: string;
}

export interface MetaStatus {
  status: 'NOT_CONNECTED' | 'CONNECTED' | 'TOKEN_INVALID' | string;
  connected: boolean;
  page_id?: string | null;
  page_name?: string | null;
  ig_user_id?: string | null;
  ig_username?: string | null;
  source: string;
  message: string;
  token_verified_at?: string | null;
}

export interface MultiPublishResult {
  status: 'SUCCESS' | 'PARTIAL' | 'ERROR' | string;
  item_id: number;
  results: Record<string, any>;
  errors: string[];
  item?: YouTubeQueueItem;
}

export interface YouTubeSyncResult {
  status: string;
  new_videos_found: number;
  total_queued: number;
  message: string;
}

export interface YouTubePublishResult {
  status: string;
  video_id?: number | null;
  youtube_video_id?: string | null;
  youtube_url?: string | null;
  video_title?: string | null;
  message: string;
}

export interface CampaignPost {
  id: number;
  campaign_id: number;
  day_number?: number;
  headline: string;
  content_english: string;
  content_telugu?: string;
  call_to_action: string;
  target_product_sku?: string;
  status: 'DRAFT' | 'APPROVED' | 'SCHEDULED' | 'PUBLISHED' | 'FAILED' | 'PAUSED';
  scheduled_for?: string;
  published_at?: string;
  verification_status: string;
}

export interface Campaign {
  id: number;
  title: string;
  objective: string;
  theme?: string;
  status: string;
  is_approved_by_user: boolean;
  approved_at?: string;
  posts: CampaignPost[];
}

export interface ReviewReplyDraft {
  id: number;
  reply_english: string;
  reply_telugu?: string;
  is_approved: boolean;
  status: string;
  approved_by?: string;
}

export interface Review {
  id: number;
  google_review_id: string;
  author_name: string;
  rating: number;
  comment?: string;
  create_time: string;
  sentiment: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  is_complaint: boolean;
  has_replied: boolean;
  origin?: 'GOOGLE_AUTHENTIC' | 'LOCAL_DIRECT';
  reply_drafts: ReviewReplyDraft[];
}

export interface KeywordTarget {
  id: number;
  keyword: string;
  intent: string;
  relevance_score: number;
  is_target: boolean;
  language: string;
}

export interface Competitor {
  id: number;
  competitor_name: string;
  location_area: string;
  public_category?: string;
  rating?: number;
  review_count: number;
  verified_status: string;
  notes?: string;
  website_url?: string;
  public_offers?: string;
  last_checked_at?: string;
  change_history_json?: string;
  confidence?: string;
}

export interface B2BLead {
  id: number;
  business_name: string;
  contact_person?: string;
  phone: string;
  business_type: string;
  location: string;
  product_interest?: string;
  status: 'NEW' | 'QUALIFIED' | 'CONTACTED' | 'INTERESTED' | 'QUOTATION_REQUESTED' | 'QUOTED' | 'CONVERTED' | 'NOT_INTERESTED' | 'FOLLOW_UP_REQUIRED' | 'LOST';
  assigned_owner?: string;
  lead_score?: number;
  segment?: string;
  last_interaction_at?: string;
  next_followup_at?: string;
  opted_out_whatsapp?: boolean;
  created_at: string;
}

export interface AutomationSettings {
  id: number;
  scheduled_publishing_enabled: boolean;
  emergency_kill_switch: boolean;
  posting_frequency_days: string;
  preferred_post_time: string;
  auto_generate_drafts: boolean;
  require_explicit_campaign_approval: boolean;
  require_explicit_review_approval: boolean;
  ga4_property_id?: string | null;
}

export interface AuditLogItem {
  id: number;
  action: string;
  actor: string;
  resource_type: string;
  resource_id?: string;
  details?: string;
  ip_address?: string;
  timestamp: string;
}

// Targeted Commercial Keywords for Rayachoty and Corridors
export const COMMERCIAL_TARGET_KEYWORDS: KeywordTarget[] = [
  { id: 1, keyword: "frozen food wholesale rayachoty", intent: "Commercial B2B", relevance_score: 98, is_target: true, language: "en" },
  { id: 2, keyword: "sudarshan fresh cream wholesale rayachoty", intent: "Commercial B2B", relevance_score: 96, is_target: true, language: "en" },
  { id: 3, keyword: "habit baby corn button mushroom wholesale rayachoty", intent: "Commercial B2B", relevance_score: 95, is_target: true, language: "en" },
  { id: 4, keyword: "french fries wholesale rayachoty", intent: "Commercial B2B", relevance_score: 95, is_target: true, language: "en" },
  { id: 5, keyword: "milky mist cheese wholesale rayachoty", intent: "Commercial B2B", relevance_score: 94, is_target: true, language: "en" },
  { id: 6, keyword: "meal time dark soya sauce red chilli sauce rayachoty", intent: "Commercial B2B", relevance_score: 94, is_target: true, language: "en" },
  { id: 7, keyword: "sliced jalapenos wholesale rayachoty", intent: "Commercial B2B", relevance_score: 93, is_target: true, language: "en" },
  { id: 8, keyword: "delmonte foodcraft chocolate syrup rayachoty", intent: "Commercial B2B", relevance_score: 92, is_target: true, language: "en" },
  { id: 9, keyword: "mozzarella cheese supplier rayachoty", intent: "Commercial B2B", relevance_score: 92, is_target: true, language: "en" },
  { id: 10, keyword: "green chilli sauce culinary sauce wholesale rayachoty", intent: "Commercial B2B", relevance_score: 91, is_target: true, language: "en" },
  { id: 11, keyword: "butter paper wholesale rayachoty", intent: "Commercial B2B", relevance_score: 90, is_target: true, language: "en" },
  { id: 12, keyword: "spic culinary sauce distributor rayachoty", intent: "Commercial B2B", relevance_score: 90, is_target: true, language: "en" },
  { id: 13, keyword: "rayachoti frozen foods agency", intent: "Local Direct", relevance_score: 89, is_target: true, language: "te-en" },
  { id: 14, keyword: "pizza base wholesale rayachoty", intent: "Commercial B2B", relevance_score: 88, is_target: true, language: "en" },
  { id: 15, keyword: "commercial white vinegar wholesale rayachoty", intent: "Commercial B2B", relevance_score: 88, is_target: true, language: "en" },
  { id: 16, keyword: "restaurant supplies rayachoty", intent: "Commercial B2B", relevance_score: 85, is_target: true, language: "en" },
  { id: 17, keyword: "chicken nuggets bulk rayachoty", intent: "Commercial B2B", relevance_score: 84, is_target: true, language: "en" },
  { id: 18, keyword: "butter paper kilo rate rayachoty", intent: "Commercial B2B", relevance_score: 82, is_target: true, language: "te-en" }
];

// API methods
export const api = {
  getProfile: async (): Promise<BusinessProfile> => {
    const res = await authFetch(`${BASE_URL}/business-info/profile`);
    return parseJson<BusinessProfile>(res, 'Failed to fetch business profile');
  },
  updateProfile: async (data: Partial<BusinessProfile>): Promise<BusinessProfile> => {
    const res = await authFetch(`${BASE_URL}/business-info/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return parseJson<BusinessProfile>(res, 'Failed to update business profile');
  },
  listSkus: async (): Promise<CatalogSKU[]> => {
    const res = await authFetch(`${BASE_URL}/business-info/skus`);
    return parseJson<CatalogSKU[]>(res, 'Failed to fetch product catalog');
  },
  addSku: async (data: Partial<CatalogSKU>): Promise<CatalogSKU> => {
    const res = await authFetch(`${BASE_URL}/business-info/skus`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return parseJson<CatalogSKU>(res, 'Failed to create catalog SKU');
  },
  updateSku: async (id: number, data: Partial<CatalogSKU>): Promise<CatalogSKU> => {
    const res = await authFetch(`${BASE_URL}/business-info/skus/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return parseJson<CatalogSKU>(res, 'Failed to update catalog SKU');
  },
  deleteSku: async (id: number): Promise<void> => {
    const res = await authFetch(`${BASE_URL}/business-info/skus/${id}`, { method: 'DELETE' });
    await parseJson(res, 'Failed to delete catalog SKU');
  },
  listServiceAreas: async (): Promise<ServiceArea[]> => {
    const res = await authFetch(`${BASE_URL}/business-info/service-areas`);
    return parseJson<ServiceArea[]>(res, 'Failed to fetch service areas');
  },
  addServiceArea: async (data: { area_name: string; is_primary?: boolean; delivery_frequency?: string; notes?: string }): Promise<ServiceArea> => {
    const res = await authFetch(`${BASE_URL}/business-info/service-areas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return parseJson<ServiceArea>(res, 'Failed to add service area');
  },
  deleteServiceArea: async (areaId: number): Promise<void> => {
    const res = await authFetch(`${BASE_URL}/business-info/service-areas/${areaId}`, { method: 'DELETE' });
    await parseJson(res, 'Failed to delete service area');
  },
  listCampaigns: async (): Promise<Campaign[]> => {
    const res = await authFetch(`${BASE_URL}/campaigns`);
    return parseJson<Campaign[]>(res, 'Failed to fetch campaigns');
  },
  approveCampaign: async (id: number): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/campaigns/${id}/approve`, { method: 'POST' });
    return parseJson(res, 'Failed to approve campaign');
  },
  createCampaignPost: async (campaignId: number, data: Partial<CampaignPost>): Promise<CampaignPost> => {
    const res = await authFetch(`${BASE_URL}/campaigns/${campaignId}/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return parseJson<CampaignPost>(res, 'Failed to create campaign post');
  },
  updateCampaignPost: async (postId: number, data: Partial<CampaignPost>): Promise<CampaignPost> => {
    const res = await authFetch(`${BASE_URL}/campaigns/posts/${postId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return parseJson<CampaignPost>(res, 'Failed to update campaign post');
  },
  deleteCampaignPost: async (postId: number): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/campaigns/posts/${postId}`, { method: 'DELETE' });
    return parseJson(res, 'Failed to delete campaign post');
  },
  generatePost: async (theme: string, target_sku?: string, language_mode: string = 'bilingual'): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/campaigns/generate-post?theme=${encodeURIComponent(theme)}&target_sku=${encodeURIComponent(target_sku || '')}&language_mode=${encodeURIComponent(language_mode)}`, { method: 'POST' });
    return parseJson(res, 'Failed to generate post');
  },
  triggerPublishCycle: async (): Promise<PublishCycleResult> => {
    const res = await authFetch(`${BASE_URL}/campaigns/trigger-publish-cycle`, { method: 'POST' });
    return parseJson<PublishCycleResult>(res, 'Failed to execute publishing cycle');
  },
  listReviews: async (): Promise<Review[]> => {
    const res = await authFetch(`${BASE_URL}/reviews`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: Failed to load reviews from backend`);
    }
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  },
  syncReviews: async (): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/reviews/sync`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || data.message || `HTTP ${res.status}: Failed to sync reviews with Google`);
    }
    return data;
  },
  createTestReview: async (authorName?: string, rating?: number, comment?: string): Promise<any> => {
    const params = new URLSearchParams();
    if (authorName) params.append('author_name', authorName);
    if (rating) params.append('rating', rating.toString());
    if (comment) params.append('comment', comment);
    const res = await authFetch(`${BASE_URL}/reviews/test-review?${params.toString()}`, { method: 'POST' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: Backend failed to create review draft`);
    }
    return await res.json();
  },
  approveReviewReply: async (draftId: number, replyText: string, approverName: string = 'Admin'): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/reviews/reply/${draftId}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply_text: replyText, approver_name: approverName })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `HTTP ${res.status}: Failed to approve/publish review reply`);
    }
    return data;
  },
  regenerateReviewReply: async (draftId: number): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/reviews/reply/${draftId}/regenerate`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `HTTP ${res.status}: Failed to regenerate reply`);
    }
    return data;
  },
  getGoogleStatus: async (): Promise<any> => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      const res = await authFetch(`${BASE_URL}/google/status`, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        return await res.json();
      }
    } catch {}
    return {
      status: 'API_ERROR',
      connected: false,
      mode: 'BACKEND_UNREACHABLE',
      is_verified: false,
      is_live: false,
      is_simulated: false,
      account_id: null,
      location_id: null,
      account_email: null,
      location_name: null,
      message: 'Backend service is unreachable. Cannot verify Google Business Profile connection.'
    };
  },
  getGoogleAuthorizeUrl: async (includeYoutube: boolean = false, includeAnalytics: boolean = false): Promise<{ authorization_url: string; state: string }> => {
    const qs = new URLSearchParams();
    if (includeYoutube) qs.set('include_youtube', 'true');
    if (includeAnalytics) qs.set('include_analytics', 'true');
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await authFetch(`${BASE_URL}/google/authorize${query}`);
    return parseJson<{ authorization_url: string; state: string }>(res, 'Failed to get Google authorization URL');
  },
  disconnectGoogle: async (): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/google/disconnect`, { method: 'DELETE' });
    return parseJson(res, 'Failed to disconnect Google OAuth');
  },
  listGoogleLocations: async (): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/google/locations`);
    return parseJson(res, 'Failed to discover Google locations');
  },
  getGooglePerformance: async (forceState?: string): Promise<any> => {
    try {
      const query = forceState ? `?force_state=${encodeURIComponent(forceState)}` : '';
      const res = await authFetch(`${BASE_URL}/google/performance${query}`);
      if (!res.ok) {
        return { status: 'API_ERROR', is_live: false, metrics: null, error_message: `HTTP ${res.status}: ${res.statusText}` };
      }
      const data = await res.json();
      // Reject unverified static mock numbers from legacy backend versions (<1.0.4)
      if (
        !data.api_verified &&
        data.metrics &&
        data.metrics.search_impressions_mobile === 140 &&
        data.metrics.maps_impressions_mobile === 210 &&
        data.metrics.website_clicks === 42
      ) {
        return {
          status: 'NOT_CONNECTED',
          is_live: false,
          is_simulated: false,
          metrics: null,
          search_keywords_top: [],
          source: 'None (Google Business Profile Performance API Not Verified)',
          date_range: 'Past 30 Days',
          notice: 'Live Google Performance API metrics require an active OAuth session with businessprofileperformance.googleapis.com enabled.',
          actionable_instruction: 'Enable Google Business Profile Performance API in Google Cloud Console and re-authorize Google OAuth.'
        };
      }
      return data;
    } catch (err: any) {
      return { status: 'API_ERROR', is_live: false, metrics: null, error_message: err.message || 'Backend service unreachable' };
    }
  },
  listKeywords: async (): Promise<KeywordTarget[]> => {
    const res = await authFetch(`${BASE_URL}/seo/keywords`);
    return parseJson<KeywordTarget[]>(res, 'Failed to load SEO keywords');
  },
  createKeyword: async (payload: { keyword: string; intent?: string; relevance_score?: number; language?: string }): Promise<KeywordTarget> => {
    const res = await authFetch(`${BASE_URL}/seo/keywords`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return parseJson<KeywordTarget>(res, 'Failed to add keyword');
  },
  deleteKeyword: async (kwId: number): Promise<void> => {
    const res = await authFetch(`${BASE_URL}/seo/keywords/${kwId}`, { method: 'DELETE' });
    await parseJson(res, 'Failed to delete keyword');
  },
  listCompetitors: async (): Promise<Competitor[]> => {
    const res = await authFetch(`${BASE_URL}/seo/competitors`);
    return parseJson<Competitor[]>(res, 'Failed to load competitors');
  },
  createCompetitor: async (payload: {
    competitor_name: string;
    location_area: string;
    public_category?: string;
    rating?: number | null;
    review_count?: number;
    website_url?: string;
    notes?: string;
  }): Promise<Competitor> => {
    const res = await authFetch(`${BASE_URL}/seo/competitors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return parseJson<Competitor>(res, 'Failed to save competitor');
  },
  updateCompetitor: async (id: number, payload: Partial<Competitor>): Promise<Competitor> => {
    const res = await authFetch(`${BASE_URL}/seo/competitors/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return parseJson<Competitor>(res, 'Failed to update competitor');
  },
  deleteCompetitor: async (id: number): Promise<void> => {
    const res = await authFetch(`${BASE_URL}/seo/competitors/${id}`, { method: 'DELETE' });
    await parseJson(res, 'Failed to delete competitor');
  },
  getSeoAudit: async (): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/seo/audit`);
    return parseJson(res, 'Failed to load SEO audit');
  },
  listLeads: async (): Promise<B2BLead[]> => {
    const res = await authFetch(`${BASE_URL}/leads`);
    return parseJson<B2BLead[]>(res, 'Failed to load leads');
  },
  createLead: async (data: Partial<B2BLead>): Promise<B2BLead> => {
    const res = await fetch(`${BASE_URL}/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return parseJson<B2BLead>(res, 'Failed to record lead');
  },
  updateLead: async (id: number, data: Partial<B2BLead>): Promise<B2BLead> => {
    const res = await authFetch(`${BASE_URL}/leads/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return parseJson<B2BLead>(res, 'Failed to update lead');
  },
  deleteLead: async (id: number): Promise<void> => {
    const res = await authFetch(`${BASE_URL}/leads/${id}`, { method: 'DELETE' });
    await parseJson(res, 'Failed to delete lead');
  },
  triggerLeadReviewRequest: async (leadId: number): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/leads/${leadId}/trigger-review-request`, { method: 'POST' });
    return parseJson(res, 'Failed to build lead review request');
  },
  getAutomationSettings: async (): Promise<AutomationSettings> => {
    const res = await authFetch(`${BASE_URL}/automation/settings`);
    return parseJson<AutomationSettings>(res, 'Failed to load safety settings');
  },
  updateAutomationSettings: async (data: Partial<AutomationSettings>): Promise<AutomationSettings> => {
    const res = await authFetch(`${BASE_URL}/automation/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return parseJson<AutomationSettings>(res, 'Failed to save safety settings');
  },
  toggleKillSwitch: async (active: boolean): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/automation/kill-switch?active=${active}`, { method: 'POST' });
    return parseJson(res, 'Failed to toggle kill switch');
  },
  getAuditLogs: async (params?: { limit?: number; offset?: number; action?: string; resource_type?: string }): Promise<AuditLogItem[]> => {
    const qs = new URLSearchParams();
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.offset) qs.set('offset', String(params.offset));
    if (params?.action) qs.set('action', params.action);
    if (params?.resource_type) qs.set('resource_type', params.resource_type);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    const res = await authFetch(`${BASE_URL}/automation/audit-logs${query}`);
    return parseJson<AuditLogItem[]>(res, 'Failed to load audit logs');
  },
  getAILogs: async (limit: number = 50): Promise<any[]> => {
    const res = await authFetch(`${BASE_URL}/automation/ai-logs?limit=${limit}`);
    return parseJson<any[]>(res, 'Failed to load AI generation logs');
  },
  getIntegrationLogs: async (limit: number = 60): Promise<any[]> => {
    const res = await authFetch(`${BASE_URL}/automation/integration-logs?limit=${limit}`);
    return parseJson<any[]>(res, 'Failed to load integration logs');
  },
  getWorkerStatus: async (): Promise<any[]> => {
    const res = await authFetch(`${BASE_URL}/automation/worker-status`);
    return parseJson<any[]>(res, 'Failed to load worker status');
  },
  generateReviewRequest: async (payload: {
    customer_name: string;
    cafe_name: string;
    mandal_town: string;
    phone_number?: string;
    products?: string[];
  }): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/reviews/generate-request`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return parseJson(res, 'Failed to generate review request');
  },
  getReviewTemplates: async (): Promise<any[]> => {
    const res = await authFetch(`${BASE_URL}/reviews/request-templates`);
    return parseJson<any[]>(res, 'Failed to load review templates');
  },
  getGoogleQnA: async (): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/seo/qna`);
    return parseJson(res, 'Failed to load FAQ entries');
  },
  seedGoogleQnA: async (): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/seo/qna/seed`, { method: 'POST' });
    return parseJson(res, 'Failed to seed FAQ entries');
  },
  createGoogleQnA: async (payload: { question: string; answer: string; category?: string; target_keywords?: string[] }): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/seo/qna`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return parseJson(res, 'Failed to save FAQ entry');
  },
  deleteGoogleQnA: async (id: number): Promise<void> => {
    const res = await authFetch(`${BASE_URL}/seo/qna/${id}`, { method: 'DELETE' });
    await parseJson(res, 'Failed to delete FAQ entry');
  },
  publishPostNow: async (postId: number): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/campaigns/posts/${postId}/publish-now`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `HTTP ${res.status}: Failed to publish post to Google Business Profile`);
    }
    return data;
  },
  getYouTubeSettings: async (): Promise<YouTubeDriveSetting> => {
    try {
      const res = await authFetch(`${BASE_URL}/youtube/settings`);
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn("YouTube settings fetch error", e);
    }
    return {
      folder_id: "1Bm_WjSGQb_KQSRz6i08DSsp2mtzOborn",
      folder_name: "RAIS_Daily_Promotion_Videos",
      auto_publish_daily: false,
      daily_publish_hour: 10,
      is_connected: false,
      oauth_connected: false,
      backend_offline: true
    };
  },
  updateYouTubeSettings: async (payload: Partial<YouTubeDriveSetting>): Promise<YouTubeDriveSetting> => {
    const res = await authFetch(`${BASE_URL}/youtube/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `HTTP ${res.status}: Failed to save YouTube Drive settings`);
    }
    return data;
  },
  listYouTubeQueue: async (): Promise<YouTubeQueueItem[]> => {
    try {
      const res = await authFetch(`${BASE_URL}/youtube/queue`);
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn("YouTube queue fetch error", e);
    }
    return [];
  },
  updateYouTubeQueueItem: async (itemId: number, payload: Partial<YouTubeQueueItem>): Promise<YouTubeQueueItem> => {
    const res = await authFetch(`${BASE_URL}/youtube/queue/${itemId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `HTTP ${res.status}: Failed to update queued video`);
    }
    return data;
  },
  deleteYouTubeQueueItem: async (itemId: number): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/youtube/queue/${itemId}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `HTTP ${res.status}: Failed to delete queued video`);
    }
    return data;
  },
  syncGoogleDrive: async (): Promise<YouTubeSyncResult> => {
    const res = await authFetch(`${BASE_URL}/youtube/sync-drive`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `HTTP ${res.status}: Drive sync endpoint unavailable on backend`);
    }
    return data;
  },
  publishNextYouTubeVideo: async (): Promise<YouTubePublishResult> => {
    const res = await authFetch(`${BASE_URL}/youtube/publish-next`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `HTTP ${res.status}: Failed to publish video to YouTube`);
    }
    return data;
  },
  publishYouTubeItem: async (itemId: number): Promise<YouTubePublishResult> => {
    const res = await authFetch(`${BASE_URL}/youtube/publish-item/${itemId}`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `HTTP ${res.status}: Failed to publish queued video`);
    }
    return data;
  },
  clearYouTubeQueue: async (): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/youtube/queue/clear`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `HTTP ${res.status}: Failed to clear queue`);
    }
    return data;
  },
  getYouTubeSetupGuide: async (): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/youtube/setup-guide`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: Failed to load setup guide`);
    }
    return res.json();
  },
  getMetaStatus: async (): Promise<MetaStatus> => {
    try {
      const res = await authFetch(`${BASE_URL}/meta/status`);
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn("Meta status fetch error", e);
    }
    return {
      status: 'NOT_CONNECTED',
      connected: false,
      page_id: null,
      page_name: null,
      ig_user_id: null,
      ig_username: null,
      source: 'none',
      message: 'Backend unavailable or Meta Page Access Token not connected yet.',
      token_verified_at: null
    };
  },
  connectMeta: async (payload: { access_token: string; page_id?: string; ig_user_id?: string }): Promise<MetaStatus> => {
    const res = await authFetch(`${BASE_URL}/meta/connect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `HTTP ${res.status}: Meta connection verification failed`);
    }
    return data;
  },
  disconnectMeta: async (): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/meta/disconnect`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `HTTP ${res.status}: Failed to disconnect Meta account`);
    }
    return data;
  },
  getMetaSetupGuide: async (): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/meta/setup-guide`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: Failed to load Meta setup guide`);
    }
    return res.json();
  },
  publishMetaDriveItem: async (
    itemId: number,
    platforms: string[] = ['instagram', 'facebook']
  ): Promise<MultiPublishResult> => {
    const res = await authFetch(`${BASE_URL}/meta/publish-item/${itemId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ platforms })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `HTTP ${res.status}: Meta publishing failed`);
    }
    return data;
  },
  publishMultiPlatformItem: async (
    itemId: number,
    platforms?: string[]
  ): Promise<MultiPublishResult> => {
    const res = await authFetch(`${BASE_URL}/youtube/publish-multi/${itemId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: platforms ? JSON.stringify({ platforms }) : JSON.stringify({ platforms: ['youtube', 'instagram', 'facebook'] })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `HTTP ${res.status}: Multi-platform publishing failed`);
    }
    return data;
  },
  getDriveDownloadUrl: (driveFileId: string): string => {
    return `${BASE_URL}/youtube/download-drive/${encodeURIComponent(driveFileId)}`;
  },
  getAuthHeaders: (): Record<string, string> => AuthService.getAuthHeaders(),
  runYouTubeAutoPilot: async (): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/youtube/auto-run`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `HTTP ${res.status}: Auto-Pilot run failed`);
    }
    return data;
  },
  analyzeYouTubeQueueItem: async (itemId: number): Promise<YouTubeQueueItem> => {
    const res = await authFetch(`${BASE_URL}/youtube/queue/${itemId}/analyze`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || `HTTP ${res.status}: Video analysis failed`);
    }
    return data;
  },
  fetchDriveVideoBlobUrl: async (driveFileId: string): Promise<string> => {
    const res = await authFetch(`${BASE_URL}/youtube/download-drive/${encodeURIComponent(driveFileId)}`);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.detail || `HTTP ${res.status}: Failed to stream Drive video`);
    }
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  },
  listMediaAssets: async (): Promise<any[]> => {
    const res = await authFetch(`${BASE_URL}/media`);
    return parseJson<any[]>(res, 'Failed to load media library');
  },
  createMediaAsset: async (payload: {
    title: string;
    filename: string;
    file_path: string;
    category: string;
    caption?: string;
    tags?: string;
    sku?: string;
  }): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/media`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return parseJson(res, 'Failed to save media asset');
  },
  updateMediaAsset: async (assetId: number, payload: { title?: string; category?: string; caption?: string; tags?: string; sku?: string }): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/media/${assetId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return parseJson(res, 'Failed to update media asset');
  },
  deleteMediaAsset: async (assetId: number): Promise<void> => {
    const res = await authFetch(`${BASE_URL}/media/${assetId}`, { method: 'DELETE' });
    await parseJson(res, 'Failed to delete media asset');
  },
  getAnalyticsSummary: async (days: number = 30): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/analytics/summary?days=${days}`);
    return parseJson(res, 'Failed to load analytics summary');
  },
  getSocialAnalytics: async (): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/analytics/social`);
    return parseJson(res, 'Failed to load live social analytics');
  },
  // ==================== Central Automation & Workflows ====================
  getWorkflowTriggersMeta: async (): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/workflows/meta/triggers`);
    return parseJson(res, 'Failed to load workflow metadata');
  },
  listWorkflows: async (): Promise<any[]> => {
    const res = await authFetch(`${BASE_URL}/workflows`);
    return parseJson<any[]>(res, 'Failed to load workflows');
  },
  createWorkflow: async (payload: any): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/workflows`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return parseJson(res, 'Failed to create workflow');
  },
  updateWorkflow: async (workflowId: number, payload: any): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/workflows/${workflowId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return parseJson(res, 'Failed to update workflow');
  },
  runWorkflow: async (workflowId: number, payload: any = {}): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/workflows/${workflowId}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payload })
    });
    return parseJson(res, 'Failed to run workflow');
  },
  pauseWorkflow: async (workflowId: number): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/workflows/${workflowId}/pause`, { method: 'POST' });
    return parseJson(res, 'Failed to pause workflow');
  },
  resumeWorkflow: async (workflowId: number): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/workflows/${workflowId}/resume`, { method: 'POST' });
    return parseJson(res, 'Failed to resume workflow');
  },
  deleteWorkflow: async (workflowId: number): Promise<void> => {
    const res = await authFetch(`${BASE_URL}/workflows/${workflowId}`, { method: 'DELETE' });
    await parseJson(res, 'Failed to delete workflow');
  },
  listExecutions: async (limit: number = 50): Promise<any[]> => {
    const res = await authFetch(`${BASE_URL}/workflows/executions?limit=${limit}`);
    return parseJson<any[]>(res, 'Failed to load workflow executions');
  },
  getExecutionDetail: async (executionId: number): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/workflows/executions/${executionId}`);
    return parseJson(res, 'Failed to load execution detail');
  },
  retryExecution: async (executionId: number): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/workflows/executions/${executionId}/retry`, { method: 'POST' });
    return parseJson(res, 'Retry failed');
  },
  cancelExecution: async (executionId: number): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/workflows/executions/${executionId}/cancel`, { method: 'POST' });
    return parseJson(res, 'Failed to cancel execution');
  },
  listApprovals: async (status: string = 'PENDING'): Promise<any[]> => {
    const res = await authFetch(`${BASE_URL}/workflows/approvals?status=${encodeURIComponent(status)}`);
    return parseJson<any[]>(res, 'Failed to load workflow approvals');
  },
  approveWorkflowStep: async (approvalId: number, notes?: string): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/workflows/approvals/${approvalId}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes })
    });
    return parseJson(res, 'Failed to approve step');
  },
  rejectWorkflowStep: async (approvalId: number, notes?: string): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/workflows/approvals/${approvalId}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes })
    });
    return parseJson(res, 'Failed to reject step');
  },
  // ==================== Persistent Reels Video Studio ====================
  listReels: async (status: string = 'ALL'): Promise<any[]> => {
    const res = await authFetch(`${BASE_URL}/reels?status=${encodeURIComponent(status)}`);
    return parseJson<any[]>(res, 'Failed to load reels');
  },
  syncReelsFromDrive: async (): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/reels/sync-from-drive-queue`, { method: 'POST' });
    return parseJson(res, 'Failed to sync reels from Drive queue');
  },
  createReel: async (payload: any): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/reels`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return parseJson(res, 'Failed to create reel');
  },
  updateReel: async (reelId: number, payload: any): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/reels/${reelId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return parseJson(res, 'Failed to update reel');
  },
  approveReel: async (reelId: number): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/reels/${reelId}/approve`, { method: 'POST' });
    return parseJson(res, 'Failed to approve reel');
  },
  publishReel: async (reelId: number): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/reels/${reelId}/publish`, { method: 'POST' });
    return parseJson(res, 'Reel publish failed');
  },
  deleteReel: async (reelId: number): Promise<void> => {
    const res = await authFetch(`${BASE_URL}/reels/${reelId}`, { method: 'DELETE' });
    await parseJson(res, 'Failed to delete reel');
  },
  // ==================== Lead Discovery (Google Places) ====================
  listDiscoveries: async (): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/discovery`);
    return parseJson(res, 'Failed to load discovered businesses');
  },
  searchGooglePlaces: async (category: string, location: string): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/discovery/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, location })
    });
    return parseJson(res, 'Places search failed');
  },
  convertDiscoveryToCrm: async (discoveryId: number): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/discovery/${discoveryId}/convert-to-crm`, { method: 'POST' });
    return parseJson(res, 'Failed to convert business to CRM lead');
  },
  // ==================== Enhanced CRM & Enquiries ====================
  listCrmLeads: async (params?: { segment?: string; status?: string; q?: string }): Promise<any[]> => {
    const qs = new URLSearchParams();
    if (params?.segment) qs.set('segment', params.segment);
    if (params?.status) qs.set('status', params.status);
    if (params?.q) qs.set('q', params.q);
    const res = await authFetch(`${BASE_URL}/crm/leads?${qs.toString()}`);
    return parseJson<any[]>(res, 'Failed to load CRM leads');
  },
  listLeadInteractions: async (leadId: number): Promise<any[]> => {
    const res = await authFetch(`${BASE_URL}/crm/leads/${leadId}/interactions`);
    return parseJson<any[]>(res, 'Failed to load lead interactions');
  },
  addLeadInteraction: async (leadId: number, summary: string, channel: string = 'CRM'): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/crm/leads/${leadId}/interactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ summary, channel, direction: 'OUTBOUND' })
    });
    return parseJson(res, 'Failed to save interaction');
  },
  listEnquiries: async (): Promise<any[]> => {
    const res = await authFetch(`${BASE_URL}/crm/enquiries`);
    return parseJson<any[]>(res, 'Failed to load customer enquiries');
  },
  createEnquiry: async (payload: any): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/crm/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return parseJson(res, 'Failed to create enquiry');
  },
  buildQuotation: async (enquiryId: number): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/crm/enquiries/${enquiryId}/quotation`, { method: 'POST' });
    return parseJson(res, 'Failed to prepare quotation');
  },
  // ==================== WhatsApp Cloud API ====================
  getWhatsAppStatus: async (): Promise<any> => {
    try {
      const res = await authFetch(`${BASE_URL}/whatsapp/status`);
      if (res.ok) return await res.json();
    } catch {}
    return { connected: false, status: 'NOT_CONNECTED', message: 'Backend unreachable' };
  },
  connectWhatsApp: async (payload: { phone_number_id: string; access_token: string; waba_id?: string; verify_token?: string }): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/whatsapp/connect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return parseJson(res, 'WhatsApp connection failed');
  },
  listWhatsAppTemplates: async (): Promise<any[]> => {
    const res = await authFetch(`${BASE_URL}/whatsapp/templates`);
    return parseJson<any[]>(res, 'Failed to load WhatsApp templates');
  },
  listWhatsAppMessages: async (): Promise<any[]> => {
    const res = await authFetch(`${BASE_URL}/whatsapp/messages`);
    return parseJson<any[]>(res, 'Failed to load WhatsApp messages');
  },
  sendWhatsAppMessage: async (payload: { phone: string; body: string; lead_id?: number; template_name?: string; template_params?: string[] }): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/whatsapp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return parseJson(res, 'Failed to dispatch WhatsApp message');
  },
  // ==================== AI Assistant & Content Factory ====================
  askBusinessIntelligence: async (question: string): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/ai/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question })
    });
    return parseJson(res, 'AI assistant request failed');
  },
  generateContentFactory: async (payload: { channel: string; theme: string; target_sku?: string; language: string; variations?: number }): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/ai/content-factory`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return parseJson(res, 'Content generation failed');
  },
  // ==================== Integrations & SEO ====================
  getIntegrationsHealth: async (liveProbe: boolean = false): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/integrations/health?live_probe=${liveProbe}`);
    return parseJson(res, 'Failed to check integrations health');
  },
  getSearchConsoleData: async (): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/seo/search-console`);
    return parseJson(res, 'Failed to load Search Console data');
  },
  checkCompetitorSite: async (compId: number): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/seo/competitors/${compId}/check`, { method: 'POST' });
    return parseJson(res, 'Competitor check failed');
  },
  getGa4Analytics: async (days: number = 30): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/analytics/ga4?days=${days}`);
    return parseJson(res, 'Failed to load GA4 metrics');
  },
  getReviewTrends: async (): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/reviews/trends`);
    return parseJson(res, 'Failed to load review trends');
  },
  confirmEnquiry: async (enquiryId: number): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/crm/enquiries/${enquiryId}/confirm`, { method: 'POST' });
    return parseJson(res, 'Failed to confirm enquiry');
  },
  bulkImportLeads: async (items: any[]): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/crm/leads/bulk-import`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(items)
    });
    return parseJson(res, 'Bulk import failed');
  },
  downloadLeadsCsv: async (): Promise<string> => {
    const res = await authFetch(`${BASE_URL}/crm/leads/export.csv`);
    if (!res.ok) throw new Error('Failed to export leads CSV');
    return res.text();
  },
  handoverWhatsApp: async (phone: string, assigned_owner: string = 'Depot Sales Lead', notes?: string): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/whatsapp/handover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, assigned_owner, notes })
    });
    return parseJson(res, 'Human handover failed');
  },
  listMetaWebhookEvents: async (limit: number = 50): Promise<any[]> => {
    const res = await authFetch(`${BASE_URL}/meta/webhook-events?limit=${limit}`);
    return parseJson<any[]>(res, 'Failed to load Instagram/Meta inbox events');
  },
  replyMetaWebhookEvent: async (eventId: number, reply_text: string): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/meta/webhook-events/${eventId}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply_text })
    });
    return parseJson(res, 'Failed to dispatch Meta reply');
  },
  listInactiveBuyers: async (days: number = 14): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/crm/inactive-buyers?days=${days}`);
    return parseJson(res, 'Failed to check inactive buyers');
  },
  triggerInactiveBuyerAlerts: async (days: number = 14): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/crm/check-inactive-buyers?days=${days}`, { method: 'POST' });
    return parseJson(res, 'Failed to trigger re-order workflows');
  },
  triggerSchedulerTick: async (): Promise<any> => {
    const res = await authFetch(`${BASE_URL}/workflows/scheduler/tick`, { method: 'POST' });
    return parseJson(res, 'Scheduler tick failed');
  }
};

export const growthEngineApi = api;
export default api;
