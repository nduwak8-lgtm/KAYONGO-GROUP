import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { UI_COPY } from '../../i18n/translations';
import { formatDisplayDate, getLocalizedPaths } from '../../utils/routes';
import { BrandImage } from '../../components/common/BrandImage';

export const NewsDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data, loading, lang } = usePortal();
  const copy = UI_COPY[lang];
  const paths = getLocalizedPaths(lang);

  if (loading || !data) {
    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-16 animate-pulse space-y-6">
        <div className="h-10 w-72 bg-slate-100" />
        <div className="h-80 bg-slate-100" />
      </div>
    );
  }

  const article = data.news.find((n) => n.slug === slug);
  if (!article) {
    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#101F38]">{copy.notFound.title}</h1>
        <Link to={paths.news} className="inline-block text-sm font-semibold text-[#be9b52] hover:underline">
          {copy.news.backToNews}
        </Link>
      </div>
    );
  }

  const title = article.title[lang] || article.title.pt;
  const content = article.content[lang] || article.content.pt;

  return (
    <article className="bg-white py-12 sm:py-16">
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          to={paths.news}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-[#101F38] transition-colors mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{copy.news.backToNews}</span>
        </Link>

        <div className="text-xs text-slate-500 tabular-nums">
          <span>{article.category[lang] || article.category.pt}</span>
          {article.published_at && (
            <>
              <span aria-hidden="true"> · </span>
              <span>{formatDisplayDate(article.published_at, lang)}</span>
            </>
          )}
          {article.author_name && (
            <>
              <span aria-hidden="true"> · </span>
              <span>{article.author_name}</span>
            </>
          )}
        </div>

        <h1 className="mt-3 font-display text-3xl sm:text-4xl font-bold text-[#101F38] tracking-tight">
          {title}
        </h1>

        {(article.summary[lang] || article.summary.pt) && (
          <p className="mt-4 text-lg text-slate-600 leading-relaxed">
            {article.summary[lang] || article.summary.pt}
          </p>
        )}

        {article.cover_image_url && (
          <div className="mt-8 border border-slate-200 aspect-16/9 overflow-hidden">
            <BrandImage
              src={article.cover_image_url}
              alt={title}
              fallbackLabel={title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="mt-10 text-base text-[#182335] leading-[1.75] whitespace-pre-line">
          {content}
        </div>
      </div>
    </article>
  );
};
