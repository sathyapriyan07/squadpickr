import type { Player } from '../types/database';

export function formatPlayerStyle(player: Player): string {
  if (player.role === 'WK' || player.role === 'BAT') {
    return player.batting_style?.trim() || 'Batting style not specified';
  }
  return (
    [player.batting_style, player.bowling_style].filter(Boolean).join(' · ') ||
    'Style not specified'
  );
}

interface PlayerRoleStatsProps {
  player: Player;
  bgClass?: string;
  className?: string;
  compact?: boolean;
}

export function PlayerRoleStats({
  player,
  bgClass = 'bg-[#F4F0E6]',
  className = '',
  compact = false,
}: PlayerRoleStatsProps) {
  let items: Array<{ label: string; value: string | number }>;

  if (player.role === 'AR') {
    items = [
      { label: 'RUNS', value: player.t20_runs },
      { label: 'SR', value: player.t20_strike_rate.toFixed(2) },
      { label: 'WKTS', value: player.t20_wickets },
      { label: 'ECON', value: player.t20_economy.toFixed(2) },
    ];
  } else if (player.role === 'BOWL') {
    items = [
      { label: 'WKTS', value: player.t20_wickets },
      { label: 'ECON', value: player.t20_economy.toFixed(2) },
    ];
  } else {
    // BAT or WK
    items = [
      { label: 'RUNS', value: player.t20_runs },
      { label: 'SR', value: player.t20_strike_rate.toFixed(2) },
      { label: 'AVG', value: player.t20_avg.toFixed(2) },
    ];
  }

  const gridCols =
    items.length === 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : items.length === 2
      ? 'grid-cols-2'
      : 'grid-cols-3';

  return (
    <div
      className={`grid ${gridCols} gap-1 sm:gap-1.5 border-2 border-black px-1.5 sm:px-2 py-1.5 text-center ${bgClass} ${className}`}
    >
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <div
            className={`font-bold uppercase text-black/65 truncate ${
              compact ? 'text-[8px] sm:text-[9px]' : 'text-[9px] sm:text-[10px]'
            }`}
          >
            {item.label}
          </div>
          <div
            className={`font-display tabular-nums truncate ${
              compact ? 'text-[10px] sm:text-[11px]' : 'text-xs sm:text-[13px]'
            }`}
          >
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}
