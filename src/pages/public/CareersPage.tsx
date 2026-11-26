import React from 'react';
import { Briefcase, Mail } from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { UI_COPY } from '../../i18n/translations';
import { formatDisplayDate } from '../../utils/routes';

export const CareersPage: React.FC = () => {
  const { data, loading, lang } = usePortal();
  const copy = UI_COPY[lang];

  if (loading || !data) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-16 animate-pulse space-y-6">
        <div className="h-10 w-64 bg-slate-100" />
        <div className="h-44 bg-slate-100" />
      </div>
    );
  }

  const unitMap = new Map(data.business_units.map((u) => [u.id, u]));

  return (
    <div className="bg-[#F5F6F8] min-h-[70vh]">
      <section className="bg-[#101F38] text-white py-14 sm:py-16">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            {copy.careers.title}
          </h1>
          <p className="mt-3 text-white/75 max-w-2xl leading-relaxed">{copy.careers.subtitle}</p>
        </div>
      </section>

      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {data.jobs.length === 0 ? (
          <div className="bg-white border border-slate-200 p-10 text-center space-y-3">
            <Briefcase className="w-8 h-8 text-[#101F38]/50 mx-auto" aria-hidden="true" />
            <p className="text-sm text-slate-600 max-w-md mx-auto">{copy.careers.empty}</p>
          </div>
        ) : (
          <div className="space-y-6">
            {data.jobs.map((job) => {
              const unit = job.unit_id ? unitMap.get(job.unit_id) : undefined;
              const title = job.title[lang] || job.title.pt;
              return (
                <article key={job.id} className="bg-white border border-slate-200 p-7 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-500">
                        <span>{unit ? unit.name[lang] || unit.name.pt : 'KAYONGO GROUP'}</span>
                        {(job.department[lang] || job.department.pt) && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{job.department[lang] || job.department.pt}</span>
                          </>
                        )}
                        {(job.contract_type[lang] || job.contract_type.pt) && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{job.contract_type[lang] || job.contract_type.pt}</span>
                          </>
                        )}
                      </div>
                      <h2 className="mt-2 font-display text-xl font-bold text-[#101F38]">{title}</h2>
                    </div>

                    <div className="text-xs text-slate-600 space-y-1 md:text-right shrink-0">
                      {job.location && (
                        <div>
                          {copy.careers.location}: <strong className="text-[#101F38]">{job.location}</strong>
                        </div>
                      )}
                      {job.application_deadline && (
                        <div className="tabular-nums">
                          {copy.careers.deadline}:{' '}
                          <strong className="text-[#101F38]">
                            {formatDisplayDate(job.application_deadline, lang)}
                          </strong>
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {job.description[lang] || job.description.pt}
                  </p>

                  {(job.requirements[lang] || job.requirements.pt) && (
                    <div className="pt-4 border-t border-slate-100">
                      <h3 className="text-xs font-semibold text-[#101F38] mb-2">
                        {copy.careers.requirements}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                        {job.requirements[lang] || job.requirements.pt}
                      </p>
                    </div>
                  )}

                  {job.application_email && (
                    <div className="pt-2">
                      <a
                        href={`mailto:${job.application_email}?subject=${encodeURIComponent(title)}`}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#101F38] text-white hover:bg-[#172B49] transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{copy.careers.applyByEmail}</span>
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
