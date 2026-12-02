import { useState } from 'react';
import { sanitizeUrl } from '../lib/constants';

interface PlayerAvatarProps {
  name: string;
  imageUrl?: string | null;
  accentHex?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'card';
  bare?: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'XI';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function PlayerAvatar({
  name,
  imageUrl,
  accentHex = '#FFE500',
  size = 'md',
  bare = false,
}: PlayerAvatarProps) {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeUrl(imageUrl);

  const dims =
    size === 'sm'
      ? 'w-9 h-9 text-xs'
      : size === 'lg'
      ? 'w-14 h-14 text-base'
      : size === 'xl'
      ? 'w-16 h-16 sm:w-20 sm:h-20 text-base sm:text-lg'
      : size === 'card'
      ? 'w-full h-full text-2xl'
      : 'w-11 h-11 text-sm';

  if (safeSrc && !failed) {
    if (bare) {
      return (
        <img
          src={safeSrc}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`${
            size === 'card' ? 'w-full h-full' : dims
          } shrink-0 object-contain object-bottom select-none`}
        />
      );
    }

    return (
      <div
        className={`${dims} shrink-0 border-2 border-black bg-[#F4F0E6] overflow-hidden flex items-end justify-center`}
      >
        <img
          src={safeSrc}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-contain object-bottom"
        />
      </div>
    );
  }

  return (
    <div
      className={`${
        bare
          ? size === 'card'
            ? 'w-full h-full text-2xl'
            : 'w-12 h-12 sm:w-14 sm:h-14 mb-1 sm:mb-2 text-sm sm:text-base'
          : dims
      } shrink-0 border-2 border-black flex items-center justify-center font-display text-black select-none`}
      style={{ backgroundColor: accentHex }}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  );
}
