import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  ExternalLink,
  FileText,
  History,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  Newspaper,
  Settings,
  Shield,
  Smartphone,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePortal } from '../../context/PortalContext';
import { api } from '../../lib/api';
import type { AdminBootstrapPayload, MediaAsset } from '../../types/cms';
import { AdminAuthGate } from './AdminAuthGate';
import { DashboardView, type AdminTabKey } from './views/DashboardView';
import { ProfileView } from './views/ProfileView';
import { MediaLibraryView } from './views/MediaLibraryView';
import { UnitsView } from './views/UnitsView';
import { ServicesView } from './views/ServicesView';
import { NewsView } from './views/NewsView';
import { PromotionsView } from './views/PromotionsView';
import { AppsView } from './views/AppsView';
import { PagesView } from './views/PagesView';
import { CareersAdminView, MessagesInboxView } from './views/OperationsView';
import { AuditLogsView, SiteSettingsView, UsersManagementView } from './views/GovernanceView';

export const AdminPanel: React.FC = () => {
  const { token, user, logout } = useAuth();
  const { refreshPortal } = usePortal();

  const [activeTab, setActiveTab] = useState<AdminTabKey>('dashboard');
  const [adminData, setAdminData] = useState<AdminBootstrapPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const loadAdminData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const payload = await api.getAdminBootstrap(token);
      setAdminData(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar painel.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      void loadAdminData();
    }
  }, [token, loadAdminData]);

  const handleRefreshAll = useCallback(async () => {
    await Promise.all([loadAdminData(), refreshPortal()]);
  }, [loadAdminData, refreshPortal]);

  const handleMediaUploaded = useCallback((asset: MediaAsset) => {
    setAdminData((prev) =>
      prev ? { ...prev, media_library: [asset, ...prev.media_library] } : prev
    );
  }, []);

  if (!token || !user) {
    return <AdminAuthGate />;
  }

  const navGroups: Array<{
    title: string;
    items: Array<{ key: AdminTabKey; label: string; icon: React.ReactNode; hidden?: boolean }>;
  }> = [
    {
      title: 'Gestão Geral',
      items: [
        { key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
        { key: 'profile', label: 'Perfil Institucional', icon: <Building2 className="w-4 h-4" /> },
        { key: 'media', label: 'Biblioteca Multimédia', icon: <ImageIcon className="w-4 h-4" /> },
      ],
    },
    {
      title: 'Conteúdos & Operações',
      items: [
        { key: 'units', label: 'Unidades Empresariais', icon: <Layers className="w-4 h-4" /> },
        { key: 'services', label: 'Serviços', icon: <Shield className="w-4 h-4" /> },
        { key: 'promotions', label: 'Publicidades & Eventos', icon: <Megaphone className="w-4 h-4" /> },
        { key: 'news', label: 'Notícias', icon: <Newspaper className="w-4 h-4" /> },
        { key: 'apps', label: 'Aplicações Android', icon: <Smartphone className="w-4 h-4" /> },
        { key: 'pages', label: 'Páginas & Legal', icon: <FileText className="w-4 h-4" /> },
        { key: 'careers', label: 'Carreiras', icon: <Briefcase className="w-4 h-4" /> },
        { key: 'messages', label: 'Mensagens', icon: <Mail className="w-4 h-4" /> },
      ],
    },
    {
      title: 'Administração & Segurança',
      items: [
        {
          key: 'users',
          label: 'Utilizadores & RBAC',
          icon: <Users className="w-4 h-4" />,
          hidden: user.role === 'editor',
        },
        { key: 'audit', label: 'Histórico de Alterações', icon: <History className="w-4 h-4" /> },
        {
          key: 'settings',
          label: 'SEO & Backups',
          icon: <Settings className="w-4 h-4" />,
          hidden: user.role === 'editor',
        },
      ],
    },
  ];

  const unreadCount = adminData?.contact_messages.filter((m) => m.status === 'new').length || 0;

  return (
    <div className="min-h-screen bg-[#F5F6F8] flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#101F38] text-white flex flex-col justify-between transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between">
            <span className="font-display text-sm font-bold tracking-wide text-[#D7B56D]">
              KAYONGO ADMIN
            </span>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 text-white/70 hover:text-white cursor-pointer"
              aria-label="Fechar menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-4 space-y-6" aria-label="Admin navigation">
            {navGroups.map((group) => (
              <div key={group.title}>
                <div className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-white/45">
                  {group.title}
                </div>
                <div className="space-y-1">
                  {group.items
                    .filter((i) => !i.hidden)
                    .map((item) => {
                      const active = activeTab === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => {
                            setActiveTab(item.key);
                            setSidebarOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#172B49] text-[#D7B56D]'
                              : 'text-white/75 hover:bg-white/5 hover:text-white'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 truncate">
                            {item.icon}
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.key === 'messages' && unreadCount > 0 && (
                            <span className="font-mono tabular-nums text-[11px] text-[#D7B56D]">
                              {unreadCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 text-xs space-y-3">
          <div>
            <div className="font-semibold text-white truncate">{user.full_name}</div>
            <div className="text-white/60 truncate">{user.email}</div>
            <div className="text-[#D7B56D] mt-0.5 capitalize">{user.role.replace('_', ' ')}</div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium border border-white/20 text-white/85 hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Terminar Sessão</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-[#101F38] cursor-pointer"
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs text-slate-500 truncate">
              <span>KAYONGO GROUP</span>
              <span aria-hidden="true"> / </span>
              <span className="font-semibold text-[#101F38] capitalize">{activeTab}</span>
            </div>
          </div>

          <Link
            to="/pt/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 text-[#101F38] hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <span>Ver Portal Público</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1240px] w-full mx-auto">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-sm text-red-900">
              {error}
            </div>
          )}

          {loading && !adminData ? (
            <div className="py-20 text-center text-sm text-slate-500">
              A carregar dados administrativos...
            </div>
          ) : adminData ? (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView data={adminData} onNavigateTab={setActiveTab} />
              )}
              {activeTab === 'profile' && (
                <ProfileView
                  token={token}
                  profileRecord={adminData.profile}
                  mediaAssets={adminData.media_library}
                  onMediaUploaded={handleMediaUploaded}
                  onSaved={handleRefreshAll}
                />
              )}
              {activeTab === 'media' && (
                <MediaLibraryView
                  token={token}
                  assets={adminData.media_library}
                  onRefresh={handleRefreshAll}
                />
              )}
              {activeTab === 'units' && (
                <UnitsView
                  token={token}
                  userRole={user.role}
                  units={adminData.business_units}
                  mediaAssets={adminData.media_library}
                  onMediaUploaded={handleMediaUploaded}
                  onRefresh={handleRefreshAll}
                />
              )}
              {activeTab === 'services' && (
                <ServicesView
                  token={token}
                  services={adminData.services}
                  units={adminData.business_units}
                  mediaAssets={adminData.media_library}
                  onMediaUploaded={handleMediaUploaded}
                  onRefresh={handleRefreshAll}
                />
              )}
              {activeTab === 'news' && (
                <NewsView
                  token={token}
                  articles={adminData.news}
                  mediaAssets={adminData.media_library}
                  onMediaUploaded={handleMediaUploaded}
                  onRefresh={handleRefreshAll}
                />
              )}
              {activeTab === 'promotions' && (
                <PromotionsView
                  token={token}
                  promotions={adminData.promotions || []}
                  newsArticles={adminData.news}
                  units={adminData.business_units}
                  mediaAssets={adminData.media_library}
                  onMediaUploaded={handleMediaUploaded}
                  onRefresh={handleRefreshAll}
                />
              )}
              {activeTab === 'apps' && (
                <AppsView
                  token={token}
                  apps={adminData.applications}
                  mediaAssets={adminData.media_library}
                  onMediaUploaded={handleMediaUploaded}
                  onRefresh={handleRefreshAll}
                />
              )}
              {activeTab === 'pages' && (
                <PagesView
                  token={token}
                  userRole={user.role}
                  pages={adminData.pages}
                  mediaAssets={adminData.media_library}
                  onMediaUploaded={handleMediaUploaded}
                  onRefresh={handleRefreshAll}
                />
              )}
              {activeTab === 'careers' && (
                <CareersAdminView
                  token={token}
                  jobs={adminData.job_opportunities}
                  units={adminData.business_units}
                  onRefresh={handleRefreshAll}
                />
              )}
              {activeTab === 'messages' && (
                <MessagesInboxView
                  token={token}
                  userRole={user.role}
                  messages={adminData.contact_messages}
                  units={adminData.business_units}
                  onRefresh={handleRefreshAll}
                />
              )}
              {activeTab === 'users' && (
                <UsersManagementView
                  token={token}
                  currentUserId={user.id}
                  currentUserRole={user.role}
                  users={adminData.admin_users}
                  onRefresh={handleRefreshAll}
                />
              )}
              {activeTab === 'audit' && (
                <AuditLogsView
                  token={token}
                  currentUserRole={user.role}
                  logs={adminData.audit_logs}
                  onRefresh={handleRefreshAll}
                />
              )}
              {activeTab === 'settings' && (
                <SiteSettingsView
                  token={token}
                  currentUserRole={user.role}
                  settings={adminData.site_settings}
                  onRefresh={handleRefreshAll}
                />
              )}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
};
