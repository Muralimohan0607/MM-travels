import React, { useState, useEffect } from 'react';
import { Landmark } from 'lucide-react';

interface SafePlaceImageProps {
  src?: string;
  alt: string;
  className?: string;
  placeName?: string;
  category?: string;
}

export const SafePlaceImage: React.FC<SafePlaceImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  placeName,
  category,
}) => {
  const getInitialUrl = (rawSrc?: string) => {
    if (!rawSrc || rawSrc.trim().length === 0) return '';
    // If it is a direct wikimedia link, route via our internal proxy to avoid 429 rate-limiting
    if (rawSrc.includes('upload.wikimedia.org') && !rawSrc.startsWith('/api/image-proxy')) {
      return `/api/image-proxy?url=${encodeURIComponent(rawSrc)}`;
    }
    return rawSrc;
  };

  const [currentSrc, setCurrentSrc] = useState<string>(() => getInitialUrl(src));
  const [hasError, setHasError] = useState<boolean>(false);
  const [triedProxy, setTriedProxy] = useState<boolean>(false);

  useEffect(() => {
    const nextUrl = getInitialUrl(src);
    setCurrentSrc(nextUrl);
    setHasError(!nextUrl);
    setTriedProxy(false);
  }, [src]);

  const handleError = () => {
    // If the image failed and hasn't been proxied yet, retry via our backend proxy
    if (!triedProxy && currentSrc && !currentSrc.startsWith('/api/image-proxy')) {
      setTriedProxy(true);
      setCurrentSrc(`/api/image-proxy?url=${encodeURIComponent(currentSrc)}`);
      return;
    }
    // If proxy also failed or source was completely invalid, show polished landmark banner
    setHasError(true);
  };

  if (!currentSrc || hasError) {
    return (
      <div
        className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 flex flex-col items-center justify-center text-slate-400 gap-1.5 p-4 border-b border-slate-800/80 select-none"
        title={placeName || alt}
      >
        <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shadow-inner">
          <Landmark className="w-5 h-5" />
        </div>
        <span className="text-[11px] font-bold text-slate-200 text-center line-clamp-1 max-w-[90%]">
          {placeName || alt}
        </span>
        <span className="text-[9px] font-semibold text-cyan-300 px-2 py-0.5 rounded-full bg-cyan-950/70 border border-cyan-500/30">
          {category || 'Verified Landmark'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      className={className}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={handleError}
    />
  );
};
