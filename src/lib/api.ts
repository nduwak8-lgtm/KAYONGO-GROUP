import type {
  AdminBootstrapPayload,
  AdminUserPublic,
  AndroidApplication,
  BusinessUnit,
  CmsPage,
  CompanyProfileData,
  CompanyProfileRecord,
  ContactMessage,
  JobOpportunity,
  Language,
  MediaAsset,
  MediaCategory,
  NewsArticle,
  PromotionItem,
  PublicPortalPayload,
  ServiceItem,
  SiteSettings,
} from '../types/cms';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data?.error || 'Request failed', res.status);
  }
  return data as T;
}

export const api = {
  // Public
  getPublicPortal(): Promise<PublicPortalPayload> {
    return requestJson<PublicPortalPayload>('/api/public/portal');
  },

  submitContact(payload: {
    sender_name: string;
    sender_email: string;
    sender_phone: string;
    subject: string;
    message: string;
    target_unit_id: string | null;
    language: Language;
    website_hp?: string;
  }): Promise<{ ok: boolean; mailto_url?: string }> {
    return requestJson<{ ok: boolean; mailto_url?: string }>('/api/public/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Auth
  getAuthStatus(): Promise<{ needsInitialSetup: boolean; bootstrapTokenRequired: boolean }> {
    return requestJson('/api/auth/status');
  },

  setupInitialAdmin(payload: {
    full_name: string;
    email: string;
    password: string;
    bootstrap_token?: string;
  }): Promise<{ token: string; user: { id: string; email: string; full_name: string; role: 'super_admin' } }> {
    return requestJson('/api/auth/setup-initial-admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(email: string, password: string): Promise<{
    token: string;
    user: { id: string; email: string; full_name: string; role: 'super_admin' | 'admin' | 'editor' };
  }> {
    return requestJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  requestReset(email: string): Promise<{ ok: boolean; message: string }> {
    return requestJson('/api/auth/request-reset', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  confirmReset(payload: {
    email: string;
    recovery_code: string;
    new_password: string;
  }): Promise<{ ok: boolean }> {
    return requestJson('/api/auth/confirm-reset', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Admin
  getAdminBootstrap(token: string): Promise<AdminBootstrapPayload> {
    return requestJson<AdminBootstrapPayload>('/api/admin/bootstrap', {}, token);
  },

  updateProfile(
    token: string,
    mode: 'draft' | 'publish' | 'discard',
    data?: CompanyProfileData
  ): Promise<CompanyProfileRecord> {
    return requestJson<CompanyProfileRecord>(
      '/api/admin/profile',
      { method: 'PUT', body: JSON.stringify({ mode, data }) },
      token
    );
  },

  createUnit(token: string, unit: Partial<BusinessUnit>): Promise<BusinessUnit> {
    return requestJson('/api/admin/units', { method: 'POST', body: JSON.stringify(unit) }, token);
  },

  updateUnit(token: string, id: string, unit: Partial<BusinessUnit>): Promise<BusinessUnit> {
    return requestJson(`/api/admin/units/${id}`, { method: 'PUT', body: JSON.stringify(unit) }, token);
  },

  deleteUnit(token: string, id: string): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/units/${id}`, { method: 'DELETE' }, token);
  },

  createService(token: string, service: Partial<ServiceItem>): Promise<ServiceItem> {
    return requestJson('/api/admin/services', { method: 'POST', body: JSON.stringify(service) }, token);
  },

  updateService(token: string, id: string, service: Partial<ServiceItem>): Promise<ServiceItem> {
    return requestJson(`/api/admin/services/${id}`, { method: 'PUT', body: JSON.stringify(service) }, token);
  },

  deleteService(token: string, id: string): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/services/${id}`, { method: 'DELETE' }, token);
  },

  createPage(
    token: string,
    payload: { slug: string; page_type: string; status: string; is_active: boolean; display_order: number; content: CmsPage['published'] }
  ): Promise<CmsPage> {
    return requestJson('/api/admin/pages', { method: 'POST', body: JSON.stringify(payload) }, token);
  },

  updatePage(
    token: string,
    id: string,
    payload: { slug: string; page_type: string; mode: 'draft' | 'publish'; is_active: boolean; display_order: number; content: CmsPage['published'] }
  ): Promise<CmsPage> {
    return requestJson(`/api/admin/pages/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, token);
  },

  deletePage(token: string, id: string): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/pages/${id}`, { method: 'DELETE' }, token);
  },

  createNews(token: string, article: Partial<NewsArticle>): Promise<NewsArticle> {
    return requestJson('/api/admin/news', { method: 'POST', body: JSON.stringify(article) }, token);
  },

  updateNews(token: string, id: string, article: Partial<NewsArticle>): Promise<NewsArticle> {
    return requestJson(`/api/admin/news/${id}`, { method: 'PUT', body: JSON.stringify(article) }, token);
  },

  deleteNews(token: string, id: string): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/news/${id}`, { method: 'DELETE' }, token);
  },

  createPromotion(token: string, promo: Partial<PromotionItem>): Promise<PromotionItem> {
    return requestJson('/api/admin/promotions', { method: 'POST', body: JSON.stringify(promo) }, token);
  },

  updatePromotion(token: string, id: string, promo: Partial<PromotionItem>): Promise<PromotionItem> {
    return requestJson(`/api/admin/promotions/${id}`, { method: 'PUT', body: JSON.stringify(promo) }, token);
  },

  deletePromotion(token: string, id: string): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/promotions/${id}`, { method: 'DELETE' }, token);
  },

  createApp(token: string, app: Partial<AndroidApplication>): Promise<AndroidApplication> {
    return requestJson('/api/admin/applications', { method: 'POST', body: JSON.stringify(app) }, token);
  },

  updateApp(token: string, id: string, app: Partial<AndroidApplication>): Promise<AndroidApplication> {
    return requestJson(`/api/admin/applications/${id}`, { method: 'PUT', body: JSON.stringify(app) }, token);
  },

  deleteApp(token: string, id: string): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/applications/${id}`, { method: 'DELETE' }, token);
  },

  uploadMedia(
    token: string,
    payload: {
      filename: string;
      mimeType: string;
      data: string;
      category: MediaCategory;
      alt_text: { pt: string; en: string };
    }
  ): Promise<MediaAsset> {
    return requestJson('/api/admin/media/upload', { method: 'POST', body: JSON.stringify(payload) }, token);
  },

  deleteMedia(token: string, id: string): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/media/${id}`, { method: 'DELETE' }, token);
  },

  updateMessageStatus(
    token: string,
    id: string,
    status: ContactMessage['status']
  ): Promise<ContactMessage> {
    return requestJson(`/api/admin/messages/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }, token);
  },

  deleteMessage(token: string, id: string): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/messages/${id}`, { method: 'DELETE' }, token);
  },

  createJob(token: string, job: Partial<JobOpportunity>): Promise<JobOpportunity> {
    return requestJson('/api/admin/jobs', { method: 'POST', body: JSON.stringify(job) }, token);
  },

  updateJob(token: string, id: string, job: Partial<JobOpportunity>): Promise<JobOpportunity> {
    return requestJson(`/api/admin/jobs/${id}`, { method: 'PUT', body: JSON.stringify(job) }, token);
  },

  deleteJob(token: string, id: string): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/jobs/${id}`, { method: 'DELETE' }, token);
  },

  createUser(
    token: string,
    payload: { email: string; full_name: string; role: 'super_admin' | 'admin' | 'editor'; password: string }
  ): Promise<AdminUserPublic> {
    return requestJson('/api/admin/users', { method: 'POST', body: JSON.stringify(payload) }, token);
  },

  updateUser(
    token: string,
    id: string,
    payload: Partial<{ full_name: string; role: 'super_admin' | 'admin' | 'editor'; is_active: boolean }>
  ): Promise<AdminUserPublic> {
    return requestJson(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, token);
  },

  issueUserRecovery(token: string, id: string): Promise<{ code: string; expires_at: string }> {
    return requestJson(`/api/admin/users/${id}/issue-recovery`, { method: 'POST' }, token);
  },

  deleteUser(token: string, id: string): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/users/${id}`, { method: 'DELETE' }, token);
  },

  restoreAuditSnapshot(token: string, auditId: string): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/audit/${auditId}/restore`, { method: 'POST' }, token);
  },

  updateSettings(token: string, settings: Partial<SiteSettings>): Promise<SiteSettings> {
    return requestJson('/api/admin/settings', { method: 'PUT', body: JSON.stringify(settings) }, token);
  },

  async downloadExport(token: string): Promise<void> {
    const res = await fetch('/api/admin/export', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new ApiError('Export failed', res.status);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kayongo-group-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },
};
