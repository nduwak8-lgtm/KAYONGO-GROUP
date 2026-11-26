import React from 'react';
import { usePortal } from '../../context/PortalContext';
import { UI_COPY } from '../../i18n/translations';
import { BrandImage } from '../../components/common/BrandImage';

export const AboutPage: React.FC = () => {
  const { data, loading, lang } = usePortal();
  const copy = UI_COPY[lang];

  if (loading || !data) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-16 animate-pulse space-y-6">
        <div className="h-10 w-64 bg-slate-100" />
        <div className="h-72 bg-slate-100" />
      </div>
    );
  }

  const { profile } = data;
  const brandName = profile.trade_name || 'KAYONGO GROUP';

  const visionText = profile.vision[lang] || profile.vision.pt;
  const missionText = profile.mission[lang] || profile.mission.pt;
  const valuesText = profile.values[lang] || profile.values.pt;
  const hasPillars = Boolean(visionText || missionText || valuesText);

  const strategyBlocks = [
    {
      title: copy.about.strategicObjectives,
      text: profile.strategic_objectives[lang] || profile.strategic_objectives.pt,
    },
    {
      title: copy.about.managementPhilosophy,
      text: profile.management_philosophy[lang] || profile.management_philosophy.pt,
    },
    {
      title: copy.about.corporateResponsibility,
      text: profile.corporate_responsibility[lang] || profile.corporate_responsibility.pt,
    },
    {
      title: copy.about.growthStrategy,
      text: profile.growth_strategy[lang] || profile.growth_strategy.pt,
    },
  ].filter((b) => b.text);

  // Only show factual registered fields that are non-empty
  const corporateRows = [
    { label: copy.about.legalName, value: profile.legal_name },
    { label: copy.about.nif, value: profile.nif },
    { label: copy.about.legalForm, value: profile.legal_form },
    { label: copy.about.country, value: profile.country_of_incorporation },
    {
      label: copy.about.mainActivity,
      value: profile.main_activity[lang] || profile.main_activity.pt,
    },
  ].filter((r) => Boolean(r.value));

  return (
    <div className="bg-white">
      {/* Header Band */}
      <section className="bg-[#101F38] text-white py-14 sm:py-18 border-b border-white/10">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#D7B56D]">
            {copy.about.eyebrow}
          </p>
          <h1 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight">
            {copy.about.title}
          </h1>
          {(profile.slogan[lang] || profile.slogan.pt) && (
            <p className="mt-3 text-sm text-white/75 tracking-wider">
              {profile.slogan[lang] || profile.slogan.pt}
            </p>
          )}
        </div>
      </section>

      {/* History & Institutional Photo */}
      <section className="py-16 border-b border-slate-200">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7 space-y-8">
            {(profile.group_presentation[lang] || profile.group_presentation.pt) && (
              <div>
                <h2 className="font-display text-2xl font-bold text-[#101F38]">
                  {copy.about.presentation}
                </h2>
                <p className="mt-3 text-[#182335]/85 leading-relaxed whitespace-pre-line">
                  {profile.group_presentation[lang] || profile.group_presentation.pt}
                </p>
              </div>
            )}

            {(profile.history[lang] || profile.history.pt) && (
              <div>
                <h2 className="font-display text-2xl font-bold text-[#101F38]">
                  {copy.about.history}
                </h2>
                {(() => {
                  const historyRaw = profile.history[lang] || profile.history.pt;
                  const lines = historyRaw
                    .split('\n')
                    .map((l) => l.trim())
                    .filter(Boolean);
                  const bullets = lines.filter((l) => l.startsWith('•'));
                  const paragraphs = lines.filter((l) => !l.startsWith('•'));

                  return (
                    <div className="mt-3 space-y-4 text-[#182335]/85 leading-relaxed">
                      <div className="space-y-3">
                        {paragraphs.map((p, idx) => (
                          <p key={idx}>{p}</p>
                        ))}
                      </div>
                      {bullets.length > 0 && (
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 pt-3 border-t border-slate-200 text-sm text-[#182335]/85">
                          {bullets.map((b, idx) => (
                            <li key={idx} className="flex items-start gap-2.5">
                              <span className="text-[#be9b52] font-bold mt-0.5" aria-hidden="true">
                                ·
                              </span>
                              <span>{b.replace(/^•\s*/, '')}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            {profile.institutional_photos?.[0] && (
              <div className="border border-slate-200 overflow-hidden aspect-16/10">
                <BrandImage
                  src={profile.institutional_photos[0]}
                  alt={brandName}
                  fallbackLabel={brandName}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {corporateRows.length > 0 && (
              <div className="bg-[#F5F6F8] border border-slate-200 p-6">
                <h3 className="font-display text-base font-bold text-[#101F38] mb-4">
                  {copy.about.institutionalData}
                </h3>
                <dl className="divide-y divide-slate-200 text-sm">
                  {corporateRows.map((row) => (
                    <div key={row.label} className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                      <dt className="text-slate-500">{row.label}</dt>
                      <dd className="font-medium text-[#101F38] sm:text-right">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Vision, Mission, Values */}
      {hasPillars && (
        <section className="py-16 bg-[#F5F6F8] border-b border-slate-200">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            {visionText && (
              <div className="bg-white border border-slate-200 p-7">
                <h2 className="font-display text-lg font-bold text-[#101F38]">{copy.about.vision}</h2>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {visionText}
                </p>
              </div>
            )}
            {missionText && (
              <div className="bg-white border border-slate-200 p-7">
                <h2 className="font-display text-lg font-bold text-[#101F38]">{copy.about.mission}</h2>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {missionText}
                </p>
              </div>
            )}
            {valuesText && (
              <div className="md:col-span-2 bg-white border border-slate-200 p-7">
                <h2 className="font-display text-lg font-bold text-[#101F38]">{copy.about.values}</h2>
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-3 text-sm text-slate-600 leading-relaxed">
                  {valuesText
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
            )}
          </div>
        </section>
      )}

      {/* Governance & Growth Strategy */}
      {strategyBlocks.length > 0 && (
        <section className="py-16 bg-white">
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-8">
            {strategyBlocks.map((block, index) => {
              const isObjectives = block.title === copy.about.strategicObjectives;
              const lines = block.text
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean);
              const bulletLines = lines.filter((l) => l.startsWith('•'));
              const headerLines = lines.filter((l) => !l.startsWith('•'));

              return (
                <div
                  key={block.title}
                  className={`border border-slate-200 p-7 ${isObjectives ? 'md:col-span-2 bg-[#F5F6F8]/50' : ''}`}
                >
                  <div className="text-xs font-mono tabular-nums font-semibold text-[#be9b52]">
                    {String(index + 1).padStart(2, '0')}
                  </div>
                  <h3 className="mt-2 font-display text-xl font-bold text-[#101F38]">{block.title}</h3>
                  {isObjectives && bulletLines.length > 0 ? (
                    <div className="mt-4 space-y-6">
                      <div className="space-y-1.5 text-sm text-slate-600 leading-relaxed max-w-4xl">
                        {headerLines.map((line, i) => {
                          const isSubheading =
                            line === 'Objectivo geral' ||
                            line === 'Objectivos específicos' ||
                            line === 'General Objective' ||
                            line === 'Specific Objectives';
                          return isSubheading ? (
                            <h4
                              key={i}
                              className="font-display text-sm font-bold text-[#101F38] pt-2 first:pt-0"
                            >
                              {line}
                            </h4>
                          ) : (
                            <p key={i}>{line}</p>
                          );
                        })}
                      </div>
                      <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2.5 text-sm text-slate-600 leading-relaxed border-t border-slate-200 pt-5">
                        {bulletLines.map((line, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span className="text-[#be9b52] font-bold mt-0.5" aria-hidden="true">
                              ·
                            </span>
                            <span>{line.replace(/^•\s*/, '')}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                      {block.text}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
