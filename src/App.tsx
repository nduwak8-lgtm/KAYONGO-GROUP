import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { PortalProvider, usePortal } from './context/PortalContext';
import { PublicLayout } from './components/layout/PublicLayout';
import { HomePage } from './pages/public/HomePage';
import { AboutPage } from './pages/public/AboutPage';
import { CompaniesPage } from './pages/public/CompaniesPage';
import { CompanyDetailPage } from './pages/public/CompanyDetailPage';
import { ServicesPage } from './pages/public/ServicesPage';
import { NewsPage } from './pages/public/NewsPage';
import { NewsDetailPage } from './pages/public/NewsDetailPage';
import { PromotionsFeedPage } from './pages/public/PromotionsFeedPage';
import { AppsPage } from './pages/public/AppsPage';
import { ContactPage } from './pages/public/ContactPage';
import { CareersPage } from './pages/public/CareersPage';
import { LegalPage } from './pages/public/LegalPage';
import { NotFoundPage } from './pages/public/NotFoundPage';
import { AdminPanel } from './pages/admin/AdminPanel';

const RootRedirect: React.FC = () => {
  const { lang } = usePortal();
  return <Navigate to={`/${lang}/`} replace />;
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PortalProvider>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/admin/*" element={<AdminPanel />} />

            {/* Portuguese Routes (/pt/) */}
            <Route path="/pt" element={<PublicLayout routeLang="pt" />}>
              <Route index element={<HomePage />} />
              <Route path="sobre" element={<AboutPage />} />
              <Route path="empresas" element={<CompaniesPage />} />
              <Route path="empresas/:slug" element={<CompanyDetailPage />} />
              <Route path="servicos" element={<ServicesPage />} />
              <Route path="noticias" element={<NewsPage />} />
              <Route path="noticias/:slug" element={<NewsDetailPage />} />
              <Route path="publicidades-eventos" element={<PromotionsFeedPage />} />
              <Route path="aplicacoes" element={<AppsPage />} />
              <Route path="carreiras" element={<CareersPage />} />
              <Route path="contactos" element={<ContactPage />} />
              <Route path="legal/:slug" element={<LegalPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            {/* English Routes (/en/) */}
            <Route path="/en" element={<PublicLayout routeLang="en" />}>
              <Route index element={<HomePage />} />
              <Route path="about" element={<AboutPage />} />
              <Route path="companies" element={<CompaniesPage />} />
              <Route path="companies/:slug" element={<CompanyDetailPage />} />
              <Route path="services" element={<ServicesPage />} />
              <Route path="news" element={<NewsPage />} />
              <Route path="news/:slug" element={<NewsDetailPage />} />
              <Route path="events-promotions" element={<PromotionsFeedPage />} />
              <Route path="apps" element={<AppsPage />} />
              <Route path="careers" element={<CareersPage />} />
              <Route path="contact" element={<ContactPage />} />
              <Route path="legal/:slug" element={<LegalPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            {/* Global 404 */}
            <Route element={<PublicLayout routeLang="pt" />}>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </PortalProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
