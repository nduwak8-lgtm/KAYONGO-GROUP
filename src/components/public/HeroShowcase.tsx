import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { UI_COPY } from '../../i18n/translations';
import { parseVideoSource } from '../../utils/media';
import { formatDisplayDate, getLocalizedPaths, switchPathLanguage } from '../../utils/routes';
import type { Language, NewsArticle, PromotionItem, PromotionMediaType } from '../../types/cms';
import { PromotionMedia } from './PromotionMedia';

interface HeroShowcaseProps {
  promotions: PromotionItem[];
  news: NewsArticle[];
  lang: Language;
  brandName: string;
  fallbackCover: string;
}

interface ShowcaseSlide {
  id: string;
  mediaType: PromotionMediaType;
  kindLabel: string;
  metaText: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  videoUrl: string;
  href: string;
  isExternal: boolean;
  ctaLabel: string;
  durationSeconds: number;
}

function normalizeTargetHref(rawUrl: string, lang: Language): { href: string; isExternal: boolean } {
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

export const HeroShowcase: React.FC<HeroShowcaseProps> = ({
  promotions,
  news,
  lang,
  brandName,
  fallbackCover,
}) => {
  const copy = UI_COPY[lang];
  const paths = getLocalizedPaths(lang);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);

  const slides: ShowcaseSlide[] = useMemo(() => {
    const newsMap = new Map(news.map((n) => [n.id, n]));
    const linkedNewsIds = new Set<string>();
    const items: ShowcaseSlide[] = [];

    const heroPromos = promotions.filter(
      (p) => p.is_active && (p.placement === 'hero' || p.placement === 'both')
    );

    for (const promo of heroPromos) {
      const linked = promo.linked_news_id ? newsMap.get(promo.linked_news_id) : undefined;
      if (linked) linkedNewsIds.add(linked.id);

      const resolvedTitle =
        promo.title[lang] ||
        promo.title.pt ||
        (linked ? linked.title[lang] || linked.title.pt : '');
      const resolvedSubtitle =
        promo.subtitle[lang] ||
        promo.subtitle.pt ||
        promo.description[lang] ||
        promo.description.pt ||
        (linked ? linked.summary[lang] || linked.summary.pt : '');

      const rawHref =
        promo.target_url || (linked ? `/${lang}/${lang === 'en' ? 'news' : 'noticias'}/${linked.slug}` : '');
      const { href, isExternal } = normalizeTargetHref(rawHref, lang);

      const mediaKindLabel = copy.home.showcaseKinds[promo.media_type];
      const promoKindLabel: string = copy.promotions.kindLabel[promo.kind];
      const metaParts: string[] = [promoKindLabel];
      if (promo.event_date) metaParts.push(formatDisplayDate(promo.event_date, lang));
      else if (linked?.published_at) metaParts.push(formatDisplayDate(linked.published_at, lang));
      if (promo.event_location) metaParts.push(promo.event_location);

      items.push({
        id: promo.id,
        mediaType: promo.media_type,
        kindLabel: mediaKindLabel,
        metaText: metaParts.filter(Boolean).join(' · '),
        title: resolvedTitle,
        subtitle: resolvedSubtitle,
        imageUrl: promo.image_url || linked?.cover_image_url || fallbackCover,
        videoUrl: promo.video_url || '',
        href,
        isExternal,
        ctaLabel:
          promo.cta_label[lang] ||
          promo.cta_label.pt ||
          (promo.media_type === 'news' ? copy.home.showcaseReadNews : copy.home.showcaseReadMore),
        durationSeconds: promo.duration_seconds || 8,
      });
    }

    // Automatically include published featured news not already linked to a hero promo
    const featuredNews = news.filter(
      (n) =>
        n.is_featured &&
        (n.language_mode === 'both' || n.language_mode === lang) &&
        !linkedNewsIds.has(n.id)
    );

    for (const art of featuredNews) {
      items.push({
        id: `news-${art.id}`,
        mediaType: 'news',
        kindLabel: copy.home.showcaseKinds.news,
        metaText: [
          art.category[lang] || art.category.pt,
          art.published_at ? formatDisplayDate(art.published_at, lang) : '',
        ]
          .filter(Boolean)
          .join(' · '),
        title: art.title[lang] || art.title.pt,
        subtitle: art.summary[lang] || art.summary.pt,
        imageUrl: art.cover_image_url || fallbackCover,
        videoUrl: '',
        href: `${paths.news}/${art.slug}`,
        isExternal: false,
        ctaLabel: copy.home.showcaseReadNews,
        durationSeconds: 8,
      });
    }

    return items;
  }, [promotions, news, lang, fallbackCover, copy, paths.news]);

  useEffect(() => {
    if (activeIndex >= slides.length) {
      setActiveIndex(0);
    }
  }, [slides.length, activeIndex]);

  const currentSlide = slides[activeIndex];

  useEffect(() => {
    if (!isPlaying || slides.length <= 1 || !currentSlide) return;
    const ms = Math.max(3, currentSlide.durationSeconds) * 1000;
    const timer = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, ms);
    return () => window.clearTimeout(timer);
  }, [isPlaying, slides.length, currentSlide, activeIndex]);

  if (slides.length === 0) {
    return (
      <div className="bg-[#0a1426]/85 border border-white/15 aspect-16/9 overflow-hidden">
        <img
          src={fallbackCover}
          alt={brandName}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const parsedVideo =
    currentSlide.mediaType === 'video' ? parseVideoSource(currentSlide.videoUrl) : null;
  const showMuteControl = currentSlide.mediaType === 'video' && parsedVideo?.kind !== 'invalid';

  return (
    <div
      className="bg-[#0a1426]/90 border border-white/15 overflow-hidden"
      aria-roledescription="carousel"
      aria-label={copy.home.showcaseEyebrow}
    >
      {/* Top Toolbar */}
      <div className="px-4 sm:px-5 py-3 border-b border-white/10 flex items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold tracking-wider text-[#D7B56D] truncate">
            {copy.home.showcaseEyebrow}
          </span>
          <span className="text-white/30" aria-hidden="true">
            ·
          </span>
          <span className="text-white/80 font-medium truncate">{currentSlide.kindLabel}</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {showMuteControl && (
            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              aria-label={isMuted ? copy.home.showcaseUnmute : copy.home.showcaseMute}
              title={isMuted ? copy.home.showcaseUnmute : copy.home.showcaseMute}
              className="p-1.5 text-white/75 hover:text-[#D7B56D] border border-white/15 hover:border-[#D7B56D]/60 transition-colors cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          )}
          {slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                aria-label={isPlaying ? copy.home.showcasePause : copy.home.showcasePlay}
                title={isPlaying ? copy.home.showcasePause : copy.home.showcasePlay}
                className="p-1.5 text-white/75 hover:text-[#D7B56D] border border-white/15 hover:border-[#D7B56D]/60 transition-colors cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length)
                }
                aria-label={copy.home.showcasePrev}
                className="p-1.5 text-white/75 hover:text-[#D7B56D] border border-white/15 hover:border-[#D7B56D]/60 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % slides.length)}
                aria-label={copy.home.showcaseNext}
                className="p-1.5 text-white/75 hover:text-[#D7B56D] border border-white/15 hover:border-[#D7B56D]/60 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Media Stage */}
      <div className="aspect-16/9 w-full bg-[#0a1426] overflow-hidden">
        <PromotionMedia
          mediaType={currentSlide.mediaType}
          videoUrl={currentSlide.videoUrl}
          imageUrl={currentSlide.imageUrl}
          alt={currentSlide.title || brandName}
          mode="hero"
          muted={isMuted}
          fallbackLabel={brandName}
        />
      </div>

      {/* Caption & Navigation Strip */}
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            {currentSlide.metaText && (
              <div className="text-xs text-[#D7B56D]/90 tabular-nums truncate">
                {currentSlide.metaText}
              </div>
            )}
            <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-snug">
              {currentSlide.title}
            </h2>
            {currentSlide.subtitle && (
              <p className="text-xs sm:text-sm text-white/75 leading-relaxed line-clamp-2">
                {currentSlide.subtitle}
              </p>
            )}
          </div>

          {currentSlide.href && (
            <div className="shrink-0">
              {currentSlide.isExternal ? (
                <a
                  href={currentSlide.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#D7B56D] text-[#101F38] hover:bg-[#be9b52] transition-colors whitespace-nowrap"
                >
                  <span>{currentSlide.ctaLabel}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              ) : (
                <Link
                  to={currentSlide.href}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#D7B56D] text-[#101F38] hover:bg-[#be9b52] transition-colors whitespace-nowrap"
                >
                  <span>{currentSlide.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Slide Selectors */}
        {slides.length > 1 && (
          <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {slides.map((s, idx) => {
                const active = idx === activeIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={s.title}
                    aria-current={active ? 'true' : undefined}
                    className={`px-2.5 py-1 text-[11px] font-mono tabular-nums border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#D7B56D] text-[#101F38] border-[#D7B56D] font-semibold'
                        : 'border-white/20 text-white/70 hover:border-white/45 hover:text-white'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </button>
                );
              })}
            </div>
            <Link
              to={paths.promotions}
              className="text-xs font-semibold text-[#D7B56D] hover:underline whitespace-nowrap shrink-0"
            >
              {copy.home.viewAllFeed}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};
