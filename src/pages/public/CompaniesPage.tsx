import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { STATUS_LABELS, UI_COPY } from '../../i18n/translations';
import { getLocalizedPaths } from '../../utils/routes';
import { BrandImage } from '../../components/common/BrandImage';
import type { OperationalStatus } from '../../types/cms';

export const CompaniesPage: React.FC = () => {
  const { data, loading, lang } = usePortal();
  const copy = UI_COPY[lang];
  const paths = getLocalizedPaths(lang);
  const [statusFilter, setStatusFilter] = useState<'all' | OperationalStatus>('all');

  if (loading || !data) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-16 animate-pulse space-y-6">
        <div className="h-10 w-64 bg-slate-100" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-64 bg-slate-100" />
          ))}
        </div>
      </div>
    );
  }

  const units = data.business_units.filter((u) =>
    statusFilter === 'all' ? true : u.operational_status === statusFilter
  );

  const filterOptions: Array<{ value: 'all' | OperationalStatus; label: string }> = [
    { value: 'all', label: copy.companies.allStatuses },
    { value: 'operational', label: STATUS_LABELS.operational[lang] },
    { value: 'operational_prep', label: STATUS_LABELS.operational_prep[lang] },
    { value: 'in_development', label: STATUS_LABELS.in_development[lang] },
    { value: 'planned', label: STATUS_LABELS.planned[lang] },
  ];

  return (
    <div className="bg-[#F5F6F8] min-h-[70vh]">
      <section className="bg-[#101F38] text-white py-14 sm:py-16">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            {copy.companies.title}
          </h1>
          <p className="mt-3 text-white/75 max-w-2xl leading-relaxed">{copy.companies.subtitle}</p>
        </div>
      </section>

      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-slate-200 p-6 mb-8 text-sm text-slate-600 leading-relaxed">
          {copy.companies.structureNote}
        </div>

        {/* Interactive Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 mb-8">
          {filterOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatusFilter(opt.value)}
              className={`px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                statusFilter === opt.value
                  ? 'bg-[#101F38] text-white border-[#101F38]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {units.map((unit) => {
            const name = unit.name[lang] || unit.name.pt;
            const sector = unit.sector[lang] || unit.sector.pt;
            const summary = unit.short_presentation[lang] || unit.short_presentation.pt;
            return (
              <Link
                key={unit.id}
                to={`${paths.companies}/${unit.slug}`}
                className="group bg-white border border-slate-200 hover:border-[#101F38] transition-colors flex flex-col justify-between overflow-hidden"
              >
                <div>
                  <div className="aspect-16/9 border-b border-slate-100 overflow-hidden">
                    <BrandImage
                      src={unit.cover_image_url}
                      alt={name}
                      fallbackLabel={name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6">
                    <div className="text-xs text-slate-500">
                      <span>{sector}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-medium text-[#101F38]">
                        {STATUS_LABELS[unit.operational_status][lang]}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-xl font-bold text-[#101F38] group-hover:text-[#be9b52] transition-colors">
                      {name}
                    </h2>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {summary}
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
      </section>
    </div>
  );
};
