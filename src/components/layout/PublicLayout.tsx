import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { UI_COPY } from '../../i18n/translations';
import { getLocalizedPaths, getWhatsAppHref, switchPathLanguage } from '../../utils/routes';
import type { Language } from '../../types/cms';

export const PublicLayout: React.FC<{ routeLang: Language }> = ({ routeLang }) => {
  const { data, lang, setLang } = usePortal();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (lang !== routeLang) {
      setLang(routeLang);
    }
  }, [routeLang, lang, setLang]);

  useEffect(() => {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  const activeLang = routeLang;
  const copy = UI_COPY[activeLang];
  const paths = getLocalizedPaths(activeLang);
  const profile = data?.profile;

  const brandName = profile?.trade_name || 'KAYONGO GROUP';
  const mainLogo = profile?.logo_main_url || '/assets/aistudio/Log_tipo_KAYONGO_Sem_fundo._54118e3e.png';
  const altLogo = profile?.logo_alt_url || mainLogo;
  const slogan =
    profile?.slogan?.[activeLang] ||
    profile?.slogan?.pt ||
    'Criamos Valores. Construímos oportunidades';

  const handleLanguageSwitch = (target: Language) => {
    if (target === activeLang) return;
    setLang(target);
    const nextPath = switchPathLanguage(location.pathname, target);
    navigate(nextPath);
  };

  const navItems = [
    { label: copy.nav.home, to: paths.home },
    { label: copy.nav.about, to: paths.about },
    { label: copy.nav.companies, to: paths.companies },
    { label: copy.nav.services, to: paths.services },
    { label: copy.nav.news, to: paths.news },
    { label: copy.nav.events, to: paths.promotions },
    { label: copy.nav.apps, to: paths.apps },
    { label: copy.nav.careers, to: paths.careers },
  ];

  // Published custom pages (excluding standard legal pages already linked in footer)
  const customPages = (data?.pages || []).filter(
    (p) =>
      p.is_active &&
      p.status === 'published' &&
      !['privacy-policy', 'cookie-policy', 'terms-of-use', 'faq'].includes(p.slug)
  );

  // Schema.org structured data
  const orgJsonLd = profile
    ? {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: profile.trade_name || 'KAYONGO GROUP',
        ...(profile.legal_name ? { legalName: profile.legal_name } : {}),
        ...(profile.website ? { url: profile.website } : {}),
        ...(profile.logo_main_url ? { logo: profile.logo_main_url } : {}),
        ...(profile.country
          ? {
              address: {
                '@type': 'PostalAddress',
                ...(profile.full_address ? { streetAddress: profile.full_address } : {}),
                ...(profile.municipality ? { addressLocality: profile.municipality } : {}),
                ...(profile.province ? { addressRegion: profile.province } : {}),
                addressCountry: profile.country,
              },
            }
          : {}),
      }
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#182335]">
      {orgJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
      )}

      {/* Top Navigation Bar — strict 3-zone structure */}
      <header className="sticky top-0 z-40 bg-[#101F38] text-white border-b border-white/10">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand mark (single-line, no subtitle/pill clutter) */}
          <Link
            to={paths.home}
            className="flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-[#D7B56D]"
          >
            <img
              src={mainLogo}
              alt={brandName}
              referrerPolicy="no-referrer"
              className="h-9 w-auto object-contain rounded-xs"
            />
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white">
              {brandName}
            </span>
          </Link>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-white/80" aria-label="Main navigation">
            {navItems.map((item) => {
              const isActive =
                item.to === paths.home
                  ? location.pathname === paths.home || location.pathname === `/${activeLang}`
                  : location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 ${
                    isActive
                      ? 'text-[#D7B56D] border-[#D7B56D]'
                      : 'border-transparent hover:text-white hover:border-white/40'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Language toggle + Primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <div
              className="flex items-center border border-white/20 text-xs font-medium"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => handleLanguageSwitch('pt')}
                className={`px-2.5 py-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeLang === 'pt'
                    ? 'bg-[#D7B56D] text-[#101F38] font-semibold'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                PT
              </button>
              <button
                type="button"
                onClick={() => handleLanguageSwitch('en')}
                className={`px-2.5 py-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeLang === 'en'
                    ? 'bg-[#D7B56D] text-[#101F38] font-semibold'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                EN
              </button>
            </div>

            <Link
              to={paths.contact}
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold tracking-wide bg-[#D7B56D] text-[#101F38] hover:bg-[#be9b52] transition-colors whitespace-nowrap shrink-0"
            >
              {copy.nav.contact}
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 text-white hover:text-[#D7B56D] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#172B49] border-t border-white/10 px-4 py-4">
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {[...navItems, { label: copy.nav.contact, to: paths.contact }].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="px-3 py-3 text-sm font-medium text-white/90 hover:bg-white/5 hover:text-[#D7B56D] transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="bg-[#101F38] text-white border-t border-white/10">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
            <div className="md:col-span-5 space-y-4">
              <div className="flex items-center gap-3">
                <img
                  src={altLogo}
                  alt={brandName}
                  referrerPolicy="no-referrer"
                  className="h-12 w-auto object-contain rounded-xs"
                />
                <div>
                  <div className="font-display text-lg font-bold tracking-tight text-white">
                    {brandName}
                  </div>
                  <p className="text-xs tracking-wider text-[#D7B56D] mt-0.5">{slogan}</p>
                </div>
              </div>
              {profile?.group_presentation?.[activeLang] && (
                <p className="text-sm text-white/70 leading-relaxed max-w-md">
                  {profile.group_presentation[activeLang].split('\n\n')[0]}
                </p>
              )}
              {(profile?.province || profile?.country) && (
                <p className="text-xs text-white/55">
                  {[profile.municipality, profile.province, profile.country].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>

            <div className="md:col-span-3">
              <h4 className="font-display text-sm font-semibold text-[#D7B56D] mb-4">
                {copy.footer.navigation}
              </h4>
              <ul className="space-y-2.5 text-sm text-white/75">
                {navItems.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="hover:text-white transition-colors">
                      {item.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to={paths.contact} className="hover:text-white transition-colors">
                    {copy.nav.contact}
                  </Link>
                </li>
                {customPages.map((pg) => (
                  <li key={pg.id}>
                    <Link
                      to={`/${activeLang}/legal/${pg.slug}`}
                      className="hover:text-white transition-colors"
                    >
                      {pg.published.title[activeLang] || pg.published.title.pt}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-4">
              <h4 className="font-display text-sm font-semibold text-[#D7B56D] mb-4">
                {copy.footer.legal}
              </h4>
              <ul className="space-y-2.5 text-sm text-white/75">
                <li>
                  <Link to={paths.faq} className="hover:text-white transition-colors">
                    {copy.footer.faq}
                  </Link>
                </li>
                <li>
                  <Link to={paths.privacy} className="hover:text-white transition-colors">
                    {copy.footer.privacy}
                  </Link>
                </li>
                <li>
                  <Link to={paths.cookies} className="hover:text-white transition-colors">
                    {copy.footer.cookies}
                  </Link>
                </li>
                <li>
                  <Link to={paths.terms} className="hover:text-white transition-colors">
                    {copy.footer.terms}
                  </Link>
                </li>
                <li className="pt-2 border-t border-white/10">
                  <Link to="/admin" className="text-white/60 hover:text-[#D7B56D] transition-colors">
                    {copy.footer.adminAccess}
                  </Link>
                </li>
              </ul>

              {(profile?.email_institutional ||
                profile?.email_general ||
                profile?.phone_primary ||
                profile?.whatsapp) && (
                <div className="mt-6 pt-4 border-t border-white/10 space-y-2 text-xs text-white/75">
                  {profile.whatsapp && (
                    <div>
                      <a
                        href={getWhatsAppHref(profile.whatsapp)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-[#D7B56D] transition-colors"
                      >
                        {copy.contact.directWhatsApp}
                      </a>
                    </div>
                  )}
                  {(profile.email_institutional || profile.email_general) && (
                    <div>
                      <a
                        href={`mailto:${encodeURIComponent(profile.email_institutional || profile.email_general)}`}
                        className="hover:text-[#D7B56D] transition-colors"
                      >
                        {copy.contact.directEmail}
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-white/55">
            <p>
              © {new Date().getFullYear()} {profile?.legal_name || brandName}. {copy.footer.rights}
            </p>
            {profile?.nif && <p className="font-mono tabular-nums">NIF: {profile.nif}</p>}
          </div>
        </div>
      </footer>
    </div>
  );
};
