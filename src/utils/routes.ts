import type { Language } from '../types/cms';

export function getLocalizedPaths(lang: Language) {
  if (lang === 'en') {
    return {
      home: '/en/',
      about: '/en/about',
      companies: '/en/companies',
      services: '/en/services',
      news: '/en/news',
      promotions: '/en/events-promotions',
      apps: '/en/apps',
      careers: '/en/careers',
      contact: '/en/contact',
      privacy: '/en/legal/privacy-policy',
      cookies: '/en/legal/cookie-policy',
      terms: '/en/legal/terms-of-use',
      faq: '/en/legal/faq',
    };
  }
  return {
    home: '/pt/',
    about: '/pt/sobre',
    companies: '/pt/empresas',
    services: '/pt/servicos',
    news: '/pt/noticias',
    promotions: '/pt/publicidades-eventos',
    apps: '/pt/aplicacoes',
    careers: '/pt/carreiras',
    contact: '/pt/contactos',
    privacy: '/pt/legal/privacy-policy',
    cookies: '/pt/legal/cookie-policy',
    terms: '/pt/legal/terms-of-use',
    faq: '/pt/legal/faq',
  };
}

export function switchPathLanguage(currentPath: string, targetLang: Language): string {
  const clean = currentPath.replace(/^\/(pt|en)/, '') || '/';
  const mapToEn: Record<string, string> = {
    '/': '/',
    '/sobre': '/about',
    '/empresas': '/companies',
    '/servicos': '/services',
    '/noticias': '/news',
    '/publicidades-eventos': '/events-promotions',
    '/aplicacoes': '/apps',
    '/carreiras': '/careers',
    '/contactos': '/contact',
  };
  const mapToPt: Record<string, string> = {
    '/': '/',
    '/about': '/sobre',
    '/companies': '/empresas',
    '/services': '/servicos',
    '/news': '/noticias',
    '/events-promotions': '/publicidades-eventos',
    '/apps': '/aplicacoes',
    '/careers': '/carreiras',
    '/contact': '/contactos',
  };

  if (targetLang === 'en') {
    if (clean.startsWith('/empresas/')) return `/en/companies/${clean.slice('/empresas/'.length)}`;
    if (clean.startsWith('/noticias/')) return `/en/news/${clean.slice('/noticias/'.length)}`;
    return `/en${mapToEn[clean] || clean}`;
  }

  if (clean.startsWith('/companies/')) return `/pt/empresas/${clean.slice('/companies/'.length)}`;
  if (clean.startsWith('/news/')) return `/pt/noticias/${clean.slice('/news/'.length)}`;
  return `/pt${mapToPt[clean] || clean}`;
}

export function formatDisplayDate(iso: string, lang: Language): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'pt-PT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function getWhatsAppHref(raw: string): string {
  const digits = (raw || '').replace(/\D+/g, '');
  if (!digits) return '';
  const normalized = digits.length === 9 && digits.startsWith('9') ? `244${digits}` : digits;
  return `https://wa.me/${normalized}`;
}
