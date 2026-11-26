-- =============================================================================
-- KAYONGO GROUP — SUPABASE POSTGRESQL SCHEMA & RLS POLICIES
-- =============================================================================
-- Execute in Supabase SQL Editor to provision all 12 tables, RBAC helpers,
-- Row Level Security (RLS) policies, and Storage bucket rules.
-- =============================================================================

create extension if not exists "pgcrypto";

-- 10. admin_users (referenced by RLS helper)
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null,
  role text not null check (role in ('super_admin', 'admin', 'editor')),
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

-- Security helper: checks if current authenticated user holds one of the given active admin roles
create or replace function public.has_admin_role(allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where auth_user_id = auth.uid()
      and is_active = true
      and role = any(allowed_roles)
  );
$$;

-- 1. company_profile
create table if not exists public.company_profile (
  id text primary key default 'primary',
  published jsonb not null default '{}'::jsonb,
  draft jsonb,
  has_unpublished_draft boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by text
);

-- 2. business_units
create table if not exists public.business_units (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name jsonb not null,
  sector jsonb not null,
  short_presentation jsonb not null,
  description jsonb not null,
  services_list jsonb not null default '{"pt":[],"en":[]}'::jsonb,
  objectives jsonb not null,
  logo_url text not null default '',
  cover_image_url text not null default '',
  gallery jsonb not null default '[]'::jsonb,
  contact_email text not null default '',
  contact_phone text not null default '',
  operational_status text not null check (operational_status in ('planned','in_development','operational_prep','operational','suspended')),
  is_visible boolean not null default true,
  display_order integer not null default 0,
  supported_languages jsonb not null default '["pt","en"]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 3. services
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid references public.business_units(id) on delete set null,
  category jsonb not null,
  title jsonb not null,
  description jsonb not null,
  image_url text not null default '',
  optional_price text not null default '',
  contact_info text not null default '',
  availability_status text not null check (availability_status in ('available','upcoming','unavailable')),
  is_visible boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. pages
create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  page_type text not null check (page_type in ('legal','institutional','custom')),
  status text not null check (status in ('draft','published')),
  is_active boolean not null default true,
  display_order integer not null default 0,
  published jsonb not null,
  draft jsonb,
  has_unpublished_draft boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 5. news
create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title jsonb not null,
  summary jsonb not null,
  content jsonb not null,
  category jsonb not null,
  cover_image_url text not null default '',
  language_mode text not null check (language_mode in ('both','pt','en')),
  is_featured boolean not null default false,
  status text not null check (status in ('draft','scheduled','published')),
  published_at timestamptz,
  scheduled_for timestamptz,
  author_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. applications
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  logo_url text not null default '',
  cover_image_url text not null default '',
  description jsonb not null,
  current_version text not null default '1.0.0',
  last_updated date not null default current_date,
  apk_size text not null default '',
  min_android_version text not null default '',
  download_url text not null default '',
  hosting_links jsonb not null default '{}'::jsonb,
  install_instructions jsonb not null,
  version_history jsonb not null default '[]'::jsonb,
  is_published boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 7. media_library
create table if not exists public.media_library (
  id uuid primary key default gen_random_uuid(),
  filename text not null,
  url text not null,
  category text not null check (category in ('logos','covers','services','facilities','events','apps','general')),
  alt_text jsonb not null default '{"pt":"","en":""}'::jsonb,
  mime_type text not null,
  size_bytes integer not null default 0,
  uploaded_by text not null,
  created_at timestamptz not null default now()
);

-- 8. contact_messages
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  sender_name text not null,
  sender_email text not null,
  sender_phone text not null default '',
  subject text not null,
  message text not null,
  target_unit_id uuid references public.business_units(id) on delete set null,
  language text not null check (language in ('pt','en')),
  status text not null default 'new' check (status in ('new','read','archived')),
  created_at timestamptz not null default now()
);

-- 9. job_opportunities
create table if not exists public.job_opportunities (
  id uuid primary key default gen_random_uuid(),
  title jsonb not null,
  unit_id uuid references public.business_units(id) on delete set null,
  department jsonb not null,
  location text not null default '',
  contract_type jsonb not null,
  description jsonb not null,
  requirements jsonb not null,
  application_deadline date,
  application_email text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 11. audit_logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  user_email text not null,
  user_role text not null,
  entity_type text not null,
  entity_id text not null,
  action text not null,
  summary text not null,
  previous_snapshot jsonb,
  new_snapshot jsonb,
  created_at timestamptz not null default now()
);

