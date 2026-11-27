import fs from 'fs/promises';
import path from 'path';
import { createInitialDatabase, type DatabaseSchema } from './seed.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'kayongo-db.json');

let dbCache: DatabaseSchema | null = null;
let writeQueue: Promise<void> = Promise.resolve();

async function ensureDirectories(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(path.resolve(process.cwd(), 'public', 'uploads'), { recursive: true });
}

export async function loadDatabase(): Promise<DatabaseSchema> {
  if (dbCache) {
    return dbCache;
  }

  await ensureDirectories();
  try {
    const raw = await fs.readFile(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    const defaults = createInitialDatabase();
    const defaultUnitMap = new Map(defaults.business_units.map((u) => [u.id, u]));
    const oldSeedUnitNames = new Set([
      'KAYONGO COMERCIAL',
      'KAYONGO LOGÍSTICA',
      'KAYONGO SEGURANÇA',
      'KAYONGO HOSPITALIDADE',
      'KAYONGO FORMAÇÃO',
      'KAYONGO DIGITAL',
    ]);
    const rawUnits = parsed.business_units || defaults.business_units;
    const existingUnits = rawUnits.map((u) => {
      const def = defaultUnitMap.get(u.id);
      if (def && oldSeedUnitNames.has(u.name?.pt || '')) {
        return {
          ...def,
          logo_url: u.logo_url || def.logo_url,
          gallery: u.gallery?.length ? u.gallery : def.gallery,
          contact_email: u.contact_email || def.contact_email,
          contact_phone: u.contact_phone || def.contact_phone,
        };
      }
      if (def && !u.cover_image_url && def.cover_image_url) {
        return { ...u, cover_image_url: def.cover_image_url };
      }
      return u;
    });
    const existingUnitIds = new Set(existingUnits.map((u) => u.id));
    const missingDefaultUnits = defaults.business_units.filter((u) => !existingUnitIds.has(u.id));

    const existingServices = parsed.services || defaults.services;
    const existingServiceIds = new Set(existingServices.map((s) => s.id));
    const missingDefaultServices = defaults.services.filter((s) => !existingServiceIds.has(s.id));

    const existingMedia = (parsed.media_library || defaults.media_library).map((m) =>
      m.id === 'media-logo-official' &&
      m.url === '/assets/aistudio/Log_tipo_KAYONGO_em_Metal_Dourado_2dd73528.png'
        ? {
            ...m,
            filename: 'Log_tipo_KAYONGO_Sem_fundo._54118e3e.png',
            url: defaults.company_profile.published.logo_main_url,
          }
        : m
    );
    const existingMediaIds = new Set(existingMedia.map((m) => m.id));
    const missingDefaultMedia = defaults.media_library.filter((m) => !existingMediaIds.has(m.id));

    const mergedPublishedProfile = {
      ...defaults.company_profile.published,
      ...(parsed.company_profile?.published || {}),
    };
    const oldLogoUrl = '/assets/aistudio/Log_tipo_KAYONGO_em_Metal_Dourado_2dd73528.png';
    const newLogoUrl = defaults.company_profile.published.logo_main_url;
    if (!mergedPublishedProfile.logo_main_url || mergedPublishedProfile.logo_main_url === oldLogoUrl) {
      mergedPublishedProfile.logo_main_url = newLogoUrl;
    }
    if (!mergedPublishedProfile.logo_alt_url || mergedPublishedProfile.logo_alt_url === oldLogoUrl) {
      mergedPublishedProfile.logo_alt_url = newLogoUrl;
    }
    if (
      !mergedPublishedProfile.company_symbol_url ||
      mergedPublishedProfile.company_symbol_url === oldLogoUrl
    ) {
      mergedPublishedProfile.company_symbol_url = newLogoUrl;
    }
    if (!mergedPublishedProfile.favicon_url || mergedPublishedProfile.favicon_url === oldLogoUrl) {
      mergedPublishedProfile.favicon_url = newLogoUrl;
    }
    if (!mergedPublishedProfile.whatsapp) {
      mergedPublishedProfile.whatsapp = defaults.company_profile.published.whatsapp || '942022933';
    }
    if (!mergedPublishedProfile.email_institutional) {
      mergedPublishedProfile.email_institutional =
        defaults.company_profile.published.email_institutional || 'nduwak8@gmail.com';
    }
    if (
      !mergedPublishedProfile.slogan?.pt ||
      mergedPublishedProfile.slogan.pt === 'VISÃO • INOVAÇÃO • DESENVOLVIMENTO'
    ) {
      mergedPublishedProfile.slogan = {
        ...mergedPublishedProfile.slogan,
        pt: 'Criamos Valores. Construímos oportunidades',
      };
    }
    if (
      !mergedPublishedProfile.slogan?.en ||
      mergedPublishedProfile.slogan.en === 'VISION • INNOVATION • DEVELOPMENT'
    ) {
      mergedPublishedProfile.slogan = {
        ...mergedPublishedProfile.slogan,
        en: 'We Create Values. We Build Opportunities',
      };
    }

    const oldSeedMissionPt =
      'Desenvolver e gerir iniciativas empresariais em sectores estratégicos com integridade, eficiência operacional e compromisso com o progresso económico e social.';
    if (!mergedPublishedProfile.mission?.pt || mergedPublishedProfile.mission.pt === oldSeedMissionPt) {
      mergedPublishedProfile.mission = defaults.company_profile.published.mission;
    }

    const oldSeedVisionPt =
      'Consolidar-se como um grupo empresarial de referência pela solidez institucional, inovação contínua e criação de oportunidades sustentáveis.';
    if (!mergedPublishedProfile.vision?.pt || mergedPublishedProfile.vision.pt === oldSeedVisionPt) {
      mergedPublishedProfile.vision = defaults.company_profile.published.vision;
    }

    const oldSeedValuesPt =
      'Rigor e Transparência · Visão de Longo Prazo · Inovação Prática · Responsabilidade Legal e Social · Independência e Disciplina Financeira';
    if (!mergedPublishedProfile.values?.pt || mergedPublishedProfile.values.pt === oldSeedValuesPt) {
      mergedPublishedProfile.values = defaults.company_profile.published.values;
    }

    const oldSeedObjectivesPt =
      'Estruturar gradualmente seis unidades empresariais complementares, assegurar conformidade legal integral em cada área de actuação, desenvolver competências técnicas nacionais e construir plataformas digitais próprias.';
    if (
      !mergedPublishedProfile.strategic_objectives?.pt ||
      mergedPublishedProfile.strategic_objectives.pt === oldSeedObjectivesPt
    ) {
      mergedPublishedProfile.strategic_objectives =
        defaults.company_profile.published.strategic_objectives;
    }

    const oldSeedPresentationPt =
      'A KAYONGO GROUP é um grupo empresarial angolano concebido com uma visão de crescimento progressivo, diversificação de actividades, inovação e construção de património empresarial familiar com rigor de gestão.';
    if (
      !mergedPublishedProfile.group_presentation?.pt ||
      mergedPublishedProfile.group_presentation.pt === oldSeedPresentationPt
    ) {
      mergedPublishedProfile.group_presentation =
        defaults.company_profile.published.group_presentation;
    }

    const oldSeedHistoryPt =
      'A KAYONGO GROUP nasce do propósito de estruturar um grupo empresarial angolano orientado para a independência financeira, a disciplina organizacional e a criação de valor a longo prazo. O grupo organiza os seus projectos por unidades especializadas, avançando de forma faseada e transparente à medida que cada operação cumpre os requisitos legais, técnicos e financeiros aplicáveis.';
    if (
      !mergedPublishedProfile.history?.pt ||
      mergedPublishedProfile.history.pt === oldSeedHistoryPt
    ) {
      mergedPublishedProfile.history = defaults.company_profile.published.history;
    }

    if (!mergedPublishedProfile.legal_form) {
      mergedPublishedProfile.legal_form = defaults.company_profile.published.legal_form;
    }

    const oldSeedPurposePt =
      'Estruturação e desenvolvimento progressivo de unidades empresariais diversificadas nos sectores de logística, segurança patrimonial, hospitalidade, formação profissional, soluções digitais e comércio geral.';
    if (
      !mergedPublishedProfile.corporate_purpose?.pt ||
      mergedPublishedProfile.corporate_purpose.pt === oldSeedPurposePt
    ) {
      mergedPublishedProfile.corporate_purpose =
        defaults.company_profile.published.corporate_purpose;
    }

    const oldSeedMainActivityPt =
      'Gestão de participações e desenvolvimento empresarial multissetorial';
    if (
      !mergedPublishedProfile.main_activity?.pt ||
      mergedPublishedProfile.main_activity.pt === oldSeedMainActivityPt
    ) {
      mergedPublishedProfile.main_activity = defaults.company_profile.published.main_activity;
    }

    const oldSeedSecondaryActivitiesPt =
      'Logística, Segurança Patrimonial, Hospitalidade, Formação Profissional, Soluções Digitais e Comércio Geral';
    if (
      !mergedPublishedProfile.secondary_activities?.pt ||
      mergedPublishedProfile.secondary_activities.pt === oldSeedSecondaryActivitiesPt
    ) {
      mergedPublishedProfile.secondary_activities =
        defaults.company_profile.published.secondary_activities;
    }

    const oldSeedPhilosophyPt =
      'Gestão prudente, baseada em planeamento realista, crescimento orgânico, controlo administrativo rigoroso e respeito escrupuloso pelos marcos regulatórios.';
    if (
      !mergedPublishedProfile.management_philosophy?.pt ||
      mergedPublishedProfile.management_philosophy.pt === oldSeedPhilosophyPt
    ) {
      mergedPublishedProfile.management_philosophy =
        defaults.company_profile.published.management_philosophy;
    }

    const oldSeedGrowthStrategyPt =
      'Implementação faseada por unidades de negócio, iniciando pela estruturação institucional, preparação operacional e validação de mercado antes da entrada em pleno funcionamento.';
    if (
      !mergedPublishedProfile.growth_strategy?.pt ||
      mergedPublishedProfile.growth_strategy.pt === oldSeedGrowthStrategyPt
    ) {
      mergedPublishedProfile.growth_strategy =
        defaults.company_profile.published.growth_strategy;
    }

    const normalizedApps = (parsed.applications || defaults.applications).map((app) => ({
      ...app,
      hosting_links: {
        github_url: app.hosting_links?.github_url || '',
        cloudflare_pages_url: app.hosting_links?.cloudflare_pages_url || '',
        firebase_url: app.hosting_links?.firebase_url || '',
        netlify_url: app.hosting_links?.netlify_url || '',
        google_play_url: app.hosting_links?.google_play_url || '',
      },
    }));

    dbCache = {
      ...defaults,
      ...parsed,
      business_units: [...existingUnits, ...missingDefaultUnits],
      services: [...existingServices, ...missingDefaultServices],
      promotions: Array.isArray(parsed.promotions) ? parsed.promotions : defaults.promotions,
      applications: normalizedApps,
      media_library: [...existingMedia, ...missingDefaultMedia],
      company_profile: {
        ...defaults.company_profile,
        ...(parsed.company_profile || {}),
        published: mergedPublishedProfile,
      },
      site_settings: {
        ...defaults.site_settings,
        ...(parsed.site_settings || {}),
      },
    };
    return dbCache;
  } catch {
    dbCache = createInitialDatabase();
    await persistDatabase(dbCache);
    return dbCache;
  }
}

export async function persistDatabase(nextDb: DatabaseSchema): Promise<void> {
  dbCache = nextDb;
  writeQueue = writeQueue.then(async () => {
    await ensureDirectories();
    const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(nextDb, null, 2), 'utf-8');
    await fs.rename(tmpFile, DB_FILE);
  });
  await writeQueue;
}

export async function mutateDatabase<T>(
  mutator: (db: DatabaseSchema) => Promise<T> | T
): Promise<T> {
  const db = await loadDatabase();
  const result = await mutator(db);
  await persistDatabase(db);
  return result;
}
