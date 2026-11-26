import React, { useState } from 'react';
import { Building2 } from 'lucide-react';

interface BrandImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  aspectClass?: string;
}

export const BrandImage: React.FC<BrandImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
  aspectClass = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#101F38] text-[#D7B56D]/80 px-4 py-6 text-center select-none ${aspectClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <Building2 className="w-7 h-7 mb-2 stroke-[1.5]" aria-hidden="true" />
        {fallbackLabel ? (
          <span className="text-xs font-medium tracking-wide text-white/75 line-clamp-2 max-w-[20ch]">
            {fallbackLabel}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
