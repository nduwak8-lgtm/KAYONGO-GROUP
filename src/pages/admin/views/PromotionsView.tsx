import React, { useState } from 'react';
import { Edit3, Film, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import { api } from '../../../lib/api';
import { MediaPickerModal } from '../../../components/admin/MediaPickerModal';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import type {
  BusinessUnit,
  MediaAsset,
  NewsArticle,
  PromotionItem,
  PromotionKind,
  PromotionMediaType,
  PromotionPlacement,
} from '../../../types/cms';

interface PromotionsViewProps {
  token: string;
  promotions: PromotionItem[];
  newsArticles: NewsArticle[];
  units: BusinessUnit[];
  mediaAssets: MediaAsset[];
  onMediaUploaded: (asset: MediaAsset) => void;
  onRefresh: () => Promise<void>;
}

const EMPTY_PROMOTION: Partial<PromotionItem> = {
  slug: '',
  kind: 'ad',
  media_type: 'image',
  placement: 'both',
  title: { pt: '', en: '' },
  subtitle: { pt: '', en: '' },
  description: { pt: '', en: '' },
  image_url: '',
  video_url: '',
  linked_news_id: null,
  target_url: '',
  cta_label: { pt: '', en: '' },
  event_date: '',
  event_location: '',
  unit_id: null,
  display_order: 1,
  duration_seconds: 8,
  is_featured: true,
  is_active: true,
  starts_at: '',
  ends_at: '',
};

const KIND_LABELS: Record<PromotionKind, string> = {
  ad: 'Publicidade',
  event: 'Evento',
};

const MEDIA_LABELS: Record<PromotionMediaType, string> = {
  video: 'Vídeo',
  image: 'Imagem',
  news: 'Notícia',
};

const PLACEMENT_LABELS: Record<PromotionPlacement, string> = {
  hero: 'Início do Site',
  feed: 'Feed Publicidades & Eventos',
  both: 'Início + Feed',
};

export const PromotionsView: React.FC<PromotionsViewProps> = ({
  token,
  promotions,
  newsArticles,
  units,
  mediaAssets,
  onMediaUploaded,
  onRefresh,
}) => {
  const [editing, setEditing] = useState<Partial<PromotionItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pickerTarget, setPickerTarget] = useState<'image' | 'video' | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PromotionItem | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      if (editing.id) {
        await api.updatePromotion(token, editing.id, editing);
      } else {
        await api.createPromotion(token, editing);
      }
      setEditing(null);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao guardar publicidade.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await api.deletePromotion(token, deleteTarget.id);
    setDeleteTarget(null);
    await onRefresh();
  };

  const handleNewsSelect = (newsId: string) => {
    if (!editing) return;
    const article = newsArticles.find((n) => n.id === newsId);
    if (!article) {
      setEditing({ ...editing, linked_news_id: null });
      return;
    }
    setEditing({
      ...editing,
      linked_news_id: article.id,
      title: {
        pt: editing.title?.pt || article.title.pt,
        en: editing.title?.en || article.title.en,
      },
      description: {
        pt: editing.description?.pt || article.summary.pt,
        en: editing.description?.en || article.summary.en,
      },
      image_url: editing.image_url || article.cover_image_url,
      target_url: editing.target_url || `/pt/noticias/${article.slug}`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#101F38]">
            Publicidades e Eventos
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Gira publicidades em vídeo, imagem ou notícia para passar no início do site e no feed de publicidades e eventos.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setEditing({
              ...EMPTY_PROMOTION,
              display_order: promotions.length + 1,
            });
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#101F38] text-white hover:bg-[#172B49] cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-[#D7B56D]" aria-hidden="true" />
          <span>Nova Publicidade / Evento</span>
        </button>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="bg-white border border-slate-200 p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <h3 className="font-display text-lg font-bold text-[#101F38]">
              {editing.id ? 'Editar Publicidade / Evento' : 'Nova Publicidade / Evento'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs text-slate-500 hover:text-[#101F38] cursor-pointer"
            >
              Cancelar
            </button>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>
          )}

          {/* Classification & Placement */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Tipo</label>
              <select
                value={editing.kind || 'ad'}
                onChange={(e) =>
                  setEditing({ ...editing, kind: e.target.value as PromotionKind })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
              >
                <option value="ad">Publicidade</option>
                <option value="event">Evento</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Formato</label>
              <select
                value={editing.media_type || 'image'}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    media_type: e.target.value as PromotionMediaType,
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
              >
                <option value="video">Vídeo (MP4 / YouTube / Vimeo)</option>
                <option value="image">Imagem</option>
                <option value="news">Notícia</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Onde Exibir
              </label>
              <select
                value={editing.placement || 'both'}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    placement: e.target.value as PromotionPlacement,
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
              >
                <option value="both">Início do Site + Feed</option>
                <option value="hero">Apenas no Início do Site</option>
                <option value="feed">Apenas no Feed de Publicidades e Eventos</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Unidade Empresarial
              </label>
              <select
                value={editing.unit_id || ''}
                onChange={(e) =>
                  setEditing({ ...editing, unit_id: e.target.value || null })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
              >
                <option value="">Grupo KAYONGO (Geral)</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name.pt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Linked News selector if media_type === 'news' */}
          {editing.media_type === 'news' && (
            <div className="p-4 bg-[#F5F6F8] border border-slate-200 space-y-2">
              <label className="block text-xs font-semibold text-[#101F38]">
                Notícia Associada (opcional — preenche título, imagem e link)
              </label>
              <select
                value={editing.linked_news_id || ''}
                onChange={(e) => handleNewsSelect(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
              >
                <option value="">Seleccionar notícia publicada...</option>
                {newsArticles.map((art) => (
                  <option key={art.id} value={art.id}>
                    {art.title.pt || art.title.en} ({art.status})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Titles & Descriptions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Título (PT) *
              </label>
              <input
                type="text"
                required
                value={editing.title?.pt || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    title: { ...(editing.title || { pt: '', en: '' }), pt: e.target.value },
                  })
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
                  setEditing({
                    ...editing,
                    title: { ...(editing.title || { pt: '', en: '' }), en: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Subtítulo (PT)
              </label>
              <input
                type="text"
                value={editing.subtitle?.pt || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    subtitle: { ...(editing.subtitle || { pt: '', en: '' }), pt: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Subtitle (EN)
              </label>
              <input
                type="text"
                value={editing.subtitle?.en || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    subtitle: { ...(editing.subtitle || { pt: '', en: '' }), en: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Descrição (PT)
              </label>
              <textarea
                rows={3}
                value={editing.description?.pt || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    description: {
                      ...(editing.description || { pt: '', en: '' }),
                      pt: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Description (EN)
              </label>
              <textarea
                rows={3}
                value={editing.description?.en || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    description: {
                      ...(editing.description || { pt: '', en: '' }),
                      en: e.target.value,
                    },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
          </div>

          {/* Media Sources */}
          <div className="p-4 bg-[#F5F6F8] border border-slate-200 space-y-4">
            {editing.media_type === 'video' && (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#101F38]">
                  URL do Vídeo (MP4, WebM, YouTube ou Vimeo) ou Carregar Vídeo
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={editing.video_url || ''}
                    onChange={(e) => setEditing({ ...editing, video_url: e.target.value })}
                    placeholder="https://www.youtube.com/watch?v=... ou /uploads/video.mp4"
                    className="flex-1 px-3 py-2 text-sm font-mono border border-slate-300 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setPickerTarget('video')}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#101F38] text-white hover:bg-[#172B49] cursor-pointer shrink-0"
                  >
                    <Film className="w-3.5 h-3.5 text-[#D7B56D]" aria-hidden="true" />
                    <span>Carregar / Escolher Vídeo</span>
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#101F38]">
                {editing.media_type === 'video'
                  ? 'Imagem de Capa / Poster do Vídeo (opcional)'
                  : 'Imagem da Publicidade / Evento'}
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={editing.image_url || ''}
                  onChange={(e) => setEditing({ ...editing, image_url: e.target.value })}
                  placeholder="/uploads/... ou https://..."
                  className="flex-1 px-3 py-2 text-sm font-mono border border-slate-300 bg-white"
                />
                <button
                  type="button"
                  onClick={() => setPickerTarget('image')}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold border border-slate-300 bg-white text-[#101F38] hover:border-[#101F38] cursor-pointer shrink-0"
                >
                  <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{editing.image_url ? 'Substituir Imagem' : 'Escolher Imagem'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* CTA & Event Metadata */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Link de Destino (CTA URL)
              </label>
              <input
                type="text"
                value={editing.target_url || ''}
                onChange={(e) => setEditing({ ...editing, target_url: e.target.value })}
                placeholder="/pt/empresas ou https://..."
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Texto do Botão (PT)
              </label>
              <input
                type="text"
                value={editing.cta_label?.pt || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    cta_label: { ...(editing.cta_label || { pt: '', en: '' }), pt: e.target.value },
                  })
                }
                placeholder="Saiba mais"
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Button Label (EN)
              </label>
              <input
                type="text"
                value={editing.cta_label?.en || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    cta_label: { ...(editing.cta_label || { pt: '', en: '' }), en: e.target.value },
                  })
                }
                placeholder="Learn more"
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Data do Evento (opcional)
              </label>
              <input
                type="date"
                value={editing.event_date ? editing.event_date.slice(0, 10) : ''}
                onChange={(e) => setEditing({ ...editing, event_date: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Local do Evento (opcional)
              </label>
              <input
                type="text"
                value={editing.event_location || ''}
                onChange={(e) => setEditing({ ...editing, event_location: e.target.value })}
                placeholder="Luanda, Angola"
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Duração no Início (seg)
              </label>
              <input
                type="number"
                min={3}
                max={60}
                value={editing.duration_seconds || 8}
                onChange={(e) =>
                  setEditing({ ...editing, duration_seconds: Number(e.target.value) || 8 })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Ordem</label>
              <input
                type="number"
                min={1}
                value={editing.display_order || 1}
                onChange={(e) =>
                  setEditing({ ...editing, display_order: Number(e.target.value) || 1 })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#101F38] cursor-pointer">
              <input
                type="checkbox"
                checked={editing.is_active !== false}
                onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
              />
              <span>Activo e Visível no Portal</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#101F38] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.is_featured)}
                onChange={(e) => setEditing({ ...editing, is_featured: e.target.checked })}
              />
              <span>Destaque Prioritário</span>
            </label>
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
              {saving ? 'A guardar...' : 'Guardar Publicidade / Evento'}
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F5F6F8] border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Ordem</th>
                <th className="py-3 px-4 font-semibold">Título</th>
                <th className="py-3 px-4 font-semibold">Tipo</th>
                <th className="py-3 px-4 font-semibold">Formato</th>
                <th className="py-3 px-4 font-semibold">Exibição</th>
                <th className="py-3 px-4 font-semibold">Estado</th>
                <th className="py-3 px-4 font-semibold text-right">Acções</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {promotions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 px-4 text-center text-xs text-slate-500">
                    Nenhuma publicidade ou evento registado ainda.
                  </td>
                </tr>
              ) : (
                promotions.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-500">
                      {String(item.display_order).padStart(2, '0')}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#101F38]">
                      <div>{item.title.pt || item.title.en}</div>
                      {item.event_date && (
                        <div className="text-[11px] font-normal text-slate-500 tabular-nums">
                          {item.event_date}
                          {item.event_location ? ` · ${item.event_location}` : ''}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {KIND_LABELS[item.kind]}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-[#101F38]">
                      {MEDIA_LABELS[item.media_type]}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {PLACEMENT_LABELS[item.placement]}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span className={item.is_active ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                        {item.is_active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setEditing(JSON.parse(JSON.stringify(item)));
                        }}
                        className="p-1.5 text-slate-600 hover:text-[#101F38] cursor-pointer"
                        aria-label="Editar"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                        aria-label="Eliminar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <MediaPickerModal
        open={pickerTarget !== null}
        token={token}
        assets={mediaAssets}
        defaultCategory={editing?.kind === 'event' ? 'events' : 'ads'}
        acceptVideos={pickerTarget === 'video'}
        onAssetUploaded={onMediaUploaded}
        onSelect={(url) => {
          if (!editing) return;
          if (pickerTarget === 'video') {
            setEditing({ ...editing, video_url: url });
          } else {
            setEditing({ ...editing, image_url: url });
          }
        }}
        onClose={() => setPickerTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar publicidade / evento"
        message={`Confirma a eliminação de "${deleteTarget?.title.pt || deleteTarget?.title.en}"?`}
        confirmLabel="Eliminar"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
