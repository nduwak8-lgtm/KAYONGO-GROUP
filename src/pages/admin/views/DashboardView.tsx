import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { AdminBootstrapPayload } from '../../../types/cms';
import { formatDisplayDate } from '../../../utils/routes';

export type AdminTabKey =
  | 'dashboard'
  | 'profile'
  | 'media'
  | 'units'
  | 'services'
  | 'news'
  | 'promotions'
  | 'apps'
  | 'pages'
  | 'careers'
  | 'messages'
  | 'users'
  | 'audit'
  | 'settings';

interface DashboardViewProps {
  data: AdminBootstrapPayload;
  onNavigateTab: (tab: AdminTabKey) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ data, onNavigateTab }) => {
  const unreadMessages = data.contact_messages.filter((m) => m.status === 'new').length;
  const publishedNewsCount = data.news.filter((n) => n.status === 'published').length;
  const operationalUnits = data.business_units.filter((u) => u.operational_status === 'operational').length;

  const stats: Array<{ label: string; value: number; note: string; tab: AdminTabKey }> = [
    { label: 'Páginas', value: data.pages.length, note: `${data.pages.filter((p) => p.status === 'published').length} publicadas`, tab: 'pages' },
    { label: 'Unidades de Negócio', value: data.business_units.length, note: `${operationalUnits} em funcionamento`, tab: 'units' },
    { label: 'Serviços', value: data.services.length, note: `${data.services.filter((s) => s.is_visible).length} visíveis`, tab: 'services' },
    { label: 'Notícias', value: data.news.length, note: `${publishedNewsCount} publicadas`, tab: 'news' },
    {
      label: 'Publicidades & Eventos',
      value: (data.promotions || []).length,
      note: `${(data.promotions || []).filter((p) => p.is_active).length} activos`,
      tab: 'promotions',
    },
    { label: 'Aplicações Android', value: data.applications.length, note: 'Centro de APK', tab: 'apps' },
    { label: 'Mensagens Recebidas', value: data.contact_messages.length, note: `${unreadMessages} por ler`, tab: 'messages' },
  ];

  const profileData = data.profile.published;
  const pendingFields = [
    !profileData.legal_name && 'Denominação Social',
    !profileData.nif && 'NIF',
    !profileData.full_address && 'Endereço da Sede',
    !profileData.phone_primary && 'Telefone Principal',
    !profileData.email_institutional && 'E-mail Institucional',
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#101F38]">Painel Geral</h2>
        <p className="text-sm text-slate-600 mt-1">
          Visão consolidada do portal institucional e estado de publicação da KAYONGO GROUP.
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {stats.map((st) => (
          <button
            key={st.label}
            type="button"
            onClick={() => onNavigateTab(st.tab)}
            className="text-left bg-white border border-slate-200 hover:border-[#101F38] p-5 transition-colors cursor-pointer"
          >
            <div className="text-xs font-medium text-slate-500">{st.label}</div>
            <div className="mt-2 font-mono text-3xl font-bold text-[#101F38] tabular-nums">
              {st.value}
            </div>
            <div className="mt-2 text-xs text-slate-500 flex items-center justify-between">
              <span>{st.note}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#be9b52]" aria-hidden="true" />
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Publication & Pending Institutional Data */}
        <div className="lg:col-span-5 bg-white border border-slate-200 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#101F38]">
              Estado do Perfil Institucional
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('profile')}
              className="text-xs font-semibold text-[#101F38] hover:text-[#be9b52] cursor-pointer"
            >
              Editar Perfil
            </button>
          </div>

          <div className="text-xs space-y-2 text-slate-600">
            <div>
              Estado de rascunho:{' '}
              <strong className="text-[#101F38]">
                {data.profile.has_unpublished_draft
                  ? 'Existem alterações guardadas em rascunho por publicar'
                  : 'Publicado e sincronizado'}
              </strong>
            </div>
            <div className="tabular-nums">
              Última actualização: {formatDisplayDate(data.profile.updated_at, 'pt')}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <div className="text-xs font-semibold text-[#101F38] mb-2">
              Campos institucionais pendentes de preenchimento ({pendingFields.length})
            </div>
            {pendingFields.length === 0 ? (
              <p className="text-xs text-emerald-700">
                Todos os dados principais de identificação e contacto estão preenchidos.
              </p>
            ) : (
              <ul className="text-xs text-slate-600 space-y-1">
                {pendingFields.map((field) => (
                  <li key={field}>• {field} (Pendente de preenchimento)</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Recent Updates */}
        <div className="lg:col-span-7 bg-white border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-bold text-[#101F38]">
              Últimas Actualizações
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('audit')}
              className="text-xs font-semibold text-[#101F38] hover:text-[#be9b52] cursor-pointer"
            >
              Ver histórico completo
            </button>
          </div>

          {data.audit_logs.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">Ainda sem registos de alterações.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {data.audit_logs.slice(0, 7).map((log) => (
                <div key={log.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div className="text-[#182335]">
                    <span className="font-semibold text-[#101F38]">{log.summary}</span>
                    <span className="text-slate-400"> · </span>
                    <span className="text-slate-500">{log.user_email}</span>
                  </div>
                  <div className="font-mono tabular-nums text-slate-400 shrink-0">
                    {new Date(log.created_at).toLocaleString('pt-PT')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Shortcuts */}
      <div className="bg-white border border-slate-200 p-6">
        <h3 className="font-display text-sm font-bold text-[#101F38] mb-4">Atalhos Rápidos</h3>
        <div className="flex flex-wrap gap-3">
          {(
            [
              ['profile', 'Actualizar Perfil e NIF'],
              ['media', 'Carregar Logótipo / Fotos'],
              ['units', 'Gerir Unidades Empresariais'],
              ['services', 'Gerir Serviços'],
              ['promotions', 'Publicar Publicidade / Evento'],
              ['news', 'Publicar Notícia'],
              ['apps', 'Publicar APK Android'],
            ] as Array<[AdminTabKey, string]>
          ).map(([tab, label]) => (
            <button
              key={tab}
              type="button"
              onClick={() => onNavigateTab(tab)}
              className="px-4 py-2 text-xs font-semibold bg-[#F5F6F8] border border-slate-200 text-[#101F38] hover:bg-[#101F38] hover:text-white transition-colors cursor-pointer"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
