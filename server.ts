import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs/promises';
import http from 'http';
import path from 'path';
import {
  createRateLimiter,
  hashPassword,
  requireAuth,
  requireRole,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { loadDatabase, mutateDatabase } from './server/store.ts';
import type { DatabaseSchema } from './server/seed.ts';
import type {
  AdminRole,
  AndroidApplication,
  AppHostingLinks,
  AppVersionEntry,
  AuditLogEntry,
  BusinessUnit,
  CmsPage,
  CompanyProfileData,
  JobOpportunity,
  MediaAsset,
  MediaCategory,
  NewsArticle,
  PromotionItem,
  PromotionKind,
  PromotionMediaType,
  PromotionPlacement,
  ServiceItem,
} from './src/types/cms.ts';

function readCliArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  const eq = process.argv.find((arg) => arg.startsWith(`${flag}=`));
  return eq ? eq.slice(flag.length + 1) : undefined;
}

const PORT = Number(readCliArg('--port') || process.env.PORT) || 3000;
const HOST = readCliArg('--host') || process.env.HOST || '0.0.0.0';
const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB images
const MAX_VIDEO_UPLOAD_BYTES = 25 * 1024 * 1024; // 25MB videos

function sanitizeSlug(input: string, fallback: string): string {
  const cleaned = input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || fallback;
}

function isSafeUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/')) return !url.startsWith('//');
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeUrl(url: unknown): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  return isSafeUrl(trimmed) ? trimmed : '';
}

function sanitizeString(val: unknown, maxLen = 10000): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeLocalized(val: unknown, maxLen = 15000): { pt: string; en: string } {
  if (!val || typeof val !== 'object') return { pt: '', en: '' };
  const record = val as Record<string, unknown>;
  return {
    pt: sanitizeString(record.pt, maxLen),
    en: sanitizeString(record.en, maxLen),
  };
}

function addAuditEntry(
  db: DatabaseSchema,
  actor: { id: string; email: string; role: AdminRole | 'system' },
  entityType: string,
  entityId: string,
  action: AuditLogEntry['action'],
  summary: string,
  previousSnapshot: unknown = null,
  newSnapshot: unknown = null
): void {
  const entry: AuditLogEntry = {
    id: crypto.randomUUID(),
    user_id: actor.id,
    user_email: actor.email,
    user_role: actor.role,
    entity_type: entityType,
    entity_id: entityId,
    action,
    summary,
    previous_snapshot: previousSnapshot ? JSON.parse(JSON.stringify(previousSnapshot)) : null,
    new_snapshot: newSnapshot ? JSON.parse(JSON.stringify(newSnapshot)) : null,
    created_at: new Date().toISOString(),
  };
  db.audit_logs.unshift(entry);
  if (db.audit_logs.length > 500) {
    db.audit_logs = db.audit_logs.slice(0, 500);
  }
}

function sanitizeHostingLinks(val: unknown): AppHostingLinks {
  const record = val && typeof val === 'object' ? (val as Record<string, unknown>) : {};
  return {
    github_url: sanitizeUrl(record.github_url),
    cloudflare_pages_url: sanitizeUrl(record.cloudflare_pages_url),
    firebase_url: sanitizeUrl(record.firebase_url),
    netlify_url: sanitizeUrl(record.netlify_url),
    google_play_url: sanitizeUrl(record.google_play_url),
  };
}

function normalizeAppVersions(app: Partial<AndroidApplication>): {
  current_version: string;
  last_updated: string;
  apk_size: string;
  download_url: string;
  version_history: AppVersionEntry[];
} {
  const history = Array.isArray(app.version_history) ? [...app.version_history] : [];
  if (history.length === 0 && app.current_version && sanitizeUrl(app.download_url)) {
    history.push({
      id: crypto.randomUUID(),
      version: sanitizeString(app.current_version, 40),
      release_date: sanitizeString(app.last_updated, 30) || new Date().toISOString().slice(0, 10),
      apk_size: sanitizeString(app.apk_size, 40),
      download_url: sanitizeUrl(app.download_url),
      changelog: { pt: 'Versão inicial publicada.', en: 'Initial published release.' },
      is_latest: true,
    });
  }

  // Sort by release_date desc, then version semver-like desc so oldest is never marked latest
  history.sort((a, b) => {
    const dateDiff = (b.release_date || '').localeCompare(a.release_date || '');
    if (dateDiff !== 0) return dateDiff;
    return (b.version || '').localeCompare(a.version || '', undefined, { numeric: true });
  });

  const normalized = history.map((entry, idx) => ({
    id: entry.id || crypto.randomUUID(),
    version: sanitizeString(entry.version, 40),
    release_date: sanitizeString(entry.release_date, 30),
    apk_size: sanitizeString(entry.apk_size, 40),
    download_url: sanitizeUrl(entry.download_url),
    changelog: sanitizeLocalized(entry.changelog, 2000),
    is_latest: idx === 0,
  }));

  const latest = normalized[0];
  return {
    current_version: latest ? latest.version : sanitizeString(app.current_version, 40),
    last_updated: latest ? latest.release_date : sanitizeString(app.last_updated, 30),
    apk_size: latest ? latest.apk_size : sanitizeString(app.apk_size, 40),
    download_url: latest ? latest.download_url : sanitizeUrl(app.download_url),
    version_history: normalized,
  };
}

