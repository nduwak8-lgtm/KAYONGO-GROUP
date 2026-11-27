import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Download,
  ExternalLink,
  Mail,
  MapPin,
  MessageSquare,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { STATUS_LABELS, UI_COPY } from '../../i18n/translations';
import {
  formatDisplayDate,
  getLocalizedPaths,
  getWhatsAppHref,
  switchPathLanguage,
} from '../../utils/routes';
import { BrandImage } from '../../components/common/BrandImage';
import { HeroShowcase } from '../../components/public/HeroShowcase';
import { PromotionMedia } from '../../components/public/PromotionMedia';

type HomeFeedFilter = 'all' | 'ad' | 'event' | 'video' | 'news';

export const HomePage: React.FC = () => {
  const { data, loading, lang } = usePortal();
  const copy = UI_COPY[lang];
  const paths = getLocalizedPaths(lang);
  const [feedFilter, setFeedFilter] = useState<HomeFeedFilter>('all');

  const feedItems = useMemo(() => {
    if (!data) return [];
    const newsMap = new Map(data.news.map((n) => [n.id, n]));
    return (data.promotions || [])
      .filter((p) => p.is_active && (p.placement === 'feed' || p.placement === 'both'))
      .map((p) => {
        const linked = p.linked_news_id ? newsMap.get(p.linked_news_id) : undefined;
        const rawHref =
          p.target_url || (linked ? `/${lang}/${lang === 'en' ? 'news' : 'noticias'}/${linked.slug}` : '');
        const trimmed = (rawHref || '').trim();
        const isInternalLang =
          trimmed.startsWith('/pt/') ||
          trimmed.startsWith('/en/') ||
          trimmed === '/pt' ||
          trimmed === '/en';
        const href = isInternalLang ? switchPathLanguage(trimmed, lang) : trimmed;
        const isExternal = Boolean(href) && !href.startsWith('/');
        return {
          ...p,
          resolvedTitle:
            p.title[lang] || p.title.pt || (linked ? linked.title[lang] || linked.title.pt : ''),
          resolvedDescription:
            p.description[lang] ||
            p.description.pt ||
            p.subtitle[lang] ||
            p.subtitle.pt ||
            (linked ? linked.summary[lang] || linked.summary.pt : ''),
          resolvedImage: p.image_url || linked?.cover_image_url || '',
          resolvedHref: href,
          isExternal,
        };
      });
  }, [data, lang]);

  const visibleFeedItems = useMemo(() => {
    const base =
      feedFilter === 'all'
        ? feedItems
        : feedFilter === 'ad' || feedFilter === 'event'
          ? feedItems.filter((i) => i.kind === feedFilter)
          : feedItems.filter((i) => i.media_type === feedFilter);
    return base.slice(0, 6);
  }, [feedItems, feedFilter]);

  if (loading || !data) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-20 space-y-8 animate-pulse">
        <div className="h-96 bg-slate-100" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-44 bg-slate-100" />
          <div className="h-44 bg-slate-100" />
          <div className="h-44 bg-slate-100" />
        </div>
      </div>
    );
  }

  const { profile, business_units, services, news, promotions = [], applications } = data;
  const brandName = profile.trade_name || 'KAYONGO GROUP';
  const slogan = profile.slogan[lang] || profile.slogan.pt;
  const heroMessage = profile.hero_message[lang] || profile.hero_message.pt;
  const logoMain = profile.logo_main_url || '/assets/aistudio/Log_tipo_KAYONGO_Sem_fundo._54118e3e.png';
  const heroCover = profile.hero_cover_url;

  const visibleNews = news
    .filter((n) => n.language_mode === 'both' || n.language_mode === lang)
    .sort((a, b) => Number(b.is_featured) - Number(a.is_featured))
    .slice(0, 3);

  const hasAnyContact = Boolean(
    profile.phone_primary ||
      profile.whatsapp ||
      profile.email_institutional ||
      profile.email_general ||
      profile.full_address ||
      profile.province
  );

  const feedFilterButtons: Array<{ key: HomeFeedFilter; label: string }> = [
    { key: 'all', label: copy.promotions.filters.all },
    { key: 'ad', label: copy.promotions.filters.ad },
    { key: 'event', label: copy.promotions.filters.event },
    { key: 'video', label: copy.promotions.filters.video },
    { key: 'news', label: copy.promotions.filters.news },
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-[#101F38] text-white overflow-hidden">
        {heroCover && (
          <img
            src={heroCover}
            alt={brandName}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#101F38] via-[#101F38]/90 to-[#101F38]/55"
          aria-hidden="true"
        />

        <div className="relative max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <div className="inline-block bg-[#0a1426]/70 border border-white/15 px-4 py-3">
                <img
                  src={logoMain}
                  alt={brandName}
                  referrerPolicy="no-referrer"
                  className="h-16 sm:h-20 w-auto object-contain"
                />
              </div>

              {slogan && (
                <p className="text-xs sm:text-sm font-medium tracking-[0.16em] text-[#D7B56D]">
                  {slogan}
                </p>
              )}

              <h1
                className="font-display font-bold tracking-tight text-white leading-[1.08]"
                style={{ fontSize: 'clamp(2.1rem, 3.8vw, 3.35rem)' }}
              >
                {brandName}
              </h1>

              {heroMessage && (
                <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-xl">
                  {heroMessage}
                </p>
              )}

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  to={paths.companies}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold bg-[#D7B56D] text-[#101F38] hover:bg-[#be9b52] transition-colors"
                >
                  <span>{copy.home.exploreUnits}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to={paths.about}
                  className="inline-flex items-center px-5 py-3 text-sm font-medium text-white border border-white/25 hover:border-[#D7B56D] hover:text-[#D7B56D] transition-colors"
                >
                  {copy.home.learnMore}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <HeroShowcase
                promotions={promotions}
                news={news}
                lang={lang}
                brandName={brandName}
                fallbackCover={heroCover}
              />
            </div>
          </div>

          {/* Quick Unit Navigation Strip */}
          {business_units.length > 0 && (
            <div className="mt-14 pt-8 border-t border-white/15 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {business_units.map((unit) => (
                <Link
                  key={unit.id}
                  to={`${paths.companies}/${unit.slug}`}
                  className="group border border-white/15 bg-[#172B49]/65 hover:border-[#D7B56D] px-4 py-3.5 transition-colors"
                >
                  <div className="text-xs font-semibold text-white group-hover:text-[#D7B56D] transition-colors truncate">
                    {unit.name[lang] || unit.name.pt}
                  </div>
                  <div className="mt-1 text-[11px] text-white/60 truncate">
                    {STATUS_LABELS[unit.operational_status][lang]}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Group Overview & Mission / Vision / Values */}
      <section className="py-16 sm:py-20 bg-white border-b border-slate-200">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold tracking-wider text-[#be9b52]">
                {copy.about.eyebrow}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#101F38] tracking-tight">
                {copy.home.groupOverviewTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#182335]/85 leading-relaxed whitespace-pre-line">
                {profile.group_presentation[lang] || profile.group_presentation.pt}
              </p>
              <div className="pt-2">
                <Link
                  to={paths.about}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#101F38] hover:text-[#be9b52] transition-colors"
                >
                  <span>{copy.home.learnMore}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-slate-200 bg-[#F5F6F8] p-6">
                <h3 className="font-display text-base font-bold text-[#101F38]">
                  {copy.home.visionTitle}
                </h3>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {profile.vision[lang] || profile.vision.pt}
                </p>
              </div>
              <div className="border border-slate-200 bg-[#F5F6F8] p-6">
                <h3 className="font-display text-base font-bold text-[#101F38]">
                  {copy.home.missionTitle}
                </h3>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {profile.mission[lang] || profile.mission.pt}
                </p>
              </div>
              <div className="md:col-span-2 border border-slate-200 bg-[#F5F6F8] p-6">
                <h3 className="font-display text-base font-bold text-[#101F38]">
                  {copy.home.valuesTitle}
                </h3>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-sm text-slate-600 leading-relaxed">
                  {(profile.values[lang] || profile.values.pt)
                    .split('\n')
                    .map((line) => line.trim())
                    .filter(Boolean)
                    .map((line, i) => {
                      const sepIdx = line.indexOf(':');
                      if (sepIdx > 0 && sepIdx < 40) {
                        const title = line.slice(0, sepIdx);
                        const desc = line.slice(sepIdx + 1).trim();
                        return (
                          <div key={i}>
                            <strong className="text-[#101F38] font-semibold">{title}:</strong> {desc}
                          </div>
                        );
                      }
                      return <div key={i}>{line}</div>;
                    })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Promotions & Events Feed */}
      <section className="py-16 sm:py-20 bg-[#F5F6F8] border-b border-slate-200">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#101F38] tracking-tight">
                {copy.home.feedTitle}
              </h2>
              <p className="mt-2 text-slate-600 leading-relaxed">{copy.home.feedSubtitle}</p>
            </div>
            <Link
              to={paths.promotions}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#101F38] hover:text-[#be9b52] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{copy.home.viewAllFeed}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex flex-wrap gap-2 mb-8" role="group" aria-label={copy.home.feedTitle}>
            {feedFilterButtons.map((btn) => {
              const active = feedFilter === btn.key;
              return (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => setFeedFilter(btn.key)}
                  aria-pressed={active}
                  className={`px-4 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#101F38] text-white border-[#101F38]'
                      : 'bg-white text-[#101F38] border-slate-200 hover:border-[#101F38]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>

          {visibleFeedItems.length === 0 ? (
            <div className="bg-white border border-slate-200 p-8 text-sm text-slate-500">
              {copy.promotions.empty}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleFeedItems.map((item) => {
                const ctaLabel =
                  item.cta_label[lang] ||
                  item.cta_label.pt ||
                  (item.media_type === 'news'
                    ? copy.promotions.readArticle
                    : copy.promotions.openLink);

                return (
                  <article
                    key={item.id}
                    className="bg-white border border-slate-200 flex flex-col justify-between overflow-hidden"
                  >
                    <div>
                      <div className="aspect-16/9 border-b border-slate-100 overflow-hidden bg-[#101F38]/5">
                        <PromotionMedia
                          mediaType={item.media_type}
                          videoUrl={item.video_url}
                          imageUrl={item.resolvedImage}
                          alt={item.resolvedTitle}
                          mode="card"
                          fallbackLabel={brandName}
                        />
                      </div>

                      <div className="p-6 space-y-2.5">
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2">
                          <span className="font-semibold text-[#be9b52]">
                            {copy.promotions.kindLabel[item.kind]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{copy.promotions.mediaLabel[item.media_type]}</span>
                        </div>

                        <h3 className="font-display text-lg font-bold text-[#101F38] leading-snug">
                          {item.resolvedTitle}
                        </h3>

                        {item.resolvedDescription && (
                          <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                            {item.resolvedDescription}
                          </p>
                        )}

                        {(item.event_date || item.event_location) && (
                          <div className="pt-1 flex flex-wrap gap-4 text-xs text-slate-500 tabular-nums">
                            {item.event_date && (
                              <span className="inline-flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-[#be9b52]" aria-hidden="true" />
                                <span>{formatDisplayDate(item.event_date, lang)}</span>
                              </span>
                            )}
                            {item.event_location && (
                              <span className="inline-flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-[#be9b52]" aria-hidden="true" />
                                <span>{item.event_location}</span>
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {item.resolvedHref && (
                      <div className="px-6 py-4 border-t border-slate-100">
                        {item.isExternal ? (
                          <a
                            href={item.resolvedHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#101F38] hover:text-[#be9b52] transition-colors"
                          >
                            <span>{ctaLabel}</span>
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        ) : (
                          <Link
                            to={item.resolvedHref}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#101F38] hover:text-[#be9b52] transition-colors"
                          >
                            <span>{ctaLabel}</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Our Companies (Business Units) */}
      <section className="py-16 sm:py-20 bg-white border-b border-slate-200">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#101F38] tracking-tight">
                {copy.home.unitsTitle}
              </h2>
              <p className="mt-2 text-slate-600 leading-relaxed">{copy.home.unitsSubtitle}</p>
            </div>
            <Link
              to={paths.companies}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#101F38] hover:text-[#be9b52] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{copy.home.viewAllUnits}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {business_units.map((unit, idx) => {
              const unitName = unit.name[lang] || unit.name.pt;
              return (
                <Link
                  key={unit.id}
                  to={`${paths.companies}/${unit.slug}`}
                  className="group bg-[#F5F6F8] border border-slate-200 hover:border-[#101F38] transition-colors flex flex-col justify-between overflow-hidden"
                >
                  <div>
                    <div className="aspect-16/9 border-b border-slate-100 overflow-hidden">
                      <BrandImage
                        src={unit.cover_image_url}
                        alt={unitName}
                        fallbackLabel={unitName}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </div>
                    <div className="p-6">
                      <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
                        <span className="font-mono tabular-nums text-[#be9b52] font-semibold">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span>
                          {unit.sector[lang] || unit.sector.pt}
                          <span aria-hidden="true"> · </span>
                          <span className="text-[#101F38] font-medium">
                            {STATUS_LABELS[unit.operational_status][lang]}
                          </span>
                        </span>
                      </div>

                      <h3 className="mt-3 font-display text-lg font-bold text-[#101F38] group-hover:text-[#172B49]">
                        {unitName}
                      </h3>

                      <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-3">
                        {unit.short_presentation[lang] || unit.short_presentation.pt}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#101F38] group-hover:text-[#be9b52]">
                    <span>{copy.home.viewUnit}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Services Highlights */}
      {services.length > 0 && (
        <section className="py-16 sm:py-20 bg-[#F5F6F8] border-b border-slate-200">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="max-w-2xl">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#101F38] tracking-tight">
                  {copy.home.servicesTitle}
                </h2>
                <p className="mt-2 text-slate-600 leading-relaxed">{copy.home.servicesSubtitle}</p>
              </div>
              <Link
                to={paths.services}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#101F38] hover:text-[#be9b52] transition-colors whitespace-nowrap shrink-0"
              >
                <span>{copy.home.viewAllServices}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {services.slice(0, 6).map((srv) => (
                <div key={srv.id} className="bg-white border border-slate-200 p-6 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-slate-500">
                      <span>{srv.category[lang] || srv.category.pt}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{copy.services.availability[srv.availability_status]}</span>
                    </div>
                    <h3 className="mt-3 font-display text-base font-bold text-[#101F38]">
                      {srv.title[lang] || srv.title.pt}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {srv.description[lang] || srv.description.pt}
                    </p>
                  </div>
                  {srv.optional_price && (
                    <div className="mt-4 pt-3 border-t border-slate-100 text-xs font-mono tabular-nums font-semibold text-[#101F38]">
                      {srv.optional_price}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Recent News & Digital Applications Split */}
      <section className="py-16 sm:py-20 bg-white border-b border-slate-200">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* News Column */}
          <div className="lg:col-span-7">
            <div className="flex items-end justify-between gap-4 mb-6">
              <h2 className="font-display text-2xl font-bold text-[#101F38]">
                {copy.home.newsTitle}
              </h2>
              <Link
                to={paths.news}
                className="text-sm font-semibold text-[#101F38] hover:text-[#be9b52] transition-colors whitespace-nowrap shrink-0"
              >
                {copy.home.viewAllNews}
              </Link>
            </div>

            {visibleNews.length === 0 ? (
              <div className="bg-[#F5F6F8] border border-slate-200 p-8 text-sm text-slate-500">
                {copy.news.empty}
              </div>
            ) : (
              <div className="space-y-4">
                {visibleNews.map((item) => (
                  <Link
                    key={item.id}
                    to={`${paths.news}/${item.slug}`}
                    className="group bg-[#F5F6F8] border border-slate-200 hover:border-[#101F38] transition-colors grid grid-cols-1 sm:grid-cols-12 overflow-hidden"
                  >
                    <div className="sm:col-span-4 h-44 sm:h-auto">
                      <BrandImage
                        src={item.cover_image_url}
                        alt={item.title[lang] || item.title.pt}
                        fallbackLabel={brandName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="sm:col-span-8 p-6 flex flex-col justify-between">
                      <div>
                        <div className="text-xs text-slate-500 tabular-nums">
                          <span>{item.category[lang] || item.category.pt}</span>
                          {item.published_at && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span>{formatDisplayDate(item.published_at, lang)}</span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-2 font-display text-lg font-bold text-[#101F38] group-hover:text-[#be9b52] transition-colors">
                          {item.title[lang] || item.title.pt}
                        </h3>
                        <p className="mt-2 text-sm text-slate-600 line-clamp-2">
                          {item.summary[lang] || item.summary.pt}
                        </p>
                      </div>
                      <div className="mt-4 text-xs font-semibold text-[#101F38] inline-flex items-center gap-1">
                        <span>{copy.news.readMore}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Android Applications Column */}
          <div className="lg:col-span-5">
            <div className="flex items-end justify-between gap-4 mb-6">
              <h2 className="font-display text-2xl font-bold text-[#101F38]">
                {copy.home.appsTitle}
              </h2>
              <Link
                to={paths.apps}
                className="text-sm font-semibold text-[#101F38] hover:text-[#be9b52] transition-colors whitespace-nowrap shrink-0"
              >
                {copy.home.viewAppsCenter}
              </Link>
            </div>

            <div className="bg-[#101F38] text-white p-8 border border-[#172B49]">
              <p className="text-sm text-white/80 leading-relaxed">{copy.home.appsSubtitle}</p>

              {applications.length === 0 ? (
                <div className="mt-6 pt-6 border-t border-white/15 text-sm text-white/65">
                  {copy.home.noAppsYet}
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  {applications.slice(0, 3).map((app) => {
                    const platformLinks = [
                      { label: 'GitHub', url: app.hosting_links?.github_url || '' },
                      { label: 'Cloudflare', url: app.hosting_links?.cloudflare_pages_url || '' },
                      { label: 'Firebase', url: app.hosting_links?.firebase_url || '' },
                      { label: 'Netlify', url: app.hosting_links?.netlify_url || '' },
                      { label: 'Google Play', url: app.hosting_links?.google_play_url || '' },
                    ].filter((item) => Boolean(item.url));

                    return (
                      <div
                        key={app.id}
                        className="border border-white/15 bg-[#172B49]/70 p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <div className="font-display font-semibold text-white truncate">
                              {app.name}
                            </div>
                            <div className="text-xs text-white/70 font-mono tabular-nums mt-0.5">
                              v{app.current_version || '1.0.0'}
                              {app.apk_size ? ` · ${app.apk_size}` : ''}
                            </div>
                          </div>
                          {app.download_url ? (
                            <a
                              href={app.download_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#D7B56D] text-[#101F38] hover:bg-[#be9b52] transition-colors shrink-0"
                            >
                              <Download className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>APK</span>
                            </a>
                          ) : platformLinks.length === 0 ? (
                            <Link
                              to={paths.apps}
                              className="text-xs text-[#D7B56D] hover:underline shrink-0"
                            >
                              {copy.home.viewAppsCenter}
                            </Link>
                          ) : null}
                        </div>

                        {platformLinks.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1 border-t border-white/10">
                            {platformLinks.map((plat) => (
                              <a
                                key={plat.label}
                                href={plat.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold border border-white/20 text-white hover:border-[#D7B56D] hover:text-[#D7B56D] transition-colors"
                              >
                                <span>{plat.label}</span>
                                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-6">
                <Link
                  to={paths.apps}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#D7B56D] hover:underline"
                >
                  <span>{copy.home.viewAppsCenter}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Institutional Contact Callout */}
      <section className="py-16 bg-[#F5F6F8]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="border border-slate-200 bg-white p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl space-y-3">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#101F38]">
                {copy.home.contactBandTitle}
              </h2>
              <p className="text-slate-600 leading-relaxed">{copy.home.contactBandSubtitle}</p>

              {hasAnyContact && (
                <div className="pt-2 flex flex-wrap gap-4 text-sm text-[#101F38]">
                  {profile.whatsapp && (
                    <a
                      href={getWhatsAppHref(profile.whatsapp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-[#101F38] bg-white text-[#101F38] hover:bg-[#101F38] hover:text-white transition-colors"
                    >
                      <MessageSquare className="w-4 h-4 text-[#be9b52]" aria-hidden="true" />
                      <span>{copy.contact.directWhatsApp}</span>
                    </a>
                  )}
                  {(profile.email_institutional || profile.email_general) && (
                    <a
                      href={`mailto:${encodeURIComponent(profile.email_institutional || profile.email_general)}`}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold border border-slate-300 bg-white text-[#101F38] hover:border-[#101F38] transition-colors"
                    >
                      <Mail className="w-4 h-4 text-[#be9b52]" aria-hidden="true" />
                      <span>{copy.contact.directEmail}</span>
                    </a>
                  )}
                  {(profile.full_address || profile.province) && (
                    <span className="inline-flex items-center gap-2 text-slate-700">
                      <MapPin className="w-4 h-4 text-[#be9b52]" aria-hidden="true" />
                      <span>
                        {profile.full_address ||
                          [profile.municipality, profile.province, profile.country]
                            .filter(Boolean)
                            .join(', ')}
                      </span>
                    </span>
                  )}
                </div>
              )}
            </div>

            <Link
              to={paths.contact}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold bg-[#101F38] text-white hover:bg-[#172B49] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{copy.home.contactCta}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
