import React, { useState } from 'react';
import { Edit3, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import { api } from '../../../lib/api';
import { MediaPickerModal } from '../../../components/admin/MediaPickerModal';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import type { MediaAsset, NewsArticle } from '../../../types/cms';

interface NewsViewProps {
  token: string;
  articles: NewsArticle[];
  mediaAssets: MediaAsset[];
  onMediaUploaded: (asset: MediaAsset) => void;
  onRefresh: () => Promise<void>;
}

const EMPTY_ARTICLE: Partial<NewsArticle> = {
  slug: '',
  title: { pt: '', en: '' },
  summary: { pt: '', en: '' },
  content: { pt: '', en: '' },
  category: { pt: 'Institucional', en: 'Institutional' },
  cover_image_url: '',
  language_mode: 'both',
  is_featured: false,
  status: 'published',
  scheduled_for: '',
};

export const NewsView: React.FC<NewsViewProps> = ({
  token,
  articles,
  mediaAssets,
  onMediaUploaded,
  onRefresh,
}) => {
  const [editing, setEditing] = useState<Partial<NewsArticle> | null>(null);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<NewsArticle | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) {
        await api.updateNews(token, editing.id, editing);
      } else {
        await api.createNews(token, editing);
      }
      setEditing(null);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await api.deleteNews(token, deleteTarget.id);
    setDeleteTarget(null);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#101F38]">Notícias e Actualizações</h2>
          <p className="text-sm text-slate-600 mt-1">
            Crie, agende, traduza e destaque comunicados institucionais no portal.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ ...EMPTY_ARTICLE })}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#101F38] text-white hover:bg-[#172B49] cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-[#D7B56D]" aria-hidden="true" />
          <span>Nova Publicação</span>
        </button>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="bg-white border border-slate-200 p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <h3 className="font-display text-lg font-bold text-[#101F38]">
              {editing.id ? 'Editar Notícia' : 'Nova Notícia'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs text-slate-500 hover:text-[#101F38] cursor-pointer"
            >
              Cancelar
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Título (PT) *</label>
              <input
                type="text"
                required
                value={editing.title?.pt || ''}
                onChange={(e) =>
                  setEditing({ ...editing, title: { ...(editing.title || { pt: '', en: '' }), pt: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Title (EN)</label>
              <input
                type="text"
                value={editing.title?.en || ''}
                onChange={(e) =>
                  setEditing({ ...editing, title: { ...(editing.title || { pt: '', en: '' }), en: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Categoria (PT)</label>
              <input
                type="text"
                value={editing.category?.pt || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    category: { ...(editing.category || { pt: '', en: '' }), pt: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Category (EN)</label>
              <input
                type="text"
                value={editing.category?.en || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    category: { ...(editing.category || { pt: '', en: '' }), en: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Estado</label>
              <select
                value={editing.status || 'draft'}
                onChange={(e) =>
                  setEditing({ ...editing, status: e.target.value as NewsArticle['status'] })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
              >
                <option value="draft">Rascunho</option>
                <option value="scheduled">Programada</option>
                <option value="published">Publicada</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Idiomas</label>
              <select
                value={editing.language_mode || 'both'}
                onChange={(e) =>
                  setEditing({ ...editing, language_mode: e.target.value as NewsArticle['language_mode'] })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
              >
                <option value="both">PT e EN</option>
                <option value="pt">Apenas PT</option>
                <option value="en">Apenas EN</option>
              </select>
            </div>
            {editing.status === 'scheduled' && (
              <div>
                <label className="block text-xs font-semibold text-[#101F38] mb-1">
                  Data Programada
                </label>
                <input
                  type="datetime-local"
                  value={editing.scheduled_for ? editing.scheduled_for.slice(0, 16) : ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      scheduled_for: e.target.value ? new Date(e.target.value).toISOString() : '',
                    })
                  }
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
                />
              </div>
            )}
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#101F38] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editing.is_featured)}
                  onChange={(e) => setEditing({ ...editing, is_featured: e.target.checked })}
                />
                <span>Destacar na Página Inicial</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Resumo (PT)</label>
              <textarea
                rows={2}
                value={editing.summary?.pt || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    summary: { ...(editing.summary || { pt: '', en: '' }), pt: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Summary (EN)</label>
              <textarea
                rows={2}
                value={editing.summary?.en || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    summary: { ...(editing.summary || { pt: '', en: '' }), en: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Texto Completo (PT)</label>
              <textarea
                rows={6}
                value={editing.content?.pt || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    content: { ...(editing.content || { pt: '', en: '' }), pt: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Full Content (EN)</label>
              <textarea
                rows={6}
                value={editing.content?.en || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    content: { ...(editing.content || { pt: '', en: '' }), en: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 bg-[#F5F6F8] cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{editing.cover_image_url ? 'Substituir Imagem' : 'Imagem de Capa'}</span>
            </button>
            {editing.cover_image_url && (
              <span className="text-xs font-mono text-slate-500 truncate max-w-xs">
                {editing.cover_image_url}
              </span>
            )}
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
              {saving ? 'A guardar...' : 'Guardar Publicação'}
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F5F6F8] border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Título</th>
                <th className="py-3 px-4 font-semibold">Categoria</th>
                <th className="py-3 px-4 font-semibold">Estado</th>
                <th className="py-3 px-4 font-semibold">Idioma</th>
                <th className="py-3 px-4 font-semibold text-right">Acções</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {articles.map((art) => (
                <tr key={art.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-semibold text-[#101F38]">
                    {art.title.pt || art.title.en}
                    {art.is_featured ? ' · Destaque' : ''}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">{art.category.pt}</td>
                  <td className="py-3 px-4 text-xs capitalize">{art.status}</td>
                  <td className="py-3 px-4 text-xs uppercase font-mono">{art.language_mode}</td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setEditing(JSON.parse(JSON.stringify(art)))}
                      className="p-1.5 text-slate-600 hover:text-[#101F38] cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(art)}
                      className="p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <MediaPickerModal
        open={pickerOpen}
        token={token}
        assets={mediaAssets}
        defaultCategory="events"
        onAssetUploaded={onMediaUploaded}
        onSelect={(url) => {
          if (editing) setEditing({ ...editing, cover_image_url: url });
        }}
        onClose={() => setPickerOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar notícia"
        message={`Confirma a eliminação de "${deleteTarget?.title.pt || deleteTarget?.title.en}"?`}
        confirmLabel="Eliminar"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
