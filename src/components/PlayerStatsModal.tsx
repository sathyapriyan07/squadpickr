import { ArrowUpRight, Globe, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Player } from '../types/database';
import { PlayerAvatar } from './PlayerAvatar';
import { RoleBadge } from './RoleBadge';

interface PlayerStatsModalProps {
  player: Player | null;
  onClose: () => void;
}

export function PlayerStatsModal({ player, onClose }: PlayerStatsModalProps) {
  if (!player) return null;

  const statBoxes: Array<{ label: string; value: string | number; accent?: string }> = [
    { label: 'Matches', value: player.t20_matches },
    { label: 'Innings', value: player.t20_innings },
    { label: 'Runs', value: player.t20_runs, accent: '#FFE500' },
    { label: 'Not Outs', value: player.t20_not_outs },
    { label: 'Highest', value: player.t20_highest || '0' },
    { label: 'Avg', value: player.t20_avg.toFixed(2) },
    { label: '50s', value: player.t20_50s },
    { label: '100s', value: player.t20_100s },
    { label: 'Strike Rate', value: player.t20_strike_rate.toFixed(2), accent: '#B6FF3B' },
    { label: '4s', value: player.t20_4s },
    { label: '6s', value: player.t20_6s },
    { label: 'Wickets', value: player.t20_wickets, accent: '#FF3EA5' },
    { label: 'Economy', value: player.t20_economy.toFixed(2) },
    { label: 'Bowling Avg', value: player.t20_bowling_avg.toFixed(2) },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-stats-title"
    >
      <div className="nb-card w-full max-w-2xl bg-[#F4F0E6] p-6 my-8 space-y-5">
        <div className="flex items-start justify-between gap-4 border-b-[3px] border-black pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <PlayerAvatar
              name={player.name}
              imageUrl={player.image_url}
              accentHex={player.team?.color_hex ?? '#FFE500'}
              size="lg"
            />
            <div className="min-w-0 space-y-1">
              <h2
                id="player-stats-title"
                className="font-display text-xl uppercase tracking-tight truncate"
              >
                {player.name}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <RoleBadge role={player.role} size="sm" />
                <span className="font-mono uppercase">
                  {player.team?.short_code ?? 'FREE'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{player.nationality}</span>
                {player.is_overseas && (
                  <span className="inline-flex items-center gap-1 border-2 border-black bg-white px-1.5 py-0.5 font-mono text-[10px]">
                    <Globe className="w-3 h-3" />
                    OS
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="nb-btn-sm bg-white p-1.5 shrink-0"
            aria-label="Close stats modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Batting & Bowling Styles */}
        <div
          className={`grid grid-cols-1 ${
            player.role === 'WK' || player.role === 'BAT' ? '' : 'sm:grid-cols-2'
          } gap-3`}
        >
          <div className="border-[3px] border-black bg-white p-3">
            <div className="font-mono text-[11px] font-bold uppercase text-black/70">
              Batting Style
            </div>
            <div className="text-sm font-bold mt-0.5">
              {player.batting_style || 'Not specified'}
            </div>
          </div>

          {player.role !== 'WK' && player.role !== 'BAT' && (
            <div className="border-[3px] border-black bg-white p-3">
              <div className="font-mono text-[11px] font-bold uppercase text-black/70">
                Bowling Style
              </div>
              <div className="text-sm font-bold mt-0.5">
                {player.bowling_style || 'Not specified'}
              </div>
            </div>
          )}
        </div>

        {/* T20 Career Stats */}
        <div className="space-y-2">
          <div className="font-mono text-xs font-bold uppercase tracking-wider">
            T20 Career Stats
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
            {statBoxes.map((stat) => (
              <div
                key={stat.label}
                className="border-[3px] border-black p-2.5"
                style={{ backgroundColor: stat.accent ?? '#FFFFFF' }}
              >
                <div className="font-mono text-[10px] font-bold uppercase text-black/75 truncate">
                  {stat.label}
                </div>
                <div className="font-mono text-base font-bold tabular-nums mt-0.5">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/players/${player.id}`}
            onClick={onClose}
            className="nb-btn-sm bg-[#FFE500] text-black px-4 py-2 text-xs inline-flex items-center gap-1.5"
          >
            Full Profile
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="nb-btn-sm bg-black text-white px-5 py-2 text-xs"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
