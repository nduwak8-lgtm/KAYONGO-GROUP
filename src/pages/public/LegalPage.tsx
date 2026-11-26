import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { usePortal } from '../../context/PortalContext';
import { UI_COPY } from '../../i18n/translations';
import { getLocalizedPaths } from '../../utils/routes';
import { BrandImage } from '../../components/common/BrandImage';

export const LegalPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data, loading, lang } = usePortal();
  const copy = UI_COPY[lang];
  const paths = getLocalizedPaths(lang);

  if (loading || !data) {
    return (
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 py-16 animate-pulse space-y-6">
        <div className="h-10 w-64 bg-slate-100" />
        <div className="h-60 bg-slate-100" />
      </div>
    );
  }

  const page = data.pages.find((p) => p.slug === slug);
  if (!page) {
    return (
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#101F38]">{copy.notFound.title}</h1>
        <Link to={paths.home} className="inline-block text-sm font-semibold text-[#be9b52] hover:underline">
          {copy.notFound.backHome}
        </Link>
      </div>
    );
  }

  const content = page.published;

  return (
    <div className="bg-white py-14 sm:py-16">
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#101F38] tracking-tight">
          {content.title[lang] || content.title.pt}
        </h1>
        {(content.subtitle[lang] || content.subtitle.pt) && (
          <p className="mt-3 text-sm text-slate-500 leading-relaxed">
            {content.subtitle[lang] || content.subtitle.pt}
          </p>
        )}

        {content.cover_image_url && (
          <div className="mt-8 border border-slate-200 aspect-16/9 overflow-hidden">
            <BrandImage
              src={content.cover_image_url}
              alt={content.title[lang] || content.title.pt}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="mt-8 pt-8 border-t border-slate-200 text-base text-[#182335] leading-[1.75] whitespace-pre-line">
          {content.body[lang] || content.body.pt}
        </div>
      </div>
    </div>
  );
};
