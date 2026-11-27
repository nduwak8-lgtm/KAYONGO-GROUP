export type Language = 'pt' | 'en';

export interface LocalizedText {
  pt: string;
  en: string;
}

export interface LocalizedList {
  pt: string[];
  en: string[];
}

export type OperationalStatus =
  | 'planned'
  | 'in_development'
  | 'operational_prep'
  | 'operational'
  | 'suspended';

export type AdminRole = 'super_admin' | 'admin' | 'editor';

export type MediaCategory =
  | 'logos'
  | 'covers'
  | 'services'
  | 'facilities'
  | 'events'
  | 'ads'
  | 'apps'
  | 'general';

export type PromotionKind = 'ad' | 'event';
export type PromotionMediaType = 'image' | 'video' | 'news';
export type PromotionPlacement = 'hero' | 'feed' | 'both';

export interface PromotionItem {
  id: string;
  slug: string;
  kind: PromotionKind;
  media_type: PromotionMediaType;
  placement: PromotionPlacement;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  image_url: string;
  video_url: string;
  linked_news_id: string | null;
  target_url: string;
  cta_label: LocalizedText;
  event_date: string;
  event_location: string;
  unit_id: string | null;
  display_order: number;
  duration_seconds: number;
  is_featured: boolean;
  is_active: boolean;
  starts_at: string;
  ends_at: string;
  created_at: string;
  updated_at: string;
}

export interface CompanyProfileData {
  // Identificação empresarial
  legal_name: string;
  trade_name: string;
  nif: string;
  legal_form: string;
  commercial_reg_no: string;
  incorporation_date: string;
  share_capital: string;
  country_of_incorporation: string;
  corporate_purpose: LocalizedText;
  main_activity: LocalizedText;
  secondary_activities: LocalizedText;

  // Endereço e sede
  full_address: string;
  street: string;
  street_number: string;
  neighborhood: string;
  municipality: string;
  province: string;
  country: string;
  postal_code: string;
  latitude: string;
  longitude: string;
  map_embed_url: string;

  // Contactos
  phone_primary: string;
  phone_secondary: string;
  whatsapp: string;
  email_general: string;
  email_commercial: string;
  email_institutional: string;
  website: string;
  social_links: {
    linkedin: string;
    facebook: string;
    instagram: string;
    youtube: string;
    x: string;
  };

  // Identidade visual
  logo_main_url: string;
  logo_alt_url: string;
  company_symbol_url: string;
  favicon_url: string;
  hero_cover_url: string;
  institutional_photos: string[];

  // Informações institucionais
  slogan: LocalizedText;
  hero_message: LocalizedText;
  group_presentation: LocalizedText;
  history: LocalizedText;
  mission: LocalizedText;
  vision: LocalizedText;
  values: LocalizedText;
  strategic_objectives: LocalizedText;
  management_philosophy: LocalizedText;
  corporate_responsibility: LocalizedText;
  growth_strategy: LocalizedText;
}

export interface CompanyProfileRecord {
  id: string;
  published: CompanyProfileData;
  draft: CompanyProfileData | null;
  has_unpublished_draft: boolean;
  updated_at: string;
  updated_by: string;
}

export interface BusinessUnit {
  id: string;
  slug: string;
  name: LocalizedText;
  sector: LocalizedText;
  short_presentation: LocalizedText;
  description: LocalizedText;
  services_list: LocalizedList;
  objectives: LocalizedText;
  logo_url: string;
  cover_image_url: string;
  gallery: string[];
  contact_email: string;
  contact_phone: string;
  operational_status: OperationalStatus;
  is_visible: boolean;
  display_order: number;
  supported_languages: Language[];
  updated_at: string;
}