-- 12. site_settings
create table if not exists public.site_settings (
  id text primary key default 'default',
  default_language text not null default 'pt' check (default_language in ('pt','en')),
  seo_title_suffix jsonb not null default '{"pt":"KAYONGO GROUP","en":"KAYONGO GROUP"}'::jsonb,
  seo_default_description jsonb not null default '{"pt":"","en":""}'::jsonb,
  google_analytics_id text not null default '',
  google_search_console_meta text not null default '',
  cookie_banner_enabled boolean not null default true,
  maintenance_mode boolean not null default false,
  updated_at timestamptz not null default now()
);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
alter table public.company_profile enable row level security;
alter table public.business_units enable row level security;
alter table public.services enable row level security;
alter table public.pages enable row level security;
alter table public.news enable row level security;
alter table public.applications enable row level security;
alter table public.media_library enable row level security;
alter table public.contact_messages enable row level security;
alter table public.job_opportunities enable row level security;
alter table public.admin_users enable row level security;
alter table public.audit_logs enable row level security;
alter table public.site_settings enable row level security;

-- Public read access for published institutional data
create policy "Public read company_profile" on public.company_profile for select using (true);
create policy "Public read visible units" on public.business_units for select using (is_visible = true or public.has_admin_role(array['super_admin','admin','editor']));
create policy "Public read visible services" on public.services for select using (is_visible = true or public.has_admin_role(array['super_admin','admin','editor']));
create policy "Public read published pages" on public.pages for select using ((status = 'published' and is_active = true) or public.has_admin_role(array['super_admin','admin','editor']));
create policy "Public read published news" on public.news for select using ((status = 'published') or public.has_admin_role(array['super_admin','admin','editor']));
create policy "Public read published apps" on public.applications for select using (is_published = true or public.has_admin_role(array['super_admin','admin','editor']));
create policy "Public read media" on public.media_library for select using (true);
create policy "Public read active jobs" on public.job_opportunities for select using (is_active = true or public.has_admin_role(array['super_admin','admin','editor']));
create policy "Public read settings" on public.site_settings for select using (true);

-- Public contact message submission only (never public read)
create policy "Public insert contact_messages" on public.contact_messages for insert with check (char_length(sender_name) > 1 and char_length(message) > 3);
create policy "Admins manage contact_messages" on public.contact_messages for all using (public.has_admin_role(array['super_admin','admin','editor']));

-- Content editors & admins can manage content tables
create policy "Content roles manage company_profile" on public.company_profile for all using (public.has_admin_role(array['super_admin','admin','editor']));
create policy "Content roles manage business_units" on public.business_units for all using (public.has_admin_role(array['super_admin','admin','editor']));
create policy "Content roles manage services" on public.services for all using (public.has_admin_role(array['super_admin','admin','editor']));
create policy "Content roles manage pages" on public.pages for all using (public.has_admin_role(array['super_admin','admin','editor']));
create policy "Content roles manage news" on public.news for all using (public.has_admin_role(array['super_admin','admin','editor']));
create policy "Content roles manage applications" on public.applications for all using (public.has_admin_role(array['super_admin','admin','editor']));
create policy "Content roles manage media" on public.media_library for all using (public.has_admin_role(array['super_admin','admin','editor']));
create policy "Content roles manage jobs" on public.job_opportunities for all using (public.has_admin_role(array['super_admin','admin','editor']));

-- Critical tables restricted to super_admin / admin
create policy "Admins read admin_users" on public.admin_users for select using (public.has_admin_role(array['super_admin','admin']));
create policy "Superadmin manage admin_users" on public.admin_users for all using (public.has_admin_role(array['super_admin']));
create policy "Admins read audit_logs" on public.audit_logs for select using (public.has_admin_role(array['super_admin','admin','editor']));
create policy "Admins insert audit_logs" on public.audit_logs for insert with check (public.has_admin_role(array['super_admin','admin','editor']));
create policy "Admins manage site_settings" on public.site_settings for all using (public.has_admin_role(array['super_admin','admin']));

-- Storage bucket for media uploads (create bucket "kayongo-media" as public in Supabase Dashboard)
insert into storage.buckets (id, name, public) values ('kayongo-media', 'kayongo-media', true)
on conflict (id) do nothing;

create policy "Public view kayongo-media" on storage.objects for select using (bucket_id = 'kayongo-media');
create policy "Authenticated admins upload kayongo-media" on storage.objects for insert with check (bucket_id = 'kayongo-media' and public.has_admin_role(array['super_admin','admin','editor']));
create policy "Authenticated admins delete kayongo-media" on storage.objects for delete using (bucket_id = 'kayongo-media' and public.has_admin_role(array['super_admin','admin']));
