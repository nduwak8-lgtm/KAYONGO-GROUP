import React, { useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import { api } from '../../lib/api';
import { isVideoAssetUrl } from '../../utils/media';
import type { MediaAsset, MediaCategory } from '../../types/cms';

interface MediaPickerModalProps {
  open: boolean;
  token: string;
  assets: MediaAsset[];
  defaultCategory?: MediaCategory;
  acceptVideos?: boolean;
  onSelect: (url: string) => void;
  onAssetUploaded: (asset: MediaAsset) => void;
  onClose: () => void;
}

const ALLOWED_IMAGE_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/svg+xml',
  'image/x-icon',
  'image/vnd.microsoft.icon',
]);

const ALLOWED_VIDEO_MIME = new Set(['video/mp4', 'video/webm']);

export async function readMediaFile(
  file: File,
  allowVideo = false
): Promise<{
  dataUrl: string;
  mimeType: string;
}> {
  const mime = file.type.toLowerCase();
  const isVideo = ALLOWED_VIDEO_MIME.has(mime);
  const isImage = ALLOWED_IMAGE_MIME.has(mime);

  if (isVideo && allowVideo) {
    if (file.size > 25 * 1024 * 1024) {
      throw new Error('O vídeo excede o limite máximo de 25 MB.');
    }
    const rawDataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Falha ao ler vídeo.'));
      reader.readAsDataURL(file);
    });
    return { dataUrl: rawDataUrl, mimeType: mime };
  }

  if (!isImage) {
    throw new Error(
      allowVideo
        ? 'Formato não suportado. Utilize PNG, JPG, JPEG, WEBP, SVG, ICO, MP4 ou WEBM.'
        : 'Formato não suportado. Utilize PNG, JPG, JPEG, WEBP, SVG ou ICO.'
    );
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('O ficheiro excede o limite máximo de 5 MB.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Falha ao ler ficheiro.'));
    reader.readAsDataURL(file);
  });

  // Compress large raster photos (> 800KB) cleanly without touching SVG, PNG logos, or ICO
  if ((mime === 'image/jpeg' || mime === 'image/jpg' || mime === 'image/webp') && file.size > 800 * 1024) {
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Invalid image'));
        el.src = rawDataUrl;
      });
      const maxDim = 1920;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        return { dataUrl: canvas.toDataURL(mime, 0.85), mimeType: mime };
      }
    } catch {
      // Fallback to original dataUrl
    }
  }

  return { dataUrl: rawDataUrl, mimeType: mime };
}

export async function readAndOptimizeImageFile(file: File): Promise<{
  dataUrl: string;
  mimeType: string;
}> {
  return readMediaFile(file, false);
}

export const MediaPickerModal: React.FC<MediaPickerModalProps> = ({
  open,
  token,
  assets,
  defaultCategory = 'general',
  acceptVideos = false,
  onSelect,
  onAssetUploaded,
  onClose,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const filtered = assets.filter((a) => {
    if (!acceptVideos && isVideoAssetUrl(a.url, a.mime_type)) return false;
    return categoryFilter === 'all' ? true : a.category === categoryFilter;
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const { dataUrl, mimeType } = await readMediaFile(file, acceptVideos);
      const uploaded = await api.uploadMedia(token, {
        filename: file.name,
        mimeType,
        data: dataUrl,
        category: defaultCategory,
        alt_text: { pt: file.name.replace(/\.[^.]+$/, ''), en: file.name.replace(/\.[^.]+$/, '') },
      });
      onAssetUploaded(uploaded);
      onSelect(uploaded.url);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro no carregamento.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101F38]/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-slate-200 w-full max-w-4xl max-h-[85vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h3 className="font-display text-lg font-bold text-[#101F38]">
            Biblioteca Multimédia — Seleccionar Ficheiro
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-[#101F38] cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-4 bg-[#F5F6F8] border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 bg-white"
          >
            <option value="all">Todas as categorias</option>
            <option value="logos">Logótipos</option>
            <option value="covers">Capas</option>
            <option value="ads">Publicidades</option>
            <option value="services">Serviços</option>
            <option value="facilities">Instalações</option>
            <option value="events">Eventos</option>
            <option value="apps">Aplicações</option>
            <option value="general">Geral</option>
          </select>

          <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#101F38] text-white hover:bg-[#172B49] cursor-pointer">
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {uploading
                ? 'A carregar...'
                : acceptVideos
                  ? 'Carregar Imagem ou Vídeo'
                  : 'Carregar Nova Imagem'}
            </span>
            <input
              ref={fileRef}
              type="file"
              accept={
                acceptVideos
                  ? '.png,.jpg,.jpeg,.webp,.svg,.ico,.mp4,.webm'
                  : '.png,.jpg,.jpeg,.webp,.svg,.ico'
              }
              onChange={handleUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        <div className="p-6 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {filtered.map((asset) => {
            const isVideo = isVideoAssetUrl(asset.url, asset.mime_type);
            return (
              <button
                key={asset.id}
                type="button"
                onClick={() => {
                  onSelect(asset.url);
                  onClose();
                }}
                className="group text-left border border-slate-200 hover:border-[#101F38] transition-colors overflow-hidden cursor-pointer"
              >
                <div className="aspect-4/3 bg-[#101F38]/5 overflow-hidden flex items-center justify-center">
                  {isVideo ? (
                    <video
                      src={asset.url}
                      muted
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
                <div className="p-2.5 text-xs">
                  <div className="font-medium text-[#101F38] truncate">{asset.filename}</div>
                  <div className="text-[11px] text-slate-500 capitalize">
                    {asset.category}
                    {isVideo ? ' · Vídeo' : ''}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
