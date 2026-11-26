import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { Language, PublicPortalPayload } from '../types/cms';

interface PortalContextValue {
  data: PublicPortalPayload | null;
  loading: boolean;
  error: string | null;
  lang: Language;
  setLang: (lang: Language) => void;
  refreshPortal: () => Promise<void>;
}

const PortalContext = createContext<PortalContextValue | null>(null);

const LANG_STORAGE_KEY = 'kayongo_preferred_lang';

export const PortalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<PublicPortalPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'pt') return saved;
    } catch {
      // Ignore storage access restrictions
    }
    return 'pt';
  });

  const setLang = useCallback((nextLang: Language) => {
    setLangState(nextLang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const refreshPortal = useCallback(async () => {
    try {
      setError(null);
      const payload = await api.getPublicPortal();
      setData(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load portal');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshPortal();
  }, [refreshPortal]);

  // Synchronize document title, HTML lang, favicon, and SEO metadata with live profile
  useEffect(() => {
    document.documentElement.lang = lang;
    if (!data) return;

    const brand = data.profile.trade_name || 'KAYONGO GROUP';
    const slogan = data.profile.slogan[lang] || data.profile.slogan.pt;
    document.title = slogan ? `${brand} — ${slogan}` : brand;

    const desc =
      data.settings.seo_default_description[lang] ||
      data.profile.group_presentation[lang] ||
      '';
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && desc) metaDesc.setAttribute('content', desc);

    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', document.title);

    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc && desc) ogDesc.setAttribute('content', desc);

    const faviconUrl = data.profile.favicon_url || data.profile.logo_main_url;
    const faviconLink = document.getElementById('dynamic-favicon') as HTMLLinkElement | null;
    if (faviconLink && faviconUrl) {
      faviconLink.href = faviconUrl;
    }
  }, [data, lang]);

  return (
    <PortalContext.Provider value={{ data, loading, error, lang, setLang, refreshPortal }}>
      {children}
    </PortalContext.Provider>
  );
};

export function usePortal(): PortalContextValue {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortal must be used inside PortalProvider');
  return ctx;
}
