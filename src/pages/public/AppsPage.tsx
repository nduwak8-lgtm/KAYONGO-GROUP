import React from 'react';
import { Cloud, Download, ExternalLink, Flame, Github, Globe, Play, Smartphone } from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { UI_COPY } from '../../i18n/translations';
import { formatDisplayDate } from '../../utils/routes';
import { BrandImage } from '../../components/common/BrandImage';

export const AppsPage: React.FC = () => {
  const { data, loading, lang } = usePortal();
  const copy = UI_COPY[lang];

  if (loading || !data) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-16 animate-pulse space-y-6">
        <div className="h-10 w-64 bg-slate-100" />
        <div className="h-64 bg-slate-100" />
      </div>
    );
  }

  const apps = data.applications;

  return (
    <div className="bg-[#F5F6F8] min-h-[70vh]">
      <section className="bg-[#101F38] text-white py-14 sm:py-16">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            {copy.apps.title}
          </h1>
          <p className="mt-3 text-white/75 max-w-2xl leading-relaxed">{copy.apps.subtitle}</p>
        </div>
      </section>

      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {apps.length === 0 ? (
          <div className="bg-white border border-slate-200 p-10 text-center space-y-3">
            <Smartphone className="w-8 h-8 text-[#101F38]/50 mx-auto" aria-hidden="true" />
            <p className="text-sm text-slate-600 max-w-md mx-auto">{copy.apps.empty}</p>
          </div>
        ) : (
          <div className="space-y-8">
            {apps.map((app) => {
              const latestVersion =
                app.version_history.find((v) => v.is_latest) || app.version_history[0];
              const effectiveVersion = latestVersion?.version || app.current_version;
              const effectiveUrl = latestVersion?.download_url || app.download_url;
              const effectiveSize = latestVersion?.apk_size || app.apk_size;
              const effectiveDate = latestVersion?.release_date || app.last_updated;

              const platformButtons = [
                {
                  key: 'github',
                  url: app.hosting_links?.github_url || '',
                  label: copy.apps.openOnGithub,
                  icon: Github,
                },
                {
                  key: 'cloudflare',
                  url: app.hosting_links?.cloudflare_pages_url || '',
                  label: copy.apps.openOnCloudflare,
                  icon: Cloud,
                },
                {
                  key: 'firebase',
                  url: app.hosting_links?.firebase_url || '',
                  label: copy.apps.openOnFirebase,
                  icon: Flame,
                },
                {
                  key: 'netlify',
                  url: app.hosting_links?.netlify_url || '',
                  label: copy.apps.openOnNetlify,
                  icon: Globe,
                },
                {
                  key: 'google_play',
                  url: app.hosting_links?.google_play_url || '',
                  label: copy.apps.openOnGooglePlay,
                  icon: Play,
                },
              ].filter((item) => Boolean(item.url));

              return (
                <article
                  key={app.id}
                  className="bg-white border border-slate-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12"
                >
                  <div className="lg:col-span-4 bg-[#101F38] text-white p-8 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-4">
                        {app.logo_url ? (
                          <img
                            src={app.logo_url}
                            alt={app.name}
                            referrerPolicy="no-referrer"
                            className="w-14 h-14 object-contain bg-white/10 p-1.5"
                          />
                        ) : (
                          <div className="w-14 h-14 bg-[#172B49] flex items-center justify-center text-[#D7B56D]">
                            <Smartphone className="w-7 h-7" aria-hidden="true" />
                          </div>
                        )}
                        <div>
                          <h2 className="font-display text-xl font-bold">{app.name}</h2>
                          {effectiveVersion && (
                            <div className="text-xs font-mono tabular-nums text-[#D7B56D] mt-0.5">
                              {copy.apps.latestVersion}: v{effectiveVersion}
                            </div>
                          )}
                        </div>
                      </div>

                      <dl className="mt-6 pt-6 border-t border-white/15 space-y-2.5 text-xs">
                        {effectiveDate && (
                          <div className="flex justify-between gap-4">
                            <dt className="text-white/65">{copy.apps.updatedOn}</dt>
                            <dd className="font-mono tabular-nums">{formatDisplayDate(effectiveDate, lang)}</dd>
                          </div>
                        )}
                        {effectiveSize && (
                          <div className="flex justify-between gap-4">
                            <dt className="text-white/65">{copy.apps.apkSize}</dt>
                            <dd className="font-mono tabular-nums">{effectiveSize}</dd>
                          </div>
                        )}
                        {app.min_android_version && (
                          <div className="flex justify-between gap-4">
                            <dt className="text-white/65">{copy.apps.minAndroid}</dt>
                            <dd className="font-mono tabular-nums">{app.min_android_version}</dd>
                          </div>
                        )}
                      </dl>
                    </div>

                    <div className="mt-8 space-y-2.5">
                      {effectiveUrl && (
                        <a
                          href={effectiveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-[#D7B56D] text-[#101F38] hover:bg-[#be9b52] transition-colors"
                        >
                          <Download className="w-4 h-4" aria-hidden="true" />
                          <span>{copy.apps.downloadApk}</span>
                        </a>
                      )}

                      {platformButtons.map((platform) => {
                        const Icon = platform.icon;
                        return (
                          <a
                            key={platform.key}
                            href={platform.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full inline-flex items-center justify-between gap-2 px-4 py-2.5 text-xs font-semibold border border-white/20 bg-[#172B49] text-white hover:border-[#D7B56D] hover:text-[#D7B56D] transition-colors"
                          >
                            <span className="inline-flex items-center gap-2">
                              <Icon className="w-4 h-4 text-[#D7B56D]" aria-hidden="true" />
                              <span>{platform.label}</span>
                            </span>
                            <ExternalLink className="w-3.5 h-3.5 opacity-75" aria-hidden="true" />
                          </a>
                        );
                      })}
                    </div>
                  </div>

                  <div className="lg:col-span-8 p-8 space-y-6">
                    {app.cover_image_url && (
                      <div className="aspect-16/7 border border-slate-200 overflow-hidden">
                        <BrandImage
                          src={app.cover_image_url}
                          alt={app.name}
                          fallbackLabel={app.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    <p className="text-sm sm:text-base text-[#182335] leading-relaxed whitespace-pre-line">
                      {app.description[lang] || app.description.pt}
                    </p>

                    {(app.install_instructions[lang] || app.install_instructions.pt) && (
                      <div className="bg-[#F5F6F8] border border-slate-200 p-5">
                        <h3 className="font-display text-sm font-bold text-[#101F38]">
                          {copy.apps.installGuide}
                        </h3>
                        <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                          {app.install_instructions[lang] || app.install_instructions.pt}
                        </p>
                      </div>
                    )}

                    {app.version_history.length > 0 && (
                      <div>
                        <h3 className="font-display text-sm font-bold text-[#101F38] mb-3">
                          {copy.apps.versionHistory}
                        </h3>
                        <div className="border border-slate-200 divide-y divide-slate-200 text-xs">
                          {app.version_history.map((ver) => (
                            <div
                              key={ver.id}
                              className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div>
                                <span className="font-mono tabular-nums font-semibold text-[#101F38]">
                                  v{ver.version}
                                </span>
                                <span className="text-slate-400"> · </span>
                                <span className="text-slate-500 tabular-nums">
                                  {formatDisplayDate(ver.release_date, lang)}
                                </span>
                                {ver.is_latest && (
                                  <span className="text-[#be9b52] font-semibold">
                                    {' · '}
                                    {copy.apps.latestVersion}
                                  </span>
                                )}
                                {(ver.changelog[lang] || ver.changelog.pt) && (
                                  <p className="mt-1 text-slate-600">
                                    {ver.changelog[lang] || ver.changelog.pt}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums text-slate-500">
                                <span>{ver.apk_size}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
