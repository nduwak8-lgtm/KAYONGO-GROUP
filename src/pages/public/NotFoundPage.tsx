import React from 'react';
import { Link } from 'react-router-dom';
import { usePortal } from '../../context/PortalContext';
import { UI_COPY } from '../../i18n/translations';
import { getLocalizedPaths } from '../../utils/routes';

export const NotFoundPage: React.FC = () => {
  const { lang } = usePortal();
  const copy = UI_COPY[lang];
  const paths = getLocalizedPaths(lang);

  return (
    <div className="min-h-[65vh] flex items-center justify-center bg-[#F5F6F8] px-4 py-20">
      <div className="max-w-md w-full bg-white border border-slate-200 p-10 text-center space-y-4">
        <div className="font-mono text-3xl font-bold text-[#D7B56D] tabular-nums">404</div>
        <h1 className="font-display text-2xl font-bold text-[#101F38]">{copy.notFound.title}</h1>
        <p className="text-sm text-slate-600 leading-relaxed">{copy.notFound.description}</p>
        <div className="pt-2">
          <Link
            to={paths.home}
            className="inline-flex items-center px-5 py-2.5 text-sm font-semibold bg-[#101F38] text-white hover:bg-[#172B49] transition-colors"
          >
            {copy.notFound.backHome}
          </Link>
        </div>
      </div>
    </div>
  );
};
