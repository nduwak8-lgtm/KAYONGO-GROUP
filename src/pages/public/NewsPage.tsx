import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { UI_COPY } from '../../i18n/translations';
import { formatDisplayDate, getLocalizedPaths } from '../../utils/routes';
import { BrandImage } from '../../components/common/BrandImage';

export const NewsPage: React.FC = () => {
  const { data, loading, lang } = usePortal();
  const copy = UI_COPY[lang];
  const paths = getLocalizedPaths(lang);

  if (loading || !data) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-16 animate-pulse space-y-6">
        <div className="h-10 w-64 bg-slate-100" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-72 bg-slate-100" />
          ))}
        </div>
      </div>
    );
  }

  const articles = data.news.filter(
    (n) => n.language_mode === 'both' || n.language_mode === lang
  );

  return (
    <div className="bg-[#F5F6F8] min-h-[70vh]">
      <section className="bg-[#101F38] text-white py-14 sm:py-16">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            {copy.news.title}
          </h1>
          <p className="mt-3 text-white/75 max-w-2xl leading-relaxed">{copy.news.subtitle}</p>
        </div>
      </section>

      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {articles.length === 0 ? (
          <div className="bg-white border border-slate-200 p-10 text-sm text-slate-500">
            {copy.news.empty}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.map((article) => {
              const title = article.title[lang] || article.title.pt;
              return (
                <Link
                  key={article.id}
                  to={`${paths.news}/${article.slug}`}
                  className="group bg-white border border-slate-200 hover:border-[#101F38] transition-colors flex flex-col justify-between overflow-hidden"
                >
                  <div>
                    <div className="aspect-16/9 border-b border-slate-100 overflow-hidden">
                      <BrandImage
                        src={article.cover_image_url}
                        alt={title}
                        fallbackLabel={title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-6">
                      <div className="text-xs text-slate-500 tabular-nums">
                        <span>{article.category[lang] || article.category.pt}</span>
                        {article.published_at && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{formatDisplayDate(article.published_at, lang)}</span>
                          </>
                        )}
                        {article.is_featured && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="font-semibold text-[#be9b52]">{copy.news.featured}</span>
                          </>
                        )}
                      </div>
                      <h2 className="mt-2 font-display text-xl font-bold text-[#101F38] group-hover:text-[#be9b52] transition-colors">
                        {title}
                      </h2>
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-3">
                        {article.summary[lang] || article.summary.pt}
                      </p>
                    </div>
                  </div>
                  <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#101F38]">
                    <span>{copy.news.readMore}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
