import React, { useState } from 'react';
import { Edit3, Image as ImageIcon, Plus, Save, Send, Trash2 } from 'lucide-react';
import { api } from '../../../lib/api';
import { MediaPickerModal } from '../../../components/admin/MediaPickerModal';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import type { AdminRole, CmsPage, CmsPageContent, MediaAsset } from '../../../types/cms';

interface PagesViewProps {
  token: string;
  userRole: AdminRole;
  pages: CmsPage[];
  mediaAssets: MediaAsset[];
  onMediaUploaded: (asset: MediaAsset) => void;
  onRefresh: () => Promise<void>;
}

export const PagesView: React.FC<PagesViewProps> = ({
  token,
  userRole,
  pages,
  mediaAssets,
  onMediaUploaded,
  onRefresh,
}) => {
  const [editingPage, setEditingPage] = useState<CmsPage | null>(null);
  const [creatingNew, setCreatingNew] = useState(false);
  const [slug, setSlug] = useState('');
  const [pageType, setPageType] = useState<CmsPage['page_type']>('custom');
  const [isActive, setIsActive] = useState(true);
  const [displayOrder, setDisplayOrder] = useState(1);
  const [content, setContent] = useState<CmsPageContent>({
    title: { pt: '', en: '' },
    subtitle: { pt: '', en: '' },
    body: { pt: '', en: '' },
    cover_image_url: '',
  });
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CmsPage | null>(null);

  const openEdit = (pg: CmsPage) => {
    setCreatingNew(false);
    setEditingPage(pg);
    setSlug(pg.slug);
    setPageType(pg.page_type);
    setIsActive(pg.is_active);
    setDisplayOrder(pg.display_order);
    setContent(JSON.parse(JSON.stringify(pg.draft || pg.published)));
  };

  const openCreate = () => {
    setEditingPage(null);
    setCreatingNew(true);
    setSlug('');
    setPageType('custom');
    setIsActive(true);
    setDisplayOrder(pages.length + 1);
    setContent({
      title: { pt: '', en: '' },
      subtitle: { pt: '', en: '' },
      body: { pt: '', en: '' },
      cover_image_url: '',
    });
  };

  const handleSave = async (mode: 'draft' | 'publish') => {
    setSaving(true);
    try {
      if (creatingNew) {
        await api.createPage(token, {
          slug,
          page_type: pageType,
          status: mode === 'draft' ? 'draft' : 'published',
          is_active: isActive,
          display_order: displayOrder,
          content,
        });
      } else if (editingPage) {
        await api.updatePage(token, editingPage.id, {
          slug,
          page_type: pageType,
          mode,
          is_active: isActive,
          display_order: displayOrder,
          content,
        });
      }
      setEditingPage(null);
      setCreatingNew(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await api.deletePage(token, deleteTarget.id);
    setDeleteTarget(null);
    await onRefresh();
  };

  const isEditing = Boolean(editingPage) || creatingNew;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#101F38]">Gestor de Páginas</h2>
          <p className="text-sm text-slate-600 mt-1">
            Edite textos legais (Privacidade, Cookies, Termos, FAQ) ou crie novas páginas institucionais com rascunho e publicação.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#101F38] text-white hover:bg-[#172B49] cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-[#D7B56D]" aria-hidden="true" />
          <span>Nova Página</span>
        </button>
      </div>

      {isEditing ? (
        <div className="bg-white border border-slate-200 p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <h3 className="font-display text-lg font-bold text-[#101F38]">
              {creatingNew ? 'Criar Nova Página' : `Editar: ${editingPage?.published.title.pt}`}
            </h3>
            <button
              type="button"
              onClick={() => {
                setEditingPage(null);
                setCreatingNew(false);
              }}
              className="text-xs text-slate-500 hover:text-[#101F38] cursor-pointer"
            >
              Cancelar
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Slug URL</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Tipo</label>
              <select
                value={pageType}
                onChange={(e) => setPageType(e.target.value as CmsPage['page_type'])}
                className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
              >
                <option value="legal">Legal</option>
                <option value="institutional">Institucional</option>
                <option value="custom">Personalizada</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Ordem</label>
              <input
                type="number"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#101F38] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Página Activa</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Título (PT)</label>
              <input
                type="text"
                value={content.title.pt}
                onChange={(e) => setContent({ ...content, title: { ...content.title, pt: e.target.value } })}
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Title (EN)</label>
              <input
                type="text"
                value={content.title.en}
                onChange={(e) => setContent({ ...content, title: { ...content.title, en: e.target.value } })}
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Subtítulo (PT)</label>
              <input
                type="text"
                value={content.subtitle.pt}
                onChange={(e) =>
                  setContent({ ...content, subtitle: { ...content.subtitle, pt: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Subtitle (EN)</label>
              <input
                type="text"
                value={content.subtitle.en}
                onChange={(e) =>
                  setContent({ ...content, subtitle: { ...content.subtitle, en: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Conteúdo (PT)</label>
              <textarea
                rows={8}
                value={content.body.pt}
                onChange={(e) => setContent({ ...content, body: { ...content.body, pt: e.target.value } })}
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Body Content (EN)</label>
              <textarea
                rows={8}
                value={content.body.en}
                onChange={(e) => setContent({ ...content, body: { ...content.body, en: e.target.value } })}
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 bg-[#F5F6F8] cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{content.cover_image_url ? 'Substituir Imagem' : 'Imagem de Cabeçalho'}</span>
            </button>
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('draft')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-[#101F38] text-[#101F38] cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Guardar Rascunho</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('publish')}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-[#101F38] text-white cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 text-[#D7B56D]" aria-hidden="true" />
              <span>Publicar Página</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F5F6F8] border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Ordem</th>
                <th className="py-3 px-4 font-semibold">Título</th>
                <th className="py-3 px-4 font-semibold">Slug</th>
                <th className="py-3 px-4 font-semibold">Estado</th>
                <th className="py-3 px-4 font-semibold text-right">Acções</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {pages.map((pg) => (
                <tr key={pg.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono tabular-nums text-xs">{pg.display_order}</td>
                  <td className="py-3 px-4 font-semibold text-[#101F38]">
                    {pg.published.title.pt}
                    {pg.has_unpublished_draft ? ' · Rascunho pendente' : ''}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-500">/{pg.slug}</td>
                  <td className="py-3 px-4 text-xs">
                    {pg.is_active ? (pg.status === 'published' ? 'Publicada' : 'Rascunho') : 'Desactivada'}
                  </td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => openEdit(pg)}
                      className="p-1.5 text-slate-600 hover:text-[#101F38] cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    {userRole !== 'editor' && pg.page_type === 'custom' && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(pg)}
                        className="p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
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
        defaultCategory="covers"
        onAssetUploaded={onMediaUploaded}
        onSelect={(url) => setContent({ ...content, cover_image_url: url })}
        onClose={() => setPickerOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar página"
        message={`Confirma a eliminação da página "/${deleteTarget?.slug}"?`}
        confirmLabel="Eliminar"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
