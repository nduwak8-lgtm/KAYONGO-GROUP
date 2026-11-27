import React from 'react';
import { BrandImage } from '../common/BrandImage';
import { parseVideoSource } from '../../utils/media';
import type { PromotionMediaType } from '../../types/cms';

interface PromotionMediaProps {
  mediaType: PromotionMediaType;
  videoUrl?: string;
  imageUrl?: string;
  alt: string;
  mode: 'hero' | 'card';
  muted?: boolean;
  fallbackLabel?: string;
}

export const PromotionMedia: React.FC<PromotionMediaProps> = ({
  mediaType,
  videoUrl,
  imageUrl,
  alt,
  mode,
  muted = true,
  fallbackLabel = 'KAYONGO GROUP',
}) => {
  if (mediaType === 'video' && videoUrl) {
    const parsed = parseVideoSource(videoUrl);

    if (parsed.kind === 'direct') {
      return (
        <video
          key={`${parsed.src}-${mode}`}
          src={parsed.src}
          poster={imageUrl || undefined}
          autoPlay={mode === 'hero'}
          loop={mode === 'hero'}
          muted={mode === 'hero' ? muted : false}
          controls={mode === 'card'}
          playsInline
          preload="metadata"
          aria-label={alt}
          className="w-full h-full object-cover bg-[#0a1426]"
        />
      );
    }

    if (parsed.kind === 'youtube' || parsed.kind === 'vimeo') {
      const embedSrc =
        mode === 'hero' && parsed.kind === 'youtube'
          ? `${parsed.src}&autoplay=1&mute=${muted ? 1 : 0}`
          : parsed.src;
      return (
        <iframe
          key={`${embedSrc}-${mode}`}
          src={embedSrc}
          title={alt}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="w-full h-full border-0 bg-[#0a1426]"
        />
      );
    }
  }

  return (
    <BrandImage
      src={imageUrl}
      alt={alt}
      fallbackLabel={fallbackLabel}
      className="w-full h-full object-cover"
    />
  );
};