export interface ServiceItem {
  id: string;
  unit_id: string | null;
  category: LocalizedText;
  title: LocalizedText;
  description: LocalizedText;
  image_url: string;
  optional_price: string;
  contact_info: string;
  availability_status: 'available' | 'upcoming' | 'unavailable';
  is_visible: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface CmsPageContent {
  title: LocalizedText;
  subtitle: LocalizedText;
  body: LocalizedText;
  cover_image_url: string;
}

export interface CmsPage {
  id: string;
  slug: string;
  page_type: 'legal' | 'institutional' | 'custom';
  status: 'draft' | 'published';
  is_active: boolean;
  display_order: number;
  published: CmsPageContent;
  draft: CmsPageContent | null;
  has_unpublished_draft: boolean;
  updated_at: string;
}

export interface NewsArticle {
  id: string;
  slug: string;
  title: LocalizedText;
  summary: LocalizedText;
  content: LocalizedText;
  category: LocalizedText;
  cover_image_url: string;
  language_mode: 'both' | 'pt' | 'en';
  is_featured: boolean;
  status: 'draft' | 'scheduled' | 'published';
  published_at: string;
  scheduled_for: string;
  author_name: string;
  created_at: string;
  updated_at: string;
}

export interface AppVersionEntry {
  id: string;
  version: string;
  release_date: string;
  apk_size: string;
  download_url: string;
  changelog: LocalizedText;
  is_latest: boolean;
}

export interface AppHostingLinks {
  github_url: string;
  cloudflare_pages_url: string;
  firebase_url: string;
  netlify_url: string;
  google_play_url: string;
}

export interface AndroidApplication {
  id: string;
  slug: string;
  name: string;
  logo_url: string;
  cover_image_url: string;
  description: LocalizedText;
  current_version: string;
  last_updated: string;
  apk_size: string;
  min_android_version: string;
  download_url: string;
  hosting_links?: AppHostingLinks;
  install_instructions: LocalizedText;
  version_history: AppVersionEntry[];
  is_published: boolean;
  updated_at: string;
}

export interface MediaAsset {
  id: string;
  filename: string;
  url: string;
  category: MediaCategory;
  alt_text: LocalizedText;
  mime_type: string;
  size_bytes: number;
  uploaded_by: string;
  created_at: string;
}

export interface ContactMessage {
  id: string;
  sender_name: string;
  sender_email: string;
  sender_phone: string;
  subject: string;
  message: string;
  target_unit_id: string | null;
  language: Language;
  status: 'new' | 'read' | 'archived';
  created_at: string;
}

export interface JobOpportunity {
  id: string;
  title: LocalizedText;
  unit_id: string | null;
  department: LocalizedText;
  location: string;
  contract_type: LocalizedText;
  description: LocalizedText;
  requirements: LocalizedText;
  application_deadline: string;
  application_email: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminUserPublic {
  id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
}

export interface AuditLogEntry {
  id: string;
  user_id: string;
  user_email: string;
  user_role: AdminRole | 'system';
  entity_type: string;
  entity_id: string;
  action: 'create' | 'update' | 'delete' | 'publish' | 'draft' | 'login' | 'setup' | 'restore';
  summary: string;
  previous_snapshot: unknown | null;
  new_snapshot: unknown | null;
  created_at: string;
}

export interface SiteSettings {
  default_language: Language;
  seo_title_suffix: LocalizedText;
  seo_default_description: LocalizedText;
  google_analytics_id: string;
  google_search_console_meta: string;
  cookie_banner_enabled: boolean;
  maintenance_mode: boolean;
  updated_at: string;
}

export interface PublicPortalPayload {
  profile: CompanyProfileData;
  business_units: BusinessUnit[];
  services: ServiceItem[];
  pages: CmsPage[];
  news: NewsArticle[];
  promotions: PromotionItem[];
  applications: AndroidApplication[];
  jobs: JobOpportunity[];
  settings: SiteSettings;
}

export interface AdminBootstrapPayload {
  profile: CompanyProfileRecord;
  business_units: BusinessUnit[];
  services: ServiceItem[];
  pages: CmsPage[];
  news: NewsArticle[];
  promotions: PromotionItem[];
  applications: AndroidApplication[];
  media_library: MediaAsset[];
  contact_messages: ContactMessage[];
  job_opportunities: JobOpportunity[];
  admin_users: AdminUserPublic[];
  audit_logs: AuditLogEntry[];
  site_settings: SiteSettings;
}
