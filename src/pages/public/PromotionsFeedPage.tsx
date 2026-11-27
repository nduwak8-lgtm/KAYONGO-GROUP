import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, ExternalLink, MapPin } from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { UI_COPY } from '../../i18n/translations';
import { formatDisplayDate, getLocalizedPaths, switchPathLanguage } from '../../utils/routes';
import { PromotionMedia } from '../../components/public/PromotionMedia';
import type { Language } from '../../types/cms';

type FeedFilter = 'all' | 'ad' | 'event' | 'video' | 'news';

function resolveFeedHref(rawUrl: string, lang: Language): { href: string; isExternal: boolean } {
  const url = (rawUrl || '').trim();
  if (!url) return { href: '', isExternal: false };
  if (url.startsWith('/pt/') || url.startsWith('/en/') || url === '/pt' || url === '/en') {
    return { href: switchPathLanguage(url, lang), isExternal: false };
  }
  if (url.startsWith('/')) {
    return { href: url, isExternal: false };
  }
  return { href: url, isExternal: true };
}

export const PromotionsFeedPage: React.FC = () => {
  const { data, loading, lang } = usePortal();
  const copy = UI_COPY[lang];
  const paths = getLocalizedPaths(lang);
  const [filter, setFilter] = useState<FeedFilter>('all');

  const items = useMemo(() => {
    if (!data) return [];
    const newsMap = new Map(data.news.map((n) => [n.id, n]));
    const unitMap = new Map(data.business_units.map((u) => [u.id, u]));

    return (data.promotions || [])
      .filter((p) => p.is_active && (p.placement === 'feed' || p.placement === 'both'))
      .map((p) => {
        const linkedNews = p.linked_news_id ? newsMap.get(p.linked_news_id) : undefined;
        const unit = p.unit_id ? unitMap.get(p.unit_id) : undefined;
        const title =
          p.title[lang] || p.title.pt || (linkedNews ? linkedNews.title[lang] || linkedNews.title.pt : '');
        const subtitle = p.subtitle[lang] || p.subtitle.pt;
        const description =
          p.description[lang] ||
          p.description.pt ||
          (linkedNews ? linkedNews.summary[lang] || linkedNews.summary.pt : '');
        const rawHref =
          p.target_url || (linkedNews ? `${paths.news}/${linkedNews.slug}` : '');
        const { href, isExternal } = resolveFeedHref(rawHref, lang);

        return {
          ...p,
          resolvedTitle: title,
          resolvedSubtitle: subtitle,
          resolvedDescription: description,
          resolvedImage: p.image_url || linkedNews?.cover_image_url || '',
          resolvedHref: href,
          isExternal,
          unitName: unit ? unit.name[lang] || unit.name.pt : '',
          linkedNewsSlug: linkedNews?.slug || '',
        };
      });
  }, [data, lang, paths.news]);

  const filtered = useMemo(() => {
    if (filter === 'all') return items;
    if (filter === 'ad' || filter === 'event') return items.filter((i) => i.kind === filter);
    return items.filter((i) => i.media_type === filter);
  }, [items, filter]);

  if (loading || !data) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-16 animate-pulse">
        <div className="h-44 bg-slate-100" />
      </div>
    );
  }

  const filterButtons: Array<{ key: FeedFilter; label: string }> = [
    { key: 'all', label: copy.promotions.filters.all },
    { key: 'ad', label: copy.promotions.filters.ad },
    { key: 'event', label: copy.promotions.filters.event },
    { key: 'video', label: copy.promotions.filters.video },
    { key: 'news', label: copy.promotions.filters.news },
  ];

  return (
    <div>
      <section className="bg-[#101F38] text-white py-14 sm:py-16 border-b border-white/10">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            {copy.promotions.title}
          </h1>
          <p className="mt-3 text-white/75 max-w-3xl leading-relaxed">
            {copy.promotions.subtitle}
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-[#F5F6F8]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Interactive Filter Controls */}
          <div className="flex flex-wrap gap-2" role="group" aria-label={copy.promotions.title}>
            {filterButtons.map((btn) => {
              const active = filter === btn.key;
              return (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => setFilter(btn.key)}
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

          {filtered.length === 0 ? (
            <div className="bg-white border border-slate-200 p-10 text-sm text-slate-500">
              {copy.promotions.empty}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((item) => {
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
                          fallbackLabel={data.profile.trade_name || 'KAYONGO GROUP'}
                        />
                      </div>

                      <div className="p-6 space-y-3">
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="font-semibold text-[#be9b52]">
                            {copy.promotions.kindLabel[item.kind]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{copy.promotions.mediaLabel[item.media_type]}</span>
                          {item.unitName && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#101F38]">{item.unitName}</span>
                            </>
                          )}
                        </div>

                        <h2 className="font-display text-lg font-bold text-[#101F38] leading-snug">
                          {item.resolvedTitle}
                        </h2>

                        {item.resolvedSubtitle && (
                          <p className="text-xs font-medium text-slate-500">
                            {item.resolvedSubtitle}
                          </p>
                        )}

                        {item.resolvedDescription && (
                          <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                            {item.resolvedDescription}
                          </p>
                        )}

                        {(item.event_date || item.event_location) && (
                          <div className="pt-2 space-y-1 text-xs text-slate-600 tabular-nums">
                            {item.event_date && (
                              <div className="flex items-center gap-2">
                                <Calendar className="w-3.5 h-3.5 text-[#be9b52]" aria-hidden="true" />
                                <span>{formatDisplayDate(item.event_date, lang)}</span>
                              </div>
                            )}
                            {item.event_location && (
                              <div className="flex items-center gap-2">
                                <MapPin className="w-3.5 h-3.5 text-[#be9b52]" aria-hidden="true" />
                                <span>{item.event_location}</span>
                              </div>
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
    </div>
  );
};
