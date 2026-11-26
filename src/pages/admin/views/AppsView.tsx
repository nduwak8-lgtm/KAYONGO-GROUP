import React, { useState } from 'react';
import { Edit3, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import { api } from '../../../lib/api';
import { MediaPickerModal } from '../../../components/admin/MediaPickerModal';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import type { AndroidApplication, AppVersionEntry, MediaAsset } from '../../../types/cms';

interface AppsViewProps {
  token: string;
  apps: AndroidApplication[];
  mediaAssets: MediaAsset[];
  onMediaUploaded: (asset: MediaAsset) => void;
  onRefresh: () => Promise<void>;
}

const EMPTY_HOSTING_LINKS = {
  github_url: '',
  cloudflare_pages_url: '',
  firebase_url: '',
  netlify_url: '',
  google_play_url: '',
};

const EMPTY_APP: Partial<AndroidApplication> = {
  name: '',
  slug: '',
  logo_url: '',
  cover_image_url: '',
  description: { pt: '', en: '' },
  current_version: '1.0.0',
  last_updated: new Date().toISOString().slice(0, 10),
  apk_size: '',
  min_android_version: '',
  download_url: '',
  hosting_links: { ...EMPTY_HOSTING_LINKS },
  install_instructions: {
    pt: 'Aceda directamente através das plataformas oficiais disponibilizadas (GitHub, Cloudflare Pages, Firebase, Netlify ou Google Play). Caso utilize o ficheiro APK oficial, permita a instalação nas definições do dispositivo Android.',
    en: 'Access directly via the official platforms provided (GitHub, Cloudflare Pages, Firebase, Netlify, or Google Play). If using the official APK package, allow installation in your Android device settings.',
  },
  version_history: [],
  is_published: true,
};

export const AppsView: React.FC<AppsViewProps> = ({
  token,
  apps,
  mediaAssets,
  onMediaUploaded,
  onRefresh,
}) => {
  const [editing, setEditing] = useState<Partial<AndroidApplication> | null>(null);
  const [newVer, setNewVer] = useState({
    version: '',
    release_date: new Date().toISOString().slice(0, 10),
    apk_size: '',
    download_url: '',
    changelog_pt: '',
    changelog_en: '',
  });
  const [saving, setSaving] = useState(false);
  const [pickerField, setPickerField] = useState<'logo_url' | 'cover_image_url' | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AndroidApplication | null>(null);

  const addVersionToEditing = () => {
    if (!editing || !newVer.version || !newVer.download_url) return;
    const entry: AppVersionEntry = {
      id: crypto.randomUUID(),
      version: newVer.version,
      release_date: newVer.release_date,
      apk_size: newVer.apk_size,
      download_url: newVer.download_url,
      changelog: { pt: newVer.changelog_pt, en: newVer.changelog_en },
      is_latest: true,
    };
    const nextHistory = [entry, ...(editing.version_history || [])];
    setEditing({
      ...editing,
      current_version: entry.version,
      last_updated: entry.release_date,
      apk_size: entry.apk_size,
      download_url: entry.download_url,
      version_history: nextHistory,
    });
    setNewVer({
      version: '',
      release_date: new Date().toISOString().slice(0, 10),
      apk_size: '',
      download_url: '',
      changelog_pt: '',
      changelog_en: '',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) {
        await api.updateApp(token, editing.id, editing);
      } else {
        await api.createApp(token, editing);
      }
      setEditing(null);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await api.deleteApp(token, deleteTarget.id);
    setDeleteTarget(null);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#101F38]">
            Centro de Aplicações Digitais
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Cole os links de cada aplicação hospedada no GitHub, Cloudflare Pages, Firebase, Netlify, Google Play ou disponibilize o APK oficial.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              ...EMPTY_APP,
              hosting_links: { ...EMPTY_HOSTING_LINKS },
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#101F38] text-white hover:bg-[#172B49] cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-[#D7B56D]" aria-hidden="true" />
          <span>Nova Aplicação</span>
        </button>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="bg-white border border-slate-200 p-6 space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <h3 className="font-display text-lg font-bold text-[#101F38]">
              {editing.id ? `Editar ${editing.name}` : 'Adicionar Aplicação'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs text-slate-500 hover:text-[#101F38] cursor-pointer"
            >
              Cancelar
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Nome da App *</label>
              <input
                type="text"
                required
                value={editing.name || ''}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Android Mínimo</label>
              <input
                type="text"
                value={editing.min_android_version || ''}
                onChange={(e) => setEditing({ ...editing, min_android_version: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#101F38] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editing.is_published)}
                  onChange={(e) => setEditing({ ...editing, is_published: e.target.checked })}
                />
                <span>Publicada no Portal</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Versão Actual</label>
              <input
                type="text"
                required
                value={editing.current_version || ''}
                onChange={(e) => setEditing({ ...editing, current_version: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Data Actualização</label>
              <input
                type="date"
                value={editing.last_updated || ''}
                onChange={(e) => setEditing({ ...editing, last_updated: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Tamanho APK</label>
              <input
                type="text"
                value={editing.apk_size || ''}
                onChange={(e) => setEditing({ ...editing, apk_size: e.target.value })}
                placeholder="Ex: 24.5 MB"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Link Download APK (Opcional)
              </label>
              <input
                type="url"
                value={editing.download_url || ''}
                onChange={(e) => setEditing({ ...editing, download_url: e.target.value })}
                placeholder="https://github.com/.../releases/download/.../app.apk"
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
          </div>

          {/* Hosting & Distribution Platform Links */}
          <div className="bg-[#F5F6F8] border border-slate-200 p-5 space-y-4">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#101F38]">
                Links das Plataformas de Hospedagem e Distribuição
              </h4>
              <p className="text-xs text-slate-600 mt-0.5">
                Cole os endereços completos onde esta aplicação está publicada. Apenas os links preenchidos serão apresentados no portal público.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#101F38] mb-1">
                  GitHub (Repositório / Release / Pages)
                </label>
                <input
                  type="url"
                  value={editing.hosting_links?.github_url || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      hosting_links: {
                        ...(editing.hosting_links || EMPTY_HOSTING_LINKS),
                        github_url: e.target.value,
                      },
                    })
                  }
                  placeholder="https://github.com/..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#101F38] mb-1">
                  Cloudflare Pages
                </label>
                <input
                  type="url"
                  value={editing.hosting_links?.cloudflare_pages_url || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      hosting_links: {
                        ...(editing.hosting_links || EMPTY_HOSTING_LINKS),
                        cloudflare_pages_url: e.target.value,
                      },
                    })
                  }
                  placeholder="https://projeto.pages.dev"
                  className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#101F38] mb-1">
                  Firebase (Hosting)
                </label>
                <input
                  type="url"
                  value={editing.hosting_links?.firebase_url || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      hosting_links: {
                        ...(editing.hosting_links || EMPTY_HOSTING_LINKS),
                        firebase_url: e.target.value,
                      },
                    })
                  }
                  placeholder="https://projeto.web.app"
                  className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#101F38] mb-1">
                  Netlify
                </label>
                <input
                  type="url"
                  value={editing.hosting_links?.netlify_url || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      hosting_links: {
                        ...(editing.hosting_links || EMPTY_HOSTING_LINKS),
                        netlify_url: e.target.value,
                      },
                    })
                  }
                  placeholder="https://projeto.netlify.app"
                  className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
                />
              </div>
              <div className="md:col-span-2 lg:col-span-2">
                <label className="block text-xs font-semibold text-[#101F38] mb-1">
                  Google Play Store
                </label>
                <input
                  type="url"
                  value={editing.hosting_links?.google_play_url || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      hosting_links: {
                        ...(editing.hosting_links || EMPTY_HOSTING_LINKS),
                        google_play_url: e.target.value,
                      },
                    })
                  }
                  placeholder="https://play.google.com/store/apps/details?id=..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Descrição (PT)</label>
              <textarea
                rows={3}
                value={editing.description?.pt || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    description: { ...(editing.description || { pt: '', en: '' }), pt: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Description (EN)</label>
              <textarea
                rows={3}
                value={editing.description?.en || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    description: { ...(editing.description || { pt: '', en: '' }), en: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Instruções de Instalação (PT)
              </label>
              <textarea
                rows={3}
                value={editing.install_instructions?.pt || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    install_instructions: {
                      ...(editing.install_instructions || { pt: '', en: '' }),
                      pt: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Install Instructions (EN)
              </label>
              <textarea
                rows={3}
                value={editing.install_instructions?.en || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    install_instructions: {
                      ...(editing.install_instructions || { pt: '', en: '' }),
                      en: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setPickerField('logo_url')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 bg-[#F5F6F8] cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{editing.logo_url ? 'Substituir Logótipo' : 'Logótipo da App'}</span>
            </button>
            <button
              type="button"
              onClick={() => setPickerField('cover_image_url')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 bg-[#F5F6F8] cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{editing.cover_image_url ? 'Substituir Capa' : 'Imagem de Apresentação'}</span>
            </button>
          </div>

          {/* Add Version Entry */}
          <div className="bg-[#F5F6F8] border border-slate-200 p-4 space-y-3">
            <div className="text-xs font-bold text-[#101F38]">Registar Nova Versão no Histórico</div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                placeholder="Versão (ex: 1.1.0)"
                value={newVer.version}
                onChange={(e) => setNewVer({ ...newVer, version: e.target.value })}
                className="px-3 py-1.5 text-xs font-mono border border-slate-300 bg-white"
              />
              <input
                type="date"
                value={newVer.release_date}
                onChange={(e) => setNewVer({ ...newVer, release_date: e.target.value })}
                className="px-3 py-1.5 text-xs font-mono border border-slate-300 bg-white"
              />
              <input
                type="text"
                placeholder="Tamanho (ex: 25 MB)"
                value={newVer.apk_size}
                onChange={(e) => setNewVer({ ...newVer, apk_size: e.target.value })}
                className="px-3 py-1.5 text-xs font-mono border border-slate-300 bg-white"
              />
              <input
                type="url"
                placeholder="URL APK"
                value={newVer.download_url}
                onChange={(e) => setNewVer({ ...newVer, download_url: e.target.value })}
                className="px-3 py-1.5 text-xs border border-slate-300 bg-white"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Notas da versão (PT)"
                value={newVer.changelog_pt}
                onChange={(e) => setNewVer({ ...newVer, changelog_pt: e.target.value })}
                className="px-3 py-1.5 text-xs border border-slate-300 bg-white"
              />
              <input
                type="text"
                placeholder="Release notes (EN)"
                value={newVer.changelog_en}
                onChange={(e) => setNewVer({ ...newVer, changelog_en: e.target.value })}
                className="px-3 py-1.5 text-xs border border-slate-300 bg-white"
              />
            </div>
            <button
              type="button"
              onClick={addVersionToEditing}
              className="px-3 py-1.5 text-xs font-semibold bg-[#101F38] text-white cursor-pointer"
            >
              Adicionar Versão
            </button>
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-xs font-medium border border-slate-300 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 text-xs font-semibold bg-[#101F38] text-white hover:bg-[#172B49] cursor-pointer"
            >
              {saving ? 'A guardar...' : 'Guardar Aplicação'}
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white border border-slate-200 overflow-x-auto">
          {apps.length === 0 ? (
            <div className="p-8 text-sm text-slate-500">
              Nenhuma aplicação registada. Clique em &ldquo;Nova Aplicação&rdquo; para adicionar links do GitHub, Cloudflare Pages, Firebase, Netlify, Google Play ou APK.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F6F8] border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-semibold">Aplicação</th>
                  <th className="py-3 px-4 font-semibold">Versão Actual</th>
                  <th className="py-3 px-4 font-semibold">Plataformas Associadas</th>
                  <th className="py-3 px-4 font-semibold">Estado</th>
                  <th className="py-3 px-4 font-semibold text-right">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {apps.map((app) => {
                  const platforms = [
                    app.hosting_links?.github_url ? 'GitHub' : null,
                    app.hosting_links?.cloudflare_pages_url ? 'Cloudflare Pages' : null,
                    app.hosting_links?.firebase_url ? 'Firebase' : null,
                    app.hosting_links?.netlify_url ? 'Netlify' : null,
                    app.hosting_links?.google_play_url ? 'Google Play' : null,
                    app.download_url ? 'APK' : null,
                  ].filter(Boolean);

                  return (
                    <tr key={app.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-semibold text-[#101F38]">{app.name}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs">
                        v{app.current_version || '1.0.0'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {platforms.length > 0 ? platforms.join(' · ') : 'Sem links'}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {app.is_published ? 'Publicada' : 'Oculta'}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...JSON.parse(JSON.stringify(app)),
                              hosting_links: {
                                ...EMPTY_HOSTING_LINKS,
                                ...(app.hosting_links || {}),
                              },
                            })
                          }
                          className="p-1.5 text-slate-600 hover:text-[#101F38] cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(app)}
                          className="p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      <MediaPickerModal
        open={Boolean(pickerField)}
        token={token}
        assets={mediaAssets}
        defaultCategory="apps"
        onAssetUploaded={onMediaUploaded}
        onSelect={(url) => {
          if (editing && pickerField) setEditing({ ...editing, [pickerField]: url });
        }}
        onClose={() => setPickerField(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar aplicação"
        message={`Confirma a remoção de "${deleteTarget?.name}" do Centro de Aplicações?`}
        confirmLabel="Eliminar"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