function validateAndDecodeMedia(
  base64Data: string,
  mimeType: string
): { ext: string; buffer: Buffer } | { error: string } {
  const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
  const buffer = Buffer.from(cleanBase64, 'base64');

  if (mimeType === 'video/mp4') {
    if (buffer.length === 0 || buffer.length > MAX_VIDEO_UPLOAD_BYTES) {
      return { error: 'Video file must be between 1 byte and 25 MB.' };
    }
    const isMp4 = buffer.length >= 12 && buffer.toString('ascii', 4, 8) === 'ftyp';
    if (!isMp4) return { error: 'Invalid MP4 signature.' };
    return { ext: 'mp4', buffer };
  }

  if (mimeType === 'video/webm') {
    if (buffer.length === 0 || buffer.length > MAX_VIDEO_UPLOAD_BYTES) {
      return { error: 'Video file must be between 1 byte and 25 MB.' };
    }
    const isWebm =
      buffer.length >= 4 &&
      buffer[0] === 0x1a &&
      buffer[1] === 0x45 &&
      buffer[2] === 0xdf &&
      buffer[3] === 0xa3;
    if (!isWebm) return { error: 'Invalid WEBM signature.' };
    return { ext: 'webm', buffer };
  }

  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    return { error: 'File must be between 1 byte and 5 MB.' };
  }

  if (mimeType === 'image/png') {
    const isPng =
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47;
    if (!isPng) return { error: 'Invalid PNG signature.' };
    return { ext: 'png', buffer };
  }

  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
    const isJpg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    if (!isJpg) return { error: 'Invalid JPEG signature.' };
    return { ext: 'jpg', buffer };
  }

  if (mimeType === 'image/webp') {
    const isWebp =
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP';
    if (!isWebp) return { error: 'Invalid WEBP signature.' };
    return { ext: 'webp', buffer };
  }

  if (mimeType === 'image/x-icon' || mimeType === 'image/vnd.microsoft.icon') {
    return { ext: 'ico', buffer };
  }

  if (mimeType === 'image/svg+xml') {
    const svgText = buffer.toString('utf-8');
    if (!svgText.includes('<svg')) {
      return { error: 'Invalid SVG document.' };
    }
    // Strip scripts, foreignObject, inline event handlers, and javascript: URIs
    const sanitizedSvg = svgText
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
      .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, '')
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript:/gi, '');
    return { ext: 'svg', buffer: Buffer.from(sanitizedSvg, 'utf-8') };
  }

  return {
    error: 'Unsupported file format. Accepted: PNG, JPG, JPEG, WEBP, SVG, ICO, MP4, WEBM.',
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '36mb' }));
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Serve uploaded files safely
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));

  const authLimiter = createRateLimiter(15, 60 * 1000);
  const contactLimiter = createRateLimiter(8, 60 * 1000);

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'kayongo-group-portal' });
  });

  // Dynamic Sitemap XML
  app.get('/sitemap.xml', async (req, res) => {
    const db = await loadDatabase();
    const baseUrl =
      process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
        ? process.env.APP_URL.replace(/\/$/, '')
        : `${req.protocol}://${req.get('host')}`;

    const staticPaths = [
      '/pt/',
      '/en/',
      '/pt/sobre',
      '/en/about',
      '/pt/empresas',
      '/en/companies',
      '/pt/servicos',
      '/en/services',
      '/pt/noticias',
      '/en/news',
      '/pt/publicidades-eventos',
      '/en/events-promotions',
      '/pt/aplicacoes',
      '/en/apps',
      '/pt/carreiras',
      '/en/careers',
      '/pt/contactos',
      '/en/contact',
    ];

    const unitPaths = db.business_units
      .filter((u) => u.is_visible)
      .flatMap((u) => [`/pt/empresas/${u.slug}`, `/en/companies/${u.slug}`]);

    const newsPaths = db.news
      .filter((n) => n.status === 'published')
      .flatMap((n) => [`/pt/noticias/${n.slug}`, `/en/news/${n.slug}`]);

    const urls = [...staticPaths, ...unitPaths, ...newsPaths]
      .map((p) => `  <url><loc>${baseUrl}${p}</loc></url>`)
      .join('\n');

    res.setHeader('Content-Type', 'application/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
  });

  // Public Portal Data
  app.get('/api/public/portal', async (_req, res) => {
    const db = await loadDatabase();
    const nowIso = new Date().toISOString();

    const visibleUnits = [...db.business_units]
      .filter((u) => u.is_visible)
      .sort((a, b) => a.display_order - b.display_order);

    const visibleServices = [...db.services]
      .filter((s) => s.is_visible)
      .sort((a, b) => a.display_order - b.display_order);

    const publishedPages = [...db.pages]
      .filter((p) => p.is_active && p.status === 'published')
      .sort((a, b) => a.display_order - b.display_order);

    const publishedNews = [...db.news]
      .filter((n) => {
        if (n.status === 'published') return true;
        if (n.status === 'scheduled' && n.scheduled_for && n.scheduled_for <= nowIso) return true;
        return false;
      })
      .sort((a, b) => (b.published_at || b.created_at).localeCompare(a.published_at || a.created_at));

    const activePromotions = [...(db.promotions || [])]
      .filter((p) => {
        if (!p.is_active) return false;
        if (p.starts_at && p.starts_at > nowIso) return false;
        if (p.ends_at && p.ends_at < nowIso) return false;
        return true;
      })
      .sort((a, b) => a.display_order - b.display_order || b.created_at.localeCompare(a.created_at));

    const publishedApps = [...db.applications]
      .filter((a) => a.is_published)
      .map((a) => ({
        ...a,
        hosting_links: sanitizeHostingLinks(a.hosting_links),
        ...normalizeAppVersions(a),
      }));

    const activeJobs = [...db.job_opportunities]
      .filter((j) => j.is_active)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));

    res.json({
      profile: db.company_profile.published,
      business_units: visibleUnits,
      services: visibleServices,
      pages: publishedPages,
      news: publishedNews,
      promotions: activePromotions,
      applications: publishedApps,
      jobs: activeJobs,
      settings: db.site_settings,
    });
  });

  // Public Contact Form Submission
  app.post('/api/public/contact', contactLimiter, async (req, res) => {
    const sender_name = sanitizeString(req.body?.sender_name, 120);
    const sender_email = sanitizeString(req.body?.sender_email, 160).toLowerCase();
    const sender_phone = sanitizeString(req.body?.sender_phone, 40);
    const subject = sanitizeString(req.body?.subject, 200);
    const message = sanitizeString(req.body?.message, 4000);
    const target_unit_id = sanitizeString(req.body?.target_unit_id, 80) || null;
    const language = req.body?.language === 'en' ? 'en' : 'pt';
    const honeypot = sanitizeString(req.body?.website_hp, 100);

    // Silent drop if automated bot fills honeypot field
    if (honeypot) {
      res.status(201).json({ ok: true });
      return;
    }

    if (sender_name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sender_email) || message.length < 5) {
      res.status(400).json({ error: 'Please complete name, valid email, and message.' });
      return;
    }

    let mailtoUrl = '';
    await mutateDatabase((db) => {
      db.contact_messages.unshift({
        id: crypto.randomUUID(),
        sender_name,
        sender_email,
        sender_phone,
        subject: subject || (language === 'en' ? 'Institutional Contact' : 'Contacto Institucional'),
        message,
        target_unit_id,
        language,
        status: 'new',
        created_at: new Date().toISOString(),
      });

      const targetEmail =
        db.company_profile.published.email_institutional ||
        db.company_profile.published.email_general ||
        'nduwak8@gmail.com';
      const targetUnit = target_unit_id
        ? db.business_units.find((u) => u.id === target_unit_id)
        : undefined;
      const unitLabel = targetUnit
        ? targetUnit.name[language] || targetUnit.name.pt
        : language === 'en'
          ? 'KAYONGO GROUP (General)'
          : 'KAYONGO GROUP (Geral)';

      const mailSubject = `[KAYONGO GROUP] ${subject || (language === 'en' ? 'Institutional Contact' : 'Contacto Institucional')}`;
      const mailBody = [
        `${language === 'en' ? 'Name' : 'Nome'}: ${sender_name}`,
        `${language === 'en' ? 'Client Email' : 'E-mail do Cliente'}: ${sender_email}`,
        sender_phone ? `${language === 'en' ? 'Phone / WhatsApp' : 'Telefone / WhatsApp'}: ${sender_phone}` : '',
        `${language === 'en' ? 'Unit / Topic' : 'Unidade / Assunto'}: ${unitLabel}`,
        '',
        `${language === 'en' ? 'Message' : 'Mensagem'}:`,
        message,
      ]
        .filter((line) => line !== undefined)
        .join('\n');

      mailtoUrl = `mailto:${encodeURIComponent(targetEmail)}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(mailBody)}`;
    });

    res.status(201).json({ ok: true, mailto_url: mailtoUrl });
  });

  // Auth Status
  app.get('/api/auth/status', async (_req, res) => {
    const db = await loadDatabase();
    res.json({
      needsInitialSetup: db.admin_users.length === 0,
      bootstrapTokenRequired: Boolean(process.env.ADMIN_BOOTSTRAP_TOKEN),
    });
  });

  // One-time First Superadmin Setup (locks permanently once any admin exists)
  app.post('/api/auth/setup-initial-admin', authLimiter, async (req, res) => {
    const full_name = sanitizeString(req.body?.full_name, 120);
    const email = sanitizeString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const bootstrap_token = typeof req.body?.bootstrap_token === 'string' ? req.body.bootstrap_token : '';

    if (process.env.ADMIN_BOOTSTRAP_TOKEN && bootstrap_token !== process.env.ADMIN_BOOTSTRAP_TOKEN) {
      res.status(403).json({ error: 'Invalid bootstrap token.' });
      return;
    }

    if (full_name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10) {
      res.status(400).json({
        error: 'Provide full name, valid email, and a password of at least 10 characters.',
      });
      return;
    }

    const result = await mutateDatabase((db) => {
      if (db.admin_users.length > 0) {
        return { conflict: true as const };
      }
      const { hash, salt } = hashPassword(password);
      const userId = crypto.randomUUID();
      const now = new Date().toISOString();
      const newAdmin = {
        id: userId,
        email,
        full_name,
        role: 'super_admin' as const,
        password_hash: hash,
        password_salt: salt,
        is_active: true,
        reset_token_hash: null,
        reset_token_expires: null,
        last_login_at: now,
        created_at: now,
      };
      db.admin_users.push(newAdmin);
      addAuditEntry(
        db,
        { id: userId, email, role: 'super_admin' },
        'admin_users',
        userId,
        'setup',
        `Initial Super Administrator created (${email})`
      );
      return { conflict: false as const, user: newAdmin };
    });

    if (result.conflict) {
      res.status(409).json({ error: 'Initial administrator is already configured.' });
      return;
    }

    const token = signSessionToken({
      sub: result.user.id,
      email: result.user.email,
      role: result.user.role,
    });

    res.status(201).json({
      token,
      user: {
        id: result.user.id,
        email: result.user.email,
        full_name: result.user.full_name,
        role: result.user.role,
      },
    });
  });

  // Login
  app.post('/api/auth/login', authLimiter, async (req, res) => {
    const email = sanitizeString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const db = await loadDatabase();
    const user = db.admin_users.find((u) => u.email === email);
    if (!user || !user.is_active || !verifyPassword(password, user.password_hash, user.password_salt)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    await mutateDatabase((currentDb) => {
      const target = currentDb.admin_users.find((u) => u.id === user.id);
      if (target) {
        target.last_login_at = new Date().toISOString();
      }
      addAuditEntry(
        currentDb,
        { id: user.id, email: user.email, role: user.role },
        'session',
        user.id,
        'login',
        `Authenticated session started for ${user.email}`
      );
    });

    const token = signSessionToken({ sub: user.id, email: user.email, role: user.role });
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
      },
    });
  });

  // Password Recovery Request & Confirmation
  app.post('/api/auth/request-reset', authLimiter, async (req, res) => {
    const email = sanitizeString(req.body?.email, 160).toLowerCase();
    if (!email) {
      res.status(400).json({ error: 'Email is required.' });
      return;
    }

    await mutateDatabase((db) => {
      const user = db.admin_users.find((u) => u.email === email && u.is_active);
      if (user) {
        const rawCode = crypto.randomBytes(6).toString('hex').toUpperCase();
        user.reset_token_hash = crypto.createHash('sha256').update(rawCode).digest('hex');
        user.reset_token_expires = new Date(Date.now() + 30 * 60 * 1000).toISOString();
        addAuditEntry(
          db,
          { id: user.id, email: user.email, role: user.role },
          'admin_users',
          user.id,
          'update',
          `Password recovery requested for ${user.email}`
        );
      }
    });

    // Always respond uniformly to prevent account enumeration
    res.json({
      ok: true,
      message:
        'If the account exists, a recovery request has been logged. Contact your Super Administrator or use the configured ADMIN_BOOTSTRAP_TOKEN to confirm reset.',
    });
  });

  app.post('/api/auth/confirm-reset', authLimiter, async (req, res) => {
    const email = sanitizeString(req.body?.email, 160).toLowerCase();
    const recovery_code = sanitizeString(req.body?.recovery_code, 128);
    const new_password = typeof req.body?.new_password === 'string' ? req.body.new_password : '';

    if (!email || !recovery_code || new_password.length < 10) {
      res.status(400).json({ error: 'Provide email, recovery code, and new password (min 10 chars).' });
      return;
    }

    const ok = await mutateDatabase((db) => {
      const user = db.admin_users.find((u) => u.email === email && u.is_active);
      if (!user) return false;

      const matchesBootstrap =
        Boolean(process.env.ADMIN_BOOTSTRAP_TOKEN) &&
        recovery_code === process.env.ADMIN_BOOTSTRAP_TOKEN;

      const codeHash = crypto.createHash('sha256').update(recovery_code.toUpperCase()).digest('hex');
      const matchesUserToken =
        Boolean(user.reset_token_hash) &&
        Boolean(user.reset_token_expires) &&
        new Date(user.reset_token_expires!).getTime() > Date.now() &&
        user.reset_token_hash === codeHash;

      if (!matchesBootstrap && !matchesUserToken) {
        return false;
      }

      const { hash, salt } = hashPassword(new_password);
      user.password_hash = hash;
      user.password_salt = salt;
      user.reset_token_hash = null;
      user.reset_token_expires = null;

      addAuditEntry(
        db,
        { id: user.id, email: user.email, role: user.role },
        'admin_users',
        user.id,
        'update',
        `Password reset completed for ${user.email}`
      );
      return true;
    });

    if (!ok) {
      res.status(400).json({ error: 'Invalid or expired recovery code.' });
      return;
    }

    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.adminUser });
  });

  // Admin Bootstrap Data
  app.get('/api/admin/bootstrap', requireAuth, async (req: AuthenticatedRequest, res) => {
    const db = await loadDatabase();
    const safeUsers =
      req.adminUser!.role === 'editor'
        ? []
        : db.admin_users.map((u) => ({
            id: u.id,
            email: u.email,
            full_name: u.full_name,
            role: u.role,
            is_active: u.is_active,
            last_login_at: u.last_login_at,
            created_at: u.created_at,
          }));

    res.json({
      profile: db.company_profile,
      business_units: [...db.business_units].sort((a, b) => a.display_order - b.display_order),
      services: [...db.services].sort((a, b) => a.display_order - b.display_order),
      pages: [...db.pages].sort((a, b) => a.display_order - b.display_order),
      news: db.news,
      promotions: [...(db.promotions || [])].sort((a, b) => a.display_order - b.display_order),
      applications: db.applications.map((a) => ({
        ...a,
        hosting_links: sanitizeHostingLinks(a.hosting_links),
        ...normalizeAppVersions(a),
      })),
      media_library: db.media_library,
      contact_messages: db.contact_messages,
      job_opportunities: db.job_opportunities,
      admin_users: safeUsers,
      audit_logs: db.audit_logs.slice(0, 150),
      site_settings: db.site_settings,
    });
  });

  // Institutional Profile (Draft or Publish)
  app.put('/api/admin/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
    const mode = req.body?.mode === 'draft' ? 'draft' : req.body?.mode === 'discard' ? 'discard' : 'publish';
    const incoming = (req.body?.data || {}) as Partial<CompanyProfileData>;

    const updated = await mutateDatabase((db) => {
      const prevPublished = JSON.parse(JSON.stringify(db.company_profile.published));
      if (mode === 'discard') {
        db.company_profile.draft = null;
        db.company_profile.has_unpublished_draft = false;
        return db.company_profile;
      }

      const sanitized: CompanyProfileData = {
        legal_name: sanitizeString(incoming.legal_name, 200),
        trade_name: sanitizeString(incoming.trade_name, 200) || 'KAYONGO GROUP',
        nif: sanitizeString(incoming.nif, 60),
        legal_form: sanitizeString(incoming.legal_form, 120),
        commercial_reg_no: sanitizeString(incoming.commercial_reg_no, 120),
        incorporation_date: sanitizeString(incoming.incorporation_date, 40),
        share_capital: sanitizeString(incoming.share_capital, 100),
        country_of_incorporation: sanitizeString(incoming.country_of_incorporation, 100),
        corporate_purpose: sanitizeLocalized(incoming.corporate_purpose, 3000),
        main_activity: sanitizeLocalized(incoming.main_activity, 500),
        secondary_activities: sanitizeLocalized(incoming.secondary_activities, 1500),
        full_address: sanitizeString(incoming.full_address, 400),
        street: sanitizeString(incoming.street, 200),
        street_number: sanitizeString(incoming.street_number, 40),
        neighborhood: sanitizeString(incoming.neighborhood, 120),
        municipality: sanitizeString(incoming.municipality, 120),
        province: sanitizeString(incoming.province, 120),
        country: sanitizeString(incoming.country, 120),
        postal_code: sanitizeString(incoming.postal_code, 40),
        latitude: sanitizeString(incoming.latitude, 40),
        longitude: sanitizeString(incoming.longitude, 40),
        map_embed_url: sanitizeUrl(incoming.map_embed_url),
        phone_primary: sanitizeString(incoming.phone_primary, 40),
        phone_secondary: sanitizeString(incoming.phone_secondary, 40),
        whatsapp: sanitizeString(incoming.whatsapp, 40),
        email_general: sanitizeString(incoming.email_general, 160),
        email_commercial: sanitizeString(incoming.email_commercial, 160),
        email_institutional: sanitizeString(incoming.email_institutional, 160),
        website: sanitizeUrl(incoming.website),
        social_links: {
          linkedin: sanitizeUrl(incoming.social_links?.linkedin),
          facebook: sanitizeUrl(incoming.social_links?.facebook),
          instagram: sanitizeUrl(incoming.social_links?.instagram),
          youtube: sanitizeUrl(incoming.social_links?.youtube),
          x: sanitizeUrl(incoming.social_links?.x),
        },
        logo_main_url: sanitizeUrl(incoming.logo_main_url),
        logo_alt_url: sanitizeUrl(incoming.logo_alt_url),
        company_symbol_url: sanitizeUrl(incoming.company_symbol_url),
        favicon_url: sanitizeUrl(incoming.favicon_url),
        hero_cover_url: sanitizeUrl(incoming.hero_cover_url),
        institutional_photos: Array.isArray(incoming.institutional_photos)
          ? incoming.institutional_photos.map(sanitizeUrl).filter(Boolean).slice(0, 20)
          : [],
        slogan: sanitizeLocalized(incoming.slogan, 250),
        hero_message: sanitizeLocalized(incoming.hero_message, 1000),
        group_presentation: sanitizeLocalized(incoming.group_presentation, 5000),
        history: sanitizeLocalized(incoming.history, 8000),
        mission: sanitizeLocalized(incoming.mission, 3000),
        vision: sanitizeLocalized(incoming.vision, 3000),
        values: sanitizeLocalized(incoming.values, 3000),
        strategic_objectives: sanitizeLocalized(incoming.strategic_objectives, 4000),
        management_philosophy: sanitizeLocalized(incoming.management_philosophy, 4000),
        corporate_responsibility: sanitizeLocalized(incoming.corporate_responsibility, 4000),
        growth_strategy: sanitizeLocalized(incoming.growth_strategy, 4000),
      };

      const now = new Date().toISOString();
      if (mode === 'draft') {
        db.company_profile.draft = sanitized;
        db.company_profile.has_unpublished_draft = true;
        db.company_profile.updated_at = now;
        db.company_profile.updated_by = req.adminUser!.email;
        addAuditEntry(
          db,
          req.adminUser!,
          'company_profile',
          'primary',
          'draft',
          'Saved institutional profile draft',
          prevPublished,
          sanitized
        );
      } else {
        db.company_profile.published = sanitized;
        db.company_profile.draft = null;
        db.company_profile.has_unpublished_draft = false;
        db.company_profile.updated_at = now;
        db.company_profile.updated_by = req.adminUser!.email;
        addAuditEntry(
          db,
          req.adminUser!,
          'company_profile',
          'primary',
          'publish',
          'Published institutional profile updates',
          prevPublished,
          sanitized
        );
      }
      return db.company_profile;
    });

    res.json(updated);
  });

  // Business Units CRUD
  app.post('/api/admin/units', requireAuth, async (req: AuthenticatedRequest, res) => {
    const unit = await mutateDatabase((db) => {
      const b = req.body || {};
      const name = sanitizeLocalized(b.name, 160);
      const id = crypto.randomUUID();
      const newUnit: BusinessUnit = {
        id,
        slug: sanitizeSlug(b.slug || name.pt || name.en, `unit-${id.slice(0, 6)}`),
        name,
        sector: sanitizeLocalized(b.sector, 200),
        short_presentation: sanitizeLocalized(b.short_presentation, 600),
        description: sanitizeLocalized(b.description, 5000),
        services_list: {
          pt: Array.isArray(b.services_list?.pt)
            ? b.services_list.pt.map((s: unknown) => sanitizeString(s, 200)).filter(Boolean)
            : [],
          en: Array.isArray(b.services_list?.en)
            ? b.services_list.en.map((s: unknown) => sanitizeString(s, 200)).filter(Boolean)
            : [],
        },
        objectives: sanitizeLocalized(b.objectives, 3000),
        logo_url: sanitizeUrl(b.logo_url),
        cover_image_url: sanitizeUrl(b.cover_image_url),
        gallery: Array.isArray(b.gallery) ? b.gallery.map(sanitizeUrl).filter(Boolean).slice(0, 20) : [],
        contact_email: sanitizeString(b.contact_email, 160),
        contact_phone: sanitizeString(b.contact_phone, 40),
        operational_status: ['planned', 'in_development', 'operational_prep', 'operational', 'suspended'].includes(
          b.operational_status
        )
          ? b.operational_status
          : 'planned',
        is_visible: b.is_visible !== false,
        display_order: Number(b.display_order) || db.business_units.length + 1,
        supported_languages: Array.isArray(b.supported_languages) && b.supported_languages.length
          ? b.supported_languages.filter((l: unknown) => l === 'pt' || l === 'en')
          : ['pt', 'en'],
        updated_at: new Date().toISOString(),
      };
      db.business_units.push(newUnit);
      addAuditEntry(
        db,
        req.adminUser!,
        'business_units',
        id,
        'create',
        `Created business unit: ${newUnit.name.pt || newUnit.name.en}`,
        null,
        newUnit
      );
      return newUnit;
    });
    res.status(201).json(unit);
  });

  app.put('/api/admin/units/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const unitId = req.params.id;
    const updated = await mutateDatabase((db) => {
      const idx = db.business_units.findIndex((u) => u.id === unitId);
      if (idx === -1) return null;
      const prev = JSON.parse(JSON.stringify(db.business_units[idx]));
      const b = req.body || {};
      const name = sanitizeLocalized(b.name, 160);
      const next: BusinessUnit = {
        ...prev,
        slug: sanitizeSlug(b.slug || prev.slug, prev.slug),
        name,
        sector: sanitizeLocalized(b.sector, 200),
        short_presentation: sanitizeLocalized(b.short_presentation, 600),
        description: sanitizeLocalized(b.description, 5000),
        services_list: {
          pt: Array.isArray(b.services_list?.pt)
            ? b.services_list.pt.map((s: unknown) => sanitizeString(s, 200)).filter(Boolean)
            : prev.services_list.pt,
          en: Array.isArray(b.services_list?.en)
            ? b.services_list.en.map((s: unknown) => sanitizeString(s, 200)).filter(Boolean)
            : prev.services_list.en,
        },
        objectives: sanitizeLocalized(b.objectives, 3000),
        logo_url: sanitizeUrl(b.logo_url),
        cover_image_url: sanitizeUrl(b.cover_image_url),
        gallery: Array.isArray(b.gallery) ? b.gallery.map(sanitizeUrl).filter(Boolean).slice(0, 20) : [],
        contact_email: sanitizeString(b.contact_email, 160),
        contact_phone: sanitizeString(b.contact_phone, 40),
        operational_status: ['planned', 'in_development', 'operational_prep', 'operational', 'suspended'].includes(
          b.operational_status
        )
          ? b.operational_status
          : prev.operational_status,
        is_visible: typeof b.is_visible === 'boolean' ? b.is_visible : prev.is_visible,
        display_order: Number(b.display_order) || prev.display_order,
        supported_languages: Array.isArray(b.supported_languages) && b.supported_languages.length
          ? b.supported_languages.filter((l: unknown) => l === 'pt' || l === 'en')
          : prev.supported_languages,
        updated_at: new Date().toISOString(),
      };
      db.business_units[idx] = next;
      addAuditEntry(
        db,
        req.adminUser!,
        'business_units',
        unitId,
        'update',
        `Updated business unit: ${next.name.pt || next.name.en}`,
        prev,
        next
      );
      return next;
    });
    if (!updated) {
      res.status(404).json({ error: 'Business unit not found' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/units/:id', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
    const unitId = req.params.id;
    const removed = await mutateDatabase((db) => {
      const idx = db.business_units.findIndex((u) => u.id === unitId);
      if (idx === -1) return null;
      const [deleted] = db.business_units.splice(idx, 1);
      addAuditEntry(
        db,
        req.adminUser!,
        'business_units',
        unitId,
        'delete',
        `Deleted business unit: ${deleted.name.pt || deleted.name.en}`,
        deleted,
        null
      );
      return deleted;
    });
    if (!removed) {
      res.status(404).json({ error: 'Business unit not found' });
      return;
    }
    res.json({ ok: true });
  });

  // Services CRUD
  app.post('/api/admin/services', requireAuth, async (req: AuthenticatedRequest, res) => {
    const created = await mutateDatabase((db) => {
      const b = req.body || {};
      const now = new Date().toISOString();
      const item: ServiceItem = {
        id: crypto.randomUUID(),
        unit_id: sanitizeString(b.unit_id, 80) || null,
        category: sanitizeLocalized(b.category, 150),
        title: sanitizeLocalized(b.title, 200),
        description: sanitizeLocalized(b.description, 4000),
        image_url: sanitizeUrl(b.image_url),
        optional_price: sanitizeString(b.optional_price, 100),
        contact_info: sanitizeString(b.contact_info, 200),
        availability_status: ['available', 'upcoming', 'unavailable'].includes(b.availability_status)
          ? b.availability_status
          : 'upcoming',
        is_visible: b.is_visible !== false,
        display_order: Number(b.display_order) || db.services.length + 1,
        created_at: now,
        updated_at: now,
      };
      db.services.push(item);
      addAuditEntry(db, req.adminUser!, 'services', item.id, 'create', `Created service: ${item.title.pt}`, null, item);
      return item;
    });
    res.status(201).json(created);
  });

  app.put('/api/admin/services/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const updated = await mutateDatabase((db) => {
      const idx = db.services.findIndex((s) => s.id === id);
      if (idx === -1) return null;
      const prev = JSON.parse(JSON.stringify(db.services[idx]));
      const b = req.body || {};
      const next: ServiceItem = {
        ...prev,
        unit_id: sanitizeString(b.unit_id, 80) || null,
        category: sanitizeLocalized(b.category, 150),
        title: sanitizeLocalized(b.title, 200),
        description: sanitizeLocalized(b.description, 4000),
        image_url: sanitizeUrl(b.image_url),
        optional_price: sanitizeString(b.optional_price, 100),
        contact_info: sanitizeString(b.contact_info, 200),
        availability_status: ['available', 'upcoming', 'unavailable'].includes(b.availability_status)
          ? b.availability_status
          : prev.availability_status,
        is_visible: typeof b.is_visible === 'boolean' ? b.is_visible : prev.is_visible,
        display_order: Number(b.display_order) || prev.display_order,
        updated_at: new Date().toISOString(),
      };
      db.services[idx] = next;
      addAuditEntry(db, req.adminUser!, 'services', id, 'update', `Updated service: ${next.title.pt}`, prev, next);
      return next;
    });
    if (!updated) {
      res.status(404).json({ error: 'Service not found' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/services/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const removed = await mutateDatabase((db) => {
      const idx = db.services.findIndex((s) => s.id === id);
      if (idx === -1) return null;
      const [deleted] = db.services.splice(idx, 1);
      addAuditEntry(db, req.adminUser!, 'services', id, 'delete', `Deleted service: ${deleted.title.pt}`, deleted, null);
      return deleted;
    });
    if (!removed) {
      res.status(404).json({ error: 'Service not found' });
      return;
    }
    res.json({ ok: true });
  });

  // Pages CRUD (supports drafts & publish)
  app.post('/api/admin/pages', requireAuth, async (req: AuthenticatedRequest, res) => {
    const created = await mutateDatabase((db) => {
      const b = req.body || {};
      const id = crypto.randomUUID();
      const content = {
        title: sanitizeLocalized(b.content?.title || b.published?.title, 200),
        subtitle: sanitizeLocalized(b.content?.subtitle || b.published?.subtitle, 400),
        body: sanitizeLocalized(b.content?.body || b.published?.body, 25000),
        cover_image_url: sanitizeUrl(b.content?.cover_image_url || b.published?.cover_image_url),
      };
      const isDraft = b.status === 'draft';
      const page: CmsPage = {
        id,
        slug: sanitizeSlug(b.slug || content.title.pt || content.title.en, `page-${id.slice(0, 6)}`),
        page_type: ['legal', 'institutional', 'custom'].includes(b.page_type) ? b.page_type : 'custom',
        status: isDraft ? 'draft' : 'published',
        is_active: b.is_active !== false,
        display_order: Number(b.display_order) || db.pages.length + 1,
        published: content,
        draft: isDraft ? content : null,
        has_unpublished_draft: isDraft,
        updated_at: new Date().toISOString(),
      };
      db.pages.push(page);
      addAuditEntry(db, req.adminUser!, 'pages', id, isDraft ? 'draft' : 'publish', `Created page: ${page.slug}`, null, page);
      return page;
    });
    res.status(201).json(created);
  });

  app.put('/api/admin/pages/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const updated = await mutateDatabase((db) => {
      const idx = db.pages.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      const prev = JSON.parse(JSON.stringify(db.pages[idx])) as CmsPage;
      const b = req.body || {};
      const mode = b.mode === 'draft' ? 'draft' : 'publish';
      const content = {
        title: sanitizeLocalized(b.content?.title, 200),
        subtitle: sanitizeLocalized(b.content?.subtitle, 400),
        body: sanitizeLocalized(b.content?.body, 25000),
        cover_image_url: sanitizeUrl(b.content?.cover_image_url),
      };
      const next: CmsPage = {
        ...prev,
        slug: sanitizeSlug(b.slug || prev.slug, prev.slug),
        page_type: ['legal', 'institutional', 'custom'].includes(b.page_type) ? b.page_type : prev.page_type,
        is_active: typeof b.is_active === 'boolean' ? b.is_active : prev.is_active,
        display_order: Number(b.display_order) || prev.display_order,
        status: mode === 'draft' && prev.status === 'draft' ? 'draft' : 'published',
        published: mode === 'publish' ? content : prev.published,
        draft: mode === 'draft' ? content : null,
        has_unpublished_draft: mode === 'draft',
        updated_at: new Date().toISOString(),
      };
      db.pages[idx] = next;
      addAuditEntry(
        db,
        req.adminUser!,
        'pages',
        id,
        mode === 'draft' ? 'draft' : 'publish',
        `${mode === 'draft' ? 'Saved draft for' : 'Published'} page: ${next.slug}`,
        prev,
        next
      );
      return next;
    });
    if (!updated) {
      res.status(404).json({ error: 'Page not found' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/pages/:id', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const removed = await mutateDatabase((db) => {
      const idx = db.pages.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      const [deleted] = db.pages.splice(idx, 1);
      addAuditEntry(db, req.adminUser!, 'pages', id, 'delete', `Deleted page: ${deleted.slug}`, deleted, null);
      return deleted;
    });
    if (!removed) {
      res.status(404).json({ error: 'Page not found' });
      return;
    }
    res.json({ ok: true });
  });

  // News CRUD
  app.post('/api/admin/news', requireAuth, async (req: AuthenticatedRequest, res) => {
    const created = await mutateDatabase((db) => {
      const b = req.body || {};
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const title = sanitizeLocalized(b.title, 220);
      const status = ['draft', 'scheduled', 'published'].includes(b.status) ? b.status : 'draft';
      const article: NewsArticle = {
        id,
        slug: sanitizeSlug(b.slug || title.pt || title.en, `news-${id.slice(0, 6)}`),
        title,
        summary: sanitizeLocalized(b.summary, 600),
        content: sanitizeLocalized(b.content, 25000),
        category: sanitizeLocalized(b.category, 100),
        cover_image_url: sanitizeUrl(b.cover_image_url),
        language_mode: ['both', 'pt', 'en'].includes(b.language_mode) ? b.language_mode : 'both',
        is_featured: Boolean(b.is_featured),
        status,
        published_at: status === 'published' ? sanitizeString(b.published_at, 40) || now : '',
        scheduled_for: status === 'scheduled' ? sanitizeString(b.scheduled_for, 40) : '',
        author_name: sanitizeString(b.author_name, 120) || req.adminUser!.full_name,
        created_at: now,
        updated_at: now,
      };
      db.news.unshift(article);
      addAuditEntry(db, req.adminUser!, 'news', id, status === 'published' ? 'publish' : 'create', `Created news: ${article.title.pt || article.title.en}`, null, article);
      return article;
    });
    res.status(201).json(created);
  });

  app.put('/api/admin/news/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const updated = await mutateDatabase((db) => {
      const idx = db.news.findIndex((n) => n.id === id);
      if (idx === -1) return null;
      const prev = JSON.parse(JSON.stringify(db.news[idx])) as NewsArticle;
      const b = req.body || {};
      const title = sanitizeLocalized(b.title, 220);
      const status = ['draft', 'scheduled', 'published'].includes(b.status) ? b.status : prev.status;
      const now = new Date().toISOString();
      const next: NewsArticle = {
        ...prev,
        slug: sanitizeSlug(b.slug || prev.slug, prev.slug),
        title,
        summary: sanitizeLocalized(b.summary, 600),
        content: sanitizeLocalized(b.content, 25000),
        category: sanitizeLocalized(b.category, 100),
        cover_image_url: sanitizeUrl(b.cover_image_url),
        language_mode: ['both', 'pt', 'en'].includes(b.language_mode) ? b.language_mode : prev.language_mode,
        is_featured: typeof b.is_featured === 'boolean' ? b.is_featured : prev.is_featured,
        status,
        published_at:
          status === 'published'
            ? prev.published_at || sanitizeString(b.published_at, 40) || now
            : prev.published_at,
        scheduled_for: status === 'scheduled' ? sanitizeString(b.scheduled_for, 40) : '',
        author_name: sanitizeString(b.author_name, 120) || prev.author_name,
        updated_at: now,
      };
      db.news[idx] = next;
      addAuditEntry(db, req.adminUser!, 'news', id, 'update', `Updated news: ${next.title.pt || next.title.en}`, prev, next);
      return next;
    });
    if (!updated) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/news/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const removed = await mutateDatabase((db) => {
      const idx = db.news.findIndex((n) => n.id === id);
      if (idx === -1) return null;
      const [deleted] = db.news.splice(idx, 1);
      addAuditEntry(db, req.adminUser!, 'news', id, 'delete', `Deleted news: ${deleted.title.pt || deleted.title.en}`, deleted, null);
      return deleted;
    });
    if (!removed) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }
    res.json({ ok: true });
  });

  // Promotions & Events Feed CRUD
  app.post('/api/admin/promotions', requireAuth, async (req: AuthenticatedRequest, res) => {
    const created = await mutateDatabase((db) => {
      const b = req.body || {};
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const title = sanitizeLocalized(b.title, 220);
      const kind: PromotionKind = ['ad', 'event'].includes(b.kind) ? b.kind : 'ad';
      const media_type: PromotionMediaType = ['image', 'video', 'news'].includes(b.media_type)
        ? b.media_type
        : 'image';
      const placement: PromotionPlacement = ['hero', 'feed', 'both'].includes(b.placement)
        ? b.placement
        : 'both';
      const durationRaw = Number(b.duration_seconds);
      const duration_seconds =
        Number.isFinite(durationRaw) && durationRaw >= 3 && durationRaw <= 60 ? Math.round(durationRaw) : 8;

      const promo: PromotionItem = {
        id,
        slug: sanitizeSlug(b.slug || title.pt || title.en, `promo-${id.slice(0, 6)}`),
        kind,
        media_type,
        placement,
        title,
        subtitle: sanitizeLocalized(b.subtitle, 280),
        description: sanitizeLocalized(b.description, 4000),
        image_url: sanitizeUrl(b.image_url),
        video_url: sanitizeUrl(b.video_url),
        linked_news_id: sanitizeString(b.linked_news_id, 80) || null,
        target_url: sanitizeUrl(b.target_url),
        cta_label: sanitizeLocalized(b.cta_label, 80),
        event_date: sanitizeString(b.event_date, 40),
        event_location: sanitizeString(b.event_location, 180),
        unit_id: sanitizeString(b.unit_id, 80) || null,
        display_order: Number(b.display_order) || db.promotions.length + 1,
        duration_seconds,
        is_featured: Boolean(b.is_featured),
        is_active: b.is_active !== false,
        starts_at: sanitizeString(b.starts_at, 40),
        ends_at: sanitizeString(b.ends_at, 40),
        created_at: now,
        updated_at: now,
      };
      db.promotions.push(promo);
      addAuditEntry(
        db,
        req.adminUser!,
        'promotions',
        id,
        'create',
        `Created ${promo.kind} (${promo.media_type}): ${promo.title.pt || promo.title.en}`,
        null,
        promo
      );
      return promo;
    });
    res.status(201).json(created);
  });

  app.put('/api/admin/promotions/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const updated = await mutateDatabase((db) => {
      const idx = db.promotions.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      const prev = JSON.parse(JSON.stringify(db.promotions[idx])) as PromotionItem;
      const b = req.body || {};
      const title = sanitizeLocalized(b.title, 220);
      const kind: PromotionKind = ['ad', 'event'].includes(b.kind) ? b.kind : prev.kind;
      const media_type: PromotionMediaType = ['image', 'video', 'news'].includes(b.media_type)
        ? b.media_type
        : prev.media_type;
      const placement: PromotionPlacement = ['hero', 'feed', 'both'].includes(b.placement)
        ? b.placement
        : prev.placement;
      const durationRaw = Number(b.duration_seconds);
      const duration_seconds =
        Number.isFinite(durationRaw) && durationRaw >= 3 && durationRaw <= 60
          ? Math.round(durationRaw)
          : prev.duration_seconds || 8;

      const next: PromotionItem = {
        ...prev,
        slug: sanitizeSlug(b.slug || prev.slug, prev.slug),
        kind,
        media_type,
        placement,
        title,
        subtitle: sanitizeLocalized(b.subtitle, 280),
        description: sanitizeLocalized(b.description, 4000),
        image_url: sanitizeUrl(b.image_url),
        video_url: sanitizeUrl(b.video_url),
        linked_news_id: sanitizeString(b.linked_news_id, 80) || null,
        target_url: sanitizeUrl(b.target_url),
        cta_label: sanitizeLocalized(b.cta_label, 80),
        event_date: sanitizeString(b.event_date, 40),
        event_location: sanitizeString(b.event_location, 180),
        unit_id: sanitizeString(b.unit_id, 80) || null,
        display_order: Number(b.display_order) || prev.display_order,
        duration_seconds,
        is_featured: typeof b.is_featured === 'boolean' ? b.is_featured : prev.is_featured,
        is_active: typeof b.is_active === 'boolean' ? b.is_active : prev.is_active,
        starts_at: sanitizeString(b.starts_at, 40),
        ends_at: sanitizeString(b.ends_at, 40),
        updated_at: new Date().toISOString(),
      };
      db.promotions[idx] = next;
      addAuditEntry(
        db,
        req.adminUser!,
        'promotions',
        id,
        'update',
        `Updated ${next.kind} (${next.media_type}): ${next.title.pt || next.title.en}`,
        prev,
        next
      );
      return next;
    });
    if (!updated) {
      res.status(404).json({ error: 'Promotion not found' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/promotions/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const removed = await mutateDatabase((db) => {
      const idx = db.promotions.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      const [deleted] = db.promotions.splice(idx, 1);
      addAuditEntry(
        db,
        req.adminUser!,
        'promotions',
        id,
        'delete',
        `Deleted ${deleted.kind}: ${deleted.title.pt || deleted.title.en}`,
        deleted,
        null
      );
      return deleted;
    });
    if (!removed) {
      res.status(404).json({ error: 'Promotion not found' });
      return;
    }
    res.json({ ok: true });
  });

  // Digital & Android Applications Center CRUD
  app.post('/api/admin/applications', requireAuth, async (req: AuthenticatedRequest, res) => {
    const created = await mutateDatabase((db) => {
      const b = req.body || {};
      const id = crypto.randomUUID();
      const name = sanitizeString(b.name, 160);
      const versionInfo = normalizeAppVersions(b);
      const item: AndroidApplication = {
        id,
        slug: sanitizeSlug(b.slug || name, `app-${id.slice(0, 6)}`),
        name,
        logo_url: sanitizeUrl(b.logo_url),
        cover_image_url: sanitizeUrl(b.cover_image_url),
        description: sanitizeLocalized(b.description, 4000),
        current_version: versionInfo.current_version || '1.0.0',
        last_updated: versionInfo.last_updated || new Date().toISOString().slice(0, 10),
        apk_size: versionInfo.apk_size,
        min_android_version: sanitizeString(b.min_android_version, 60),
        download_url: versionInfo.download_url,
        hosting_links: sanitizeHostingLinks(b.hosting_links),
        install_instructions: sanitizeLocalized(b.install_instructions, 4000),
        version_history: versionInfo.version_history,
        is_published: b.is_published !== false,
        updated_at: new Date().toISOString(),
      };
      db.applications.push(item);
      addAuditEntry(db, req.adminUser!, 'applications', id, 'create', `Created application: ${item.name}`, null, item);
      return item;
    });
    res.status(201).json(created);
  });

  app.put('/api/admin/applications/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const updated = await mutateDatabase((db) => {
      const idx = db.applications.findIndex((a) => a.id === id);
      if (idx === -1) return null;
      const prev = JSON.parse(JSON.stringify(db.applications[idx])) as AndroidApplication;
      const b = req.body || {};
      const versionInfo = normalizeAppVersions(b);
      const next: AndroidApplication = {
        ...prev,
        slug: sanitizeSlug(b.slug || prev.slug, prev.slug),
        name: sanitizeString(b.name, 160) || prev.name,
        logo_url: sanitizeUrl(b.logo_url),
        cover_image_url: sanitizeUrl(b.cover_image_url),
        description: sanitizeLocalized(b.description, 4000),
        current_version: versionInfo.current_version || prev.current_version || '1.0.0',
        last_updated: versionInfo.last_updated || prev.last_updated || new Date().toISOString().slice(0, 10),
        apk_size: versionInfo.apk_size,
        min_android_version: sanitizeString(b.min_android_version, 60),
        download_url: versionInfo.download_url,
        hosting_links: sanitizeHostingLinks(b.hosting_links ?? prev.hosting_links),
        install_instructions: sanitizeLocalized(b.install_instructions, 4000),
        version_history: versionInfo.version_history,
        is_published: typeof b.is_published === 'boolean' ? b.is_published : prev.is_published,
        updated_at: new Date().toISOString(),
      };
      db.applications[idx] = next;
      addAuditEntry(db, req.adminUser!, 'applications', id, 'update', `Updated application: ${next.name} (v${next.current_version})`, prev, next);
      return next;
    });
    if (!updated) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/applications/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const removed = await mutateDatabase((db) => {
      const idx = db.applications.findIndex((a) => a.id === id);
      if (idx === -1) return null;
      const [deleted] = db.applications.splice(idx, 1);
      addAuditEntry(db, req.adminUser!, 'applications', id, 'delete', `Deleted application: ${deleted.name}`, deleted, null);
      return deleted;
    });
    if (!removed) {
      res.status(404).json({ error: 'Application not found' });
      return;
    }
    res.json({ ok: true });
  });

  // Media Library Upload & Management
  app.post('/api/admin/media/upload', requireAuth, async (req: AuthenticatedRequest, res) => {
    const filename = sanitizeString(req.body?.filename, 180) || 'image';
    const mimeType = sanitizeString(req.body?.mimeType, 80).toLowerCase();
    const base64Data = typeof req.body?.data === 'string' ? req.body.data : '';
    const category: MediaCategory = [
      'logos',
      'covers',
      'services',
      'facilities',
      'events',
      'ads',
      'apps',
      'general',
    ].includes(req.body?.category)
      ? req.body.category
      : 'general';
    const alt_text = sanitizeLocalized(req.body?.alt_text, 250);

    if (!base64Data) {
      res.status(400).json({ error: 'Media payload is required.' });
      return;
    }

    const decoded = validateAndDecodeMedia(base64Data, mimeType);
    if ('error' in decoded) {
      res.status(400).json({ error: decoded.error });
      return;
    }

    const storedFilename = `${crypto.randomUUID()}.${decoded.ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, storedFilename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid target path.' });
      return;
    }

    await fs.writeFile(targetPath, decoded.buffer);

    const asset = await mutateDatabase((db) => {
      const item: MediaAsset = {
        id: crypto.randomUUID(),
        filename: filename.replace(/[^\w.\- ]+/g, '_'),
        url: `/uploads/${storedFilename}`,
        category,
        alt_text,
        mime_type: mimeType,
        size_bytes: decoded.buffer.length,
        uploaded_by: req.adminUser!.email,
        created_at: new Date().toISOString(),
      };
      db.media_library.unshift(item);
      addAuditEntry(db, req.adminUser!, 'media_library', item.id, 'create', `Uploaded media file: ${item.filename} (${category})`, null, item);
      return item;
    });

    res.status(201).json(asset);
  });

  app.delete('/api/admin/media/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const removed = await mutateDatabase((db) => {
      const idx = db.media_library.findIndex((m) => m.id === id);
      if (idx === -1) return null;
      const [deleted] = db.media_library.splice(idx, 1);
      addAuditEntry(db, req.adminUser!, 'media_library', id, 'delete', `Removed media asset: ${deleted.filename}`, deleted, null);
      return deleted;
    });
    if (!removed) {
      res.status(404).json({ error: 'Media asset not found' });
      return;
    }
    if (removed.url.startsWith('/uploads/')) {
      const filePart = path.basename(removed.url);
      const targetPath = path.resolve(UPLOADS_DIR, filePart);
      if (targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        await fs.unlink(targetPath).catch(() => undefined);
      }
    }
    res.json({ ok: true });
  });

  // Contact Messages Management
  app.patch('/api/admin/messages/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const status = ['new', 'read', 'archived'].includes(req.body?.status) ? req.body.status : null;
    if (!status) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }
    const updated = await mutateDatabase((db) => {
      const msg = db.contact_messages.find((m) => m.id === id);
      if (!msg) return null;
      msg.status = status;
      return msg;
    });
    if (!updated) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/messages/:id', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const ok = await mutateDatabase((db) => {
      const idx = db.contact_messages.findIndex((m) => m.id === id);
      if (idx === -1) return false;
      const [deleted] = db.contact_messages.splice(idx, 1);
      addAuditEntry(db, req.adminUser!, 'contact_messages', id, 'delete', `Deleted message from ${deleted.sender_email}`, deleted, null);
      return true;
    });
    if (!ok) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }
    res.json({ ok: true });
  });

  // Job Opportunities CRUD
  app.post('/api/admin/jobs', requireAuth, async (req: AuthenticatedRequest, res) => {
    const created = await mutateDatabase((db) => {
      const b = req.body || {};
      const now = new Date().toISOString();
      const job: JobOpportunity = {
        id: crypto.randomUUID(),
        title: sanitizeLocalized(b.title, 180),
        unit_id: sanitizeString(b.unit_id, 80) || null,
        department: sanitizeLocalized(b.department, 120),
        location: sanitizeString(b.location, 160),
        contract_type: sanitizeLocalized(b.contract_type, 100),
        description: sanitizeLocalized(b.description, 5000),
        requirements: sanitizeLocalized(b.requirements, 5000),
        application_deadline: sanitizeString(b.application_deadline, 40),
        application_email: sanitizeString(b.application_email, 160),
        is_active: b.is_active !== false,
        created_at: now,
        updated_at: now,
      };
      db.job_opportunities.unshift(job);
      addAuditEntry(db, req.adminUser!, 'job_opportunities', job.id, 'create', `Posted job: ${job.title.pt}`, null, job);
      return job;
    });
    res.status(201).json(created);
  });

  app.put('/api/admin/jobs/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const updated = await mutateDatabase((db) => {
      const idx = db.job_opportunities.findIndex((j) => j.id === id);
      if (idx === -1) return null;
      const prev = JSON.parse(JSON.stringify(db.job_opportunities[idx])) as JobOpportunity;
      const b = req.body || {};
      const next: JobOpportunity = {
        ...prev,
        title: sanitizeLocalized(b.title, 180),
        unit_id: sanitizeString(b.unit_id, 80) || null,
        department: sanitizeLocalized(b.department, 120),
        location: sanitizeString(b.location, 160),
        contract_type: sanitizeLocalized(b.contract_type, 100),
        description: sanitizeLocalized(b.description, 5000),
        requirements: sanitizeLocalized(b.requirements, 5000),
        application_deadline: sanitizeString(b.application_deadline, 40),
        application_email: sanitizeString(b.application_email, 160),
        is_active: typeof b.is_active === 'boolean' ? b.is_active : prev.is_active,
        updated_at: new Date().toISOString(),
      };
      db.job_opportunities[idx] = next;
      addAuditEntry(db, req.adminUser!, 'job_opportunities', id, 'update', `Updated job: ${next.title.pt}`, prev, next);
      return next;
    });
    if (!updated) {
      res.status(404).json({ error: 'Job opportunity not found' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/admin/jobs/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const ok = await mutateDatabase((db) => {
      const idx = db.job_opportunities.findIndex((j) => j.id === id);
      if (idx === -1) return false;
      const [deleted] = db.job_opportunities.splice(idx, 1);
      addAuditEntry(db, req.adminUser!, 'job_opportunities', id, 'delete', `Deleted job: ${deleted.title.pt}`, deleted, null);
      return true;
    });
    if (!ok) {
      res.status(404).json({ error: 'Job opportunity not found' });
      return;
    }
    res.json({ ok: true });
  });

  // Admin Users & RBAC Management (Super Admin only for mutations)
  app.post('/api/admin/users', requireAuth, requireRole(['super_admin']), async (req: AuthenticatedRequest, res) => {
    const email = sanitizeString(req.body?.email, 160).toLowerCase();
    const full_name = sanitizeString(req.body?.full_name, 120);
    const role: AdminRole = ['super_admin', 'admin', 'editor'].includes(req.body?.role) ? req.body.role : 'editor';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || full_name.length < 2 || password.length < 10) {
      res.status(400).json({ error: 'Provide valid email, full name, and password (min 10 chars).' });
      return;
    }

    const result = await mutateDatabase((db) => {
      if (db.admin_users.some((u) => u.email === email)) {
        return { duplicate: true as const };
      }
      const { hash, salt } = hashPassword(password);
      const now = new Date().toISOString();
      const user = {
        id: crypto.randomUUID(),
        email,
        full_name,
        role,
        password_hash: hash,
        password_salt: salt,
        is_active: true,
        reset_token_hash: null,
        reset_token_expires: null,
        last_login_at: null,
        created_at: now,
      };
      db.admin_users.push(user);
      addAuditEntry(db, req.adminUser!, 'admin_users', user.id, 'create', `Created user ${email} (${role})`, null, {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
      });
      return {
        duplicate: false as const,
        user: {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          role: user.role,
          is_active: user.is_active,
          last_login_at: user.last_login_at,
          created_at: user.created_at,
        },
      };
    });

    if (result.duplicate) {
      res.status(409).json({ error: 'An administrator with this email already exists.' });
      return;
    }
    res.status(201).json(result.user);
  });

  app.patch('/api/admin/users/:id', requireAuth, requireRole(['super_admin']), async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const result = await mutateDatabase((db) => {
      const target = db.admin_users.find((u) => u.id === id);
      if (!target) return { status: 404 as const };

      if (target.id === req.adminUser!.id && (req.body?.is_active === false || (req.body?.role && req.body.role !== 'super_admin'))) {
        return { status: 400 as const, error: 'You cannot deactivate or demote your own Super Administrator account.' };
      }

      if (target.role === 'super_admin' && (req.body?.is_active === false || (req.body?.role && req.body.role !== 'super_admin'))) {
        const activeSuperAdmins = db.admin_users.filter((u) => u.role === 'super_admin' && u.is_active);
        if (activeSuperAdmins.length <= 1) {
          return { status: 400 as const, error: 'At least one active Super Administrator is required.' };
        }
      }

      if (['super_admin', 'admin', 'editor'].includes(req.body?.role)) {
        target.role = req.body.role;
      }
      if (typeof req.body?.is_active === 'boolean') {
        target.is_active = req.body.is_active;
      }
      if (typeof req.body?.full_name === 'string' && req.body.full_name.trim().length >= 2) {
        target.full_name = sanitizeString(req.body.full_name, 120);
      }

      addAuditEntry(db, req.adminUser!, 'admin_users', id, 'update', `Updated permissions/status for ${target.email} (${target.role})`);
      return {
        status: 200 as const,
        user: {
          id: target.id,
          email: target.email,
          full_name: target.full_name,
          role: target.role,
          is_active: target.is_active,
          last_login_at: target.last_login_at,
          created_at: target.created_at,
        },
      };
    });

    if (result.status === 404) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (result.status === 400) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json(result.user);
  });

  app.post('/api/admin/users/:id/issue-recovery', requireAuth, requireRole(['super_admin']), async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const result = await mutateDatabase((db) => {
      const target = db.admin_users.find((u) => u.id === id);
      if (!target) return null;
      const code = crypto.randomBytes(5).toString('hex').toUpperCase();
      target.reset_token_hash = crypto.createHash('sha256').update(code).digest('hex');
      target.reset_token_expires = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      addAuditEntry(db, req.adminUser!, 'admin_users', id, 'update', `Issued temporary recovery code for ${target.email}`);
      return { code, expires_at: target.reset_token_expires };
    });
    if (!result) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json(result);
  });

  app.delete('/api/admin/users/:id', requireAuth, requireRole(['super_admin']), async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    const result = await mutateDatabase((db) => {
      const idx = db.admin_users.findIndex((u) => u.id === id);
      if (idx === -1) return { status: 404 as const };
      const target = db.admin_users[idx];
      if (target.id === req.adminUser!.id) {
        return { status: 400 as const, error: 'Cannot delete your own active account.' };
      }
      if (target.role === 'super_admin') {
        const count = db.admin_users.filter((u) => u.role === 'super_admin' && u.is_active).length;
        if (count <= 1) {
          return { status: 400 as const, error: 'Cannot delete the last Super Administrator.' };
        }
      }
      db.admin_users.splice(idx, 1);
      addAuditEntry(db, req.adminUser!, 'admin_users', id, 'delete', `Removed user ${target.email}`);
      return { status: 200 as const };
    });
    if (result.status !== 200) {
      res.status(result.status).json({ error: result.error || 'Not found' });
      return;
    }
    res.json({ ok: true });
  });

  // Restore previous version from Audit Log
  app.post('/api/admin/audit/:id/restore', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
    const auditId = req.params.id;
    const outcome = await mutateDatabase((db) => {
      const entry = db.audit_logs.find((a) => a.id === auditId);
      if (!entry || !entry.previous_snapshot) {
        return { ok: false as const, error: 'No restorable snapshot available for this log entry.' };
      }

      const snap = entry.previous_snapshot as Record<string, unknown>;
      if (entry.entity_type === 'company_profile') {
        db.company_profile.published = snap as unknown as CompanyProfileData;
        db.company_profile.updated_at = new Date().toISOString();
        db.company_profile.updated_by = req.adminUser!.email;
      } else if (entry.entity_type === 'business_units') {
        const idx = db.business_units.findIndex((u) => u.id === entry.entity_id);
        if (idx !== -1) db.business_units[idx] = snap as unknown as BusinessUnit;
        else db.business_units.push(snap as unknown as BusinessUnit);
      } else if (entry.entity_type === 'services') {
        const idx = db.services.findIndex((s) => s.id === entry.entity_id);
        if (idx !== -1) db.services[idx] = snap as unknown as ServiceItem;
        else db.services.push(snap as unknown as ServiceItem);
      } else if (entry.entity_type === 'pages') {
        const idx = db.pages.findIndex((p) => p.id === entry.entity_id);
        if (idx !== -1) db.pages[idx] = snap as unknown as CmsPage;
        else db.pages.push(snap as unknown as CmsPage);
      } else if (entry.entity_type === 'news') {
        const idx = db.news.findIndex((n) => n.id === entry.entity_id);
        if (idx !== -1) db.news[idx] = snap as unknown as NewsArticle;
        else db.news.push(snap as unknown as NewsArticle);
      } else if (entry.entity_type === 'promotions') {
        const idx = db.promotions.findIndex((p) => p.id === entry.entity_id);
        if (idx !== -1) db.promotions[idx] = snap as unknown as PromotionItem;
        else db.promotions.push(snap as unknown as PromotionItem);
      } else if (entry.entity_type === 'applications') {
        const idx = db.applications.findIndex((a) => a.id === entry.entity_id);
        if (idx !== -1) db.applications[idx] = snap as unknown as AndroidApplication;
        else db.applications.push(snap as unknown as AndroidApplication);
      } else if (entry.entity_type === 'job_opportunities') {
        const idx = db.job_opportunities.findIndex((j) => j.id === entry.entity_id);
        if (idx !== -1) db.job_opportunities[idx] = snap as unknown as JobOpportunity;
        else db.job_opportunities.push(snap as unknown as JobOpportunity);
      } else {
        return { ok: false as const, error: 'Snapshot restoration is not supported for this entity type.' };
      }

      addAuditEntry(
        db,
        req.adminUser!,
        entry.entity_type,
        entry.entity_id,
        'restore',
        `Restored previous version of ${entry.entity_type} (${entry.entity_id}) from ${entry.created_at}`,
        entry.new_snapshot,
        entry.previous_snapshot
      );
      return { ok: true as const };
    });

    if (!outcome.ok) {
      res.status(400).json({ error: outcome.error });
      return;
    }
    res.json({ ok: true });
  });

  // Site Settings (Admin & Super Admin)
  app.put('/api/admin/settings', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
    const updated = await mutateDatabase((db) => {
      const prev = JSON.parse(JSON.stringify(db.site_settings));
      const b = req.body || {};
      db.site_settings = {
        default_language: b.default_language === 'en' ? 'en' : 'pt',
        seo_title_suffix: sanitizeLocalized(b.seo_title_suffix, 120),
        seo_default_description: sanitizeLocalized(b.seo_default_description, 400),
        google_analytics_id: sanitizeString(b.google_analytics_id, 60),
        google_search_console_meta: sanitizeString(b.google_search_console_meta, 160),
        cookie_banner_enabled: Boolean(b.cookie_banner_enabled),
        maintenance_mode: Boolean(b.maintenance_mode),
        updated_at: new Date().toISOString(),
      };
      addAuditEntry(db, req.adminUser!, 'site_settings', 'default', 'update', 'Updated site & SEO settings', prev, db.site_settings);
      return db.site_settings;
    });
    res.json(updated);
  });

  // Data Export / Backup
  app.get('/api/admin/export', requireAuth, requireRole(['super_admin', 'admin']), async (req: AuthenticatedRequest, res) => {
    const db = await loadDatabase();
    const { admin_users: _omitUsers, ...exportable } = db;
    res.setHeader('Content-Disposition', `attachment; filename="kayongo-group-backup-${new Date().toISOString().slice(0, 10)}.json"`);
    res.json(exportable);
  });

  const httpServer = http.createServer(app);

  // Dev vs Production frontend serving
  if (process.env.NODE_ENV !== 'production') {
    const viteReadyPromise = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: {
          middlewareMode: true,
          allowedHosts: true,
          hmr: true,
          ws: { server: httpServer },
          watch: {
            ignored: ['**/data/**', '**/public/uploads/**'],
          },
        },
        appType: 'spa',
      })
    );

    app.use(async (req, res, next) => {
      try {
        const vite = await viteReadyPromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });

    // Warm up Vite and database in background while port is already listening
    viteReadyPromise.catch((err) => {
      console.error('Failed to initialize Vite dev middleware:', err);
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  loadDatabase().catch((err) => {
    console.error('Failed to pre-load database:', err);
  });

  httpServer.listen(PORT, HOST, () => {
    console.log(`KAYONGO GROUP server running at http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
