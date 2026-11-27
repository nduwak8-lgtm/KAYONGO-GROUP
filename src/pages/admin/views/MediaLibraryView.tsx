import React, { useRef, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { api } from '../../../lib/api';
import { readMediaFile } from '../../../components/admin/MediaPickerModal';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { isVideoAssetUrl } from '../../../utils/media';
import type { MediaAsset, MediaCategory } from '../../../types/cms';

interface MediaLibraryViewProps {
  token: string;
  assets: MediaAsset[];
  onRefresh: () => Promise<void>;
}

const CATEGORIES: Array<{ value: MediaCategory; label: string }> = [
  { value: 'logos', label: 'Logótipos' },
  { value: 'covers', label: 'Imagens de Capa' },
  { value: 'ads', label: 'Publicidades' },
  { value: 'services', label: 'Serviços' },
  { value: 'facilities', label: 'Instalações' },
  { value: 'events', label: 'Eventos' },
  { value: 'apps', label: 'Aplicações' },
  { value: 'general', label: 'Geral' },
];

export const MediaLibraryView: React.FC<MediaLibraryViewProps> = ({
  token,
  assets,
  onRefresh,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadCategory, setUploadCategory] = useState<MediaCategory>('general');
  const [altPt, setAltPt] = useState('');
  const [altEn, setAltEn] = useState('');
  const [filterCat, setFilterCat] = useState('all');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaAsset | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const { dataUrl, mimeType } = await readMediaFile(file, true);
      await api.uploadMedia(token, {
        filename: file.name,
        mimeType,
        data: dataUrl,
        category: uploadCategory,
        alt_text: { pt: altPt || file.name, en: altEn || file.name },
      });
      setAltPt('');
      setAltEn('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha no carregamento.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteMedia(token, deleteTarget.id);
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao eliminar ficheiro.');
      setDeleteTarget(null);
    }
  };

  const visible = assets.filter((a) => (filterCat === 'all' ? true : a.category === filterCat));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#101F38]">Biblioteca Multimédia</h2>
        <p className="text-sm text-slate-600 mt-1">
          Carregue fotografias, logótipos, capas e vídeos promocionais (PNG, JPG, JPEG, WEBP, SVG, ICO até 5 MB; vídeos MP4 e WEBM até 25 MB).
        </p>
      </div>

      {/* Upload Box */}
      <div className="bg-white border border-slate-200 p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">Categoria</label>
            <select
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value as MediaCategory)}
              className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Texto Alternativo (PT)
            </label>
            <input
              type="text"
              value={altPt}
              onChange={(e) => setAltPt(e.target.value)}
              placeholder="Descrição acessível da imagem"
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Alt Text (EN)
            </label>
            <input
              type="text"
              value={altEn}
              onChange={(e) => setAltEn(e.target.value)}
              placeholder="Accessible image description"
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>
        )}

        <label className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#101F38] text-white hover:bg-[#172B49] cursor-pointer">
          <Upload className="w-4 h-4 text-[#D7B56D]" aria-hidden="true" />
          <span>{uploading ? 'A processar e guardar...' : 'Seleccionar e Carregar Ficheiro'}</span>
          <input
            ref={fileRef}
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.svg,.ico,.mp4,.webm"
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterCat('all')}
          className={`px-3 py-1.5 text-xs font-medium border cursor-pointer ${
            filterCat === 'all' ? 'bg-[#101F38] text-white border-[#101F38]' : 'bg-white border-slate-200'
          }`}
        >
          Todos ({assets.length})
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.value}
            type="button"
            onClick={() => setFilterCat(c.value)}
            className={`px-3 py-1.5 text-xs font-medium border cursor-pointer ${
              filterCat === c.value
                ? 'bg-[#101F38] text-white border-[#101F38]'
                : 'bg-white border-slate-200'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {visible.map((asset) => {
          const isVideo = isVideoAssetUrl(asset.url, asset.mime_type);
          return (
          <div key={asset.id} className="bg-white border border-slate-200 flex flex-col justify-between">
            <div className="aspect-4/3 bg-[#101F38]/5 overflow-hidden">
              {isVideo ? (
                <video
                  src={asset.url}
                  controls
                  preload="metadata"
                  className="w-full h-full object-cover bg-[#0a1426]"
                />
              ) : (
                <img
                  src={asset.url}
                  alt={asset.alt_text.pt || asset.filename}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="p-4 space-y-2">
              <div className="text-xs font-semibold text-[#101F38] truncate">{asset.filename}</div>
              <div className="text-[11px] text-slate-500">
                {asset.category} ·{' '}
                <span className="font-mono tabular-nums">
                  {asset.size_bytes > 0 ? `${Math.round(asset.size_bytes / 1024)} KB` : 'Asset'}
                </span>
              </div>
              <div className="pt-2 flex items-center justify-between gap-2">
                <input
                  type="text"
                  readOnly
                  value={asset.url}
                  onFocus={(e) => e.target.select()}
                  className="flex-1 px-2 py-1 text-[11px] font-mono bg-[#F5F6F8] border border-slate-200 text-slate-600"
                />
                <button
                  type="button"
                  onClick={() => setDeleteTarget(asset)}
                  className="p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                  aria-label="Eliminar ficheiro"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
          );
        })}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar imagem da biblioteca"
        message={`Tem a certeza de que pretende eliminar permanentemente "${deleteTarget?.filename}"?`}
        confirmLabel="Eliminar"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
