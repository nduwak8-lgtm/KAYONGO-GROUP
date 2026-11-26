import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Phone } from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { STATUS_LABELS, UI_COPY } from '../../i18n/translations';
import { getLocalizedPaths } from '../../utils/routes';
import { BrandImage } from '../../components/common/BrandImage';

export const CompanyDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data, loading, lang } = usePortal();
  const copy = UI_COPY[lang];
  const paths = getLocalizedPaths(lang);

  if (loading || !data) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-16 animate-pulse space-y-6">
        <div className="h-10 w-72 bg-slate-100" />
        <div className="h-64 bg-slate-100" />
      </div>
    );
  }

  const unit = data.business_units.find((u) => u.slug === slug);
  if (!unit) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#101F38]">{copy.notFound.title}</h1>
        <Link to={paths.companies} className="inline-block text-sm font-semibold text-[#be9b52] hover:underline">
          {copy.companies.backToList}
        </Link>
      </div>
    );
  }

  const name = unit.name[lang] || unit.name.pt;
  const sector = unit.sector[lang] || unit.sector.pt;
  const presentation = unit.short_presentation[lang] || unit.short_presentation.pt;
  const description = unit.description[lang] || unit.description.pt;
  const objectives = unit.objectives[lang] || unit.objectives.pt;
  const servicesList = unit.services_list[lang]?.length ? unit.services_list[lang] : unit.services_list.pt;
  const linkedServices = data.services.filter((s) => s.unit_id === unit.id);

  return (
    <div className="bg-white">
      {/* Header */}
      <section className="bg-[#101F38] text-white py-14 sm:py-16">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            to={paths.companies}
            className="inline-flex items-center gap-2 text-xs font-medium text-white/70 hover:text-[#D7B56D] transition-colors mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{copy.companies.backToList}</span>
          </Link>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="text-xs text-[#D7B56D] font-medium">
                <span>{sector}</span>
                <span aria-hidden="true"> · </span>
                <span>{STATUS_LABELS[unit.operational_status][lang]}</span>
              </div>
              <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight">
                {name}
              </h1>
              <p className="mt-3 text-white/80 max-w-2xl leading-relaxed">{presentation}</p>
            </div>

            {unit.logo_url && (
              <div className="bg-white/5 border border-white/15 p-4 shrink-0">
                <img
                  src={unit.logo_url}
                  alt={name}
                  referrerPolicy="no-referrer"
                  className="h-16 w-auto object-contain"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        {/* Transparent Project-Phase Notice when not operational */}
        {unit.operational_status !== 'operational' && (
          <div className="bg-[#F5F6F8] border border-slate-200 p-5 text-sm text-[#182335]">
            <strong className="font-semibold text-[#101F38]">
              {STATUS_LABELS[unit.operational_status][lang]}:
            </strong>{' '}
            {copy.companies.projectPhaseNote}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-8">
            {unit.cover_image_url && (
              <div className="border border-slate-200 aspect-16/9 overflow-hidden">
                <BrandImage
                  src={unit.cover_image_url}
                  alt={name}
                  fallbackLabel={name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div>
              <h2 className="font-display text-2xl font-bold text-[#101F38]">
                {copy.about.presentation}
              </h2>
              <p className="mt-3 text-[#182335]/85 leading-relaxed whitespace-pre-line">
                {description}
              </p>
            </div>

            {objectives && (
              <div>
                <h2 className="font-display text-xl font-bold text-[#101F38]">
                  {copy.companies.objectives}
                </h2>
                <p className="mt-3 text-[#182335]/85 leading-relaxed whitespace-pre-line">
                  {objectives}
                </p>
              </div>
            )}

            {unit.gallery && unit.gallery.length > 0 && (
              <div>
                <h2 className="font-display text-xl font-bold text-[#101F38] mb-4">
                  {copy.companies.gallery}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {unit.gallery.map((imgUrl, i) => (
                    <div key={`${imgUrl}-${i}`} className="border border-slate-200 aspect-4/3 overflow-hidden">
                      <BrandImage
                        src={imgUrl}
                        alt={`${name} ${i + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 space-y-6">
            {servicesList.length > 0 && (
              <div className="border border-slate-200 bg-[#F5F6F8] p-6">
                <h3 className="font-display text-base font-bold text-[#101F38] mb-4">
                  {copy.companies.servicesIncluded}
                </h3>
                <ul className="divide-y divide-slate-200 text-sm text-[#182335]">
                  {servicesList.map((srv, idx) => (
                    <li key={idx} className="py-2.5 flex items-start gap-2.5">
                      <span className="font-mono text-xs text-[#be9b52] pt-0.5 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span>{srv}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {linkedServices.length > 0 && (
              <div className="border border-slate-200 p-6 space-y-4">
                <h3 className="font-display text-base font-bold text-[#101F38]">
                  {copy.services.title}
                </h3>
                <div className="space-y-3">
                  {linkedServices.map((srv) => (
                    <div key={srv.id} className="pt-3 border-t border-slate-100 first:border-t-0 first:pt-0">
                      <div className="text-sm font-semibold text-[#101F38]">
                        {srv.title[lang] || srv.title.pt}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {copy.services.availability[srv.availability_status]}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(unit.contact_email || unit.contact_phone) && (
              <div className="border border-slate-200 p-6 space-y-3">
                <h3 className="font-display text-base font-bold text-[#101F38]">
                  {copy.companies.unitContact}
                </h3>
                {unit.contact_email && (
                  <a
                    href={`mailto:${encodeURIComponent(unit.contact_email)}`}
                    className="flex items-center gap-2 text-sm font-medium text-[#101F38] hover:text-[#be9b52] transition-colors"
                  >
                    <Mail className="w-4 h-4 text-[#be9b52]" aria-hidden="true" />
                    <span>{copy.companies.unitDirectEmail}</span>
                  </a>
                )}
                {unit.contact_phone && (
                  <a
                    href={`tel:${unit.contact_phone.replace(/\s+/g, '')}`}
                    className="flex items-center gap-2 text-sm font-medium text-[#101F38] hover:text-[#be9b52] transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#be9b52]" aria-hidden="true" />
                    <span>{copy.companies.unitDirectPhone}</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
