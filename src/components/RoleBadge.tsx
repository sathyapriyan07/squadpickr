import { ROLE_META } from '../lib/constants';
import type { PlayerRole } from '../types/database';

interface RoleBadgeProps {
  role: PlayerRole;
  size?: 'xs' | 'sm' | 'md';
}

export function RoleBadge({ role, size = 'md' }: RoleBadgeProps) {
  const meta = ROLE_META[role];
  return (
    <span
      className={`inline-flex items-center justify-center border-2 border-black font-bold uppercase tracking-wider whitespace-nowrap shrink-0 shadow-[2px_2px_0px_#000] ${
        size === 'xs'
          ? 'px-1 py-0.5 text-[9px]'
          : size === 'sm'
          ? 'px-1.5 py-0.5 text-[11px]'
          : 'px-2.5 py-1 text-xs'
      }`}
      style={{ backgroundColor: meta.bg, color: meta.text }}
      title={meta.fullName}
    >
      {meta.label}
    </span>
  );
}
