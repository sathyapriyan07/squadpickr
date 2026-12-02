import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, BarChart3, Check, Copy, Globe } from 'lucide-react';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { formatPlayerStyle, PlayerRoleStats } from '../components/PlayerRoleStats';
import { PlayerStatsModal } from '../components/PlayerStatsModal';
import { RoleBadge } from '../components/RoleBadge';
import { SetupBanner } from '../components/SetupBanner';
import { useSharedSquad } from '../hooks/useQueries';
import { getLeagueTheme, ROLE_META, ROLES_ORDER } from '../lib/constants';
import { isSupabaseConfigured } from '../lib/supabase';
import type { Player } from '../types/database';

export function SharedSquadPage() {
  const { id } = useParams<{ id: string }>();
  const { data: squad, isLoading, isError } = useSharedSquad(id);
  const [copied, setCopied] = useState(false);
  const [statsPlayer, setStatsPlayer] = useState<Player | null>(null);

  if (!isSupabaseConfigured) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <SetupBanner />
      </main>
    );
  }

  if (isLoading) {
    return (
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="nb-card bg-white h-36 animate-pulse" />
        <div className="nb-card bg-white h-96 animate-pulse" />
      </main>
    );
  }

  if (isError || !squad) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="nb-card bg-[#FF3EA5] p-8 space-y-4">
          <h1 className="font-display text-2xl uppercase">Squad Not Found</h1>
          <p className="text-sm font-bold">
            This shareable squad link is invalid or the squad was deleted.
          </p>
          <Link to="/" className="inline-block nb-btn bg-white px-5 py-2.5 text-xs">
            Back to Leagues
          </Link>
        </div>
      </main>
    );
  }

  const theme = getLeagueTheme(squad.league.code);
  const overseasCount = squad.players.filter((p) => p.is_overseas).length;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header Card */}
      <section
        className="nb-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6"
        style={{ backgroundColor: theme.accent, color: theme.textOnAccent }}
      >
        <div className="space-y-2">
          <div className="inline-block border-2 border-black bg-white text-black px-2.5 py-0.5 font-mono text-xs font-bold uppercase">
            READ-ONLY SQUAD · {squad.league.code} ({squad.league.season})
          </div>
          <h1 className="font-display text-3xl sm:text-4xl uppercase tracking-tight">
            {squad.name}
          </h1>
          <div className="font-mono text-xs font-bold tabular-nums">
            {squad.players.length} PLAYERS · {overseasCount} OVERSEAS
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="nb-btn bg-white text-black px-4 py-2.5 text-xs inline-flex items-center gap-2"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Link Copied' : 'Copy Share Link'}</span>
          </button>
          <Link
            to={`/build/${squad.league.code}`}
            className="nb-btn bg-black text-white px-4 py-2.5 text-xs inline-flex items-center gap-2"
          >
            <span>Build Your Own</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Formation Grouped by Role */}
      <div className="space-y-6">
        {ROLES_ORDER.map((role) => {
          const group = squad.players.filter((p) => p.role === role);
          if (group.length === 0) return null;
          const meta = ROLE_META[role];

          return (
            <section key={role} className="nb-card bg-white overflow-hidden">
              <div
                className="border-b-[3px] border-black px-5 py-3 flex items-center justify-between"
                style={{ backgroundColor: meta.bg, color: meta.text }}
              >
                <h2 className="font-display text-base uppercase tracking-wide">
                  {meta.fullName}s ({group.length})
                </h2>
                <span className="font-mono text-xs font-bold uppercase">{role}</span>
              </div>

              <div className="p-3 sm:p-4 grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4 bg-[#F4F0E6]">
                {group.map((player) => {
                  const isC = player.id === squad.captain_id;
                  const isVC = player.id === squad.vice_captain_id;
                  return (
                    <article
                      key={player.id}
                      className="nb-card-sm bg-white flex flex-col justify-between"
                    >
                      <div className="px-2.5 sm:px-3 pt-2 pb-2 sm:pb-2.5 flex-1 flex flex-col justify-end">
                        <div className="flex flex-col sm:flex-row sm:items-end gap-1.5 sm:gap-2.5">
                          <div className="self-center sm:self-end">
                            <PlayerAvatar
                              name={player.name}
                              imageUrl={player.image_url}
                              accentHex={player.team?.color_hex ?? '#FFE500'}
                              size="xl"
                              bare
                            />
                          </div>
                          <div className="min-w-0 w-full sm:flex-1 space-y-1 sm:self-center pb-1 sm:pb-1.5">
                            <Link
                              to={`/players/${player.id}`}
                              className="block font-display text-xs sm:text-[15px] leading-tight text-black hover:underline truncate"
                            >
                              {player.name}
                            </Link>
                            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                              <RoleBadge role={player.role} size="sm" />
                              {player.is_overseas && (
                                <span className="inline-flex items-center gap-0.5 border-2 border-black bg-[#FFE500] text-black px-1 sm:px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase">
                                  <Globe className="w-2.5 h-2.5" />
                                  OS
                                </span>
                              )}
                              {isC && (
                                <span className="border-2 border-black bg-[#FFE500] text-black px-1 sm:px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase font-display tabular-nums">
                                  C · 2X
                                </span>
                              )}
                              {isVC && (
                                <span className="border-2 border-black bg-[#2F6BFF] text-white px-1 sm:px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold uppercase font-display tabular-nums">
                                  VC · 1.5X
                                </span>
                              )}
                              <span className="text-[11px] sm:text-xs font-bold text-black/80 truncate">
                                {player.nationality}
                              </span>
                            </div>
                            <div className="text-[10px] sm:text-[11px] font-bold text-black/70 truncate">
                              {formatPlayerStyle(player)}
                            </div>
                          </div>
                        </div>

                        <PlayerRoleStats player={player} />
                      </div>

                      <div className="border-t-[3px] border-black bg-[#F4F0E6] px-2 sm:px-3 py-2 flex items-center justify-between gap-1.5 sm:gap-2">
                        <Link
                          to={`/players/${player.id}`}
                          className="nb-btn-sm bg-[#FFE500] text-black px-2 sm:px-3 py-1.5 text-[10px] sm:text-xs"
                        >
                          Profile
                        </Link>
                        <button
                          type="button"
                          onClick={() => setStatsPlayer(player)}
                          aria-label={`View T20 stats for ${player.name}`}
                          className="nb-btn-sm bg-white text-black px-2 sm:px-3 py-1.5 text-[10px] sm:text-xs inline-flex items-center gap-1 sm:gap-1.5"
                        >
                          <BarChart3 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                          <span>Stats</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <PlayerStatsModal
        player={statsPlayer}
        onClose={() => setStatsPlayer(null)}
      />
    </main>
  );
}
