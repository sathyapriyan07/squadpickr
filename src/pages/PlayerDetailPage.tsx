import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Globe, Shield, Trophy } from 'lucide-react';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { RoleBadge } from '../components/RoleBadge';
import { SetupBanner } from '../components/SetupBanner';
import { usePlayerById } from '../hooks/useQueries';
import { ROLE_META, sanitizeUrl } from '../lib/constants';
import { isSupabaseConfigured } from '../lib/supabase';

export function PlayerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: player, isLoading, isError, error } = usePlayerById(id);

  if (!isSupabaseConfigured) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <SetupBanner />
      </main>
    );
  }

  if (isLoading) {
    return (
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="h-8 w-40 bg-black/15 animate-pulse" />
        <div className="nb-card bg-white h-56 animate-pulse" />
        <div className="nb-card bg-white h-64 animate-pulse" />
      </main>
    );
  }

  if (isError || !player) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="nb-card bg-[#FF3EA5] p-8 space-y-4">
          <h1 className="font-display text-2xl uppercase">Player Not Found</h1>
          <p className="text-sm font-bold">
            {isError && error instanceof Error
              ? error.message
              : 'This player record does not exist or could not be loaded.'}
          </p>
          <Link to="/players" className="inline-block nb-btn bg-white px-5 py-2.5 text-xs">
            Back to Players
          </Link>
        </div>
      </main>
    );
  }

  const teamLogo = sanitizeUrl(player.team?.logo_url);
  const photoUrl = sanitizeUrl(player.image_url);
  const roleMeta = ROLE_META[player.role];
  const builderLeagueCode = player.league?.code ?? 'IPL';

  const battingStats = [
    { label: 'Innings', value: player.t20_innings },
    { label: 'Runs', value: player.t20_runs, accent: '#FFE500' },
    { label: 'Not Outs', value: player.t20_not_outs },
    { label: 'Highest Score', value: player.t20_highest || '0' },
    { label: 'Batting Avg', value: player.t20_avg.toFixed(2) },
    { label: 'Strike Rate', value: player.t20_strike_rate.toFixed(2), accent: '#B6FF3B' },
    { label: '50s', value: player.t20_50s },
    { label: '100s', value: player.t20_100s },
    { label: '4s', value: player.t20_4s },
    { label: '6s', value: player.t20_6s },
  ];

  const bowlingStats = [
    { label: 'Matches', value: player.t20_matches },
    { label: 'Wickets', value: player.t20_wickets, accent: '#FF3EA5' },
    { label: 'Economy', value: player.t20_economy.toFixed(2) },
    { label: 'Bowling Avg', value: player.t20_bowling_avg.toFixed(2) },
  ];

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Top Action Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/players"
          className="nb-btn-sm bg-white px-4 py-2 text-xs inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Players</span>
        </Link>

        <Link
          to={`/build/${builderLeagueCode}`}
          className="nb-btn-sm bg-[#FFE500] text-black px-4 py-2 text-xs inline-flex items-center gap-2"
        >
          <span>Draft in Squad Builder</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Player Hero Card */}
      <section className="nb-card bg-white overflow-hidden">
        <div
          className="border-b-[3px] border-black px-5 py-3 flex flex-wrap items-center justify-between gap-3"
          style={{ backgroundColor: player.team?.color_hex ?? '#FFE500' }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <RoleBadge role={player.role} />
            <span className="inline-flex items-center gap-1.5 border-2 border-black bg-white text-black px-2.5 py-0.5 font-mono text-xs font-bold uppercase">
              {teamLogo ? (
                <img
                  src={teamLogo}
                  alt={player.team?.name ?? 'Club'}
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 object-cover border border-black"
                />
              ) : (
                <Shield className="w-3.5 h-3.5" />
              )}
              <span>
                {player.team ? `${player.team.short_code} — ${player.team.name}` : 'Free Agent'}
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 border-2 border-black bg-white text-black px-2.5 py-0.5 font-mono text-xs font-bold uppercase">
              <Trophy className="w-3.5 h-3.5" />
              <span>{player.league ? player.league.code : 'ALL LEAGUES'}</span>
            </span>
            {player.is_overseas ? (
              <span className="inline-flex items-center gap-1 border-2 border-black bg-black text-white px-2.5 py-0.5 font-mono text-xs font-bold uppercase">
                <Globe className="w-3.5 h-3.5" />
                <span>OVERSEAS</span>
              </span>
            ) : (
              <span className="border-2 border-black bg-[#B6FF3B] text-black px-2.5 py-0.5 font-mono text-xs font-bold uppercase">
                DOMESTIC
              </span>
            )}
          </div>
        </div>

        <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end gap-6">
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={player.name}
              referrerPolicy="no-referrer"
              className="w-28 h-28 sm:w-32 sm:h-32 shrink-0 object-contain object-bottom select-none"
            />
          ) : (
            <div className="shrink-0">
              <PlayerAvatar
                name={player.name}
                imageUrl={null}
                accentHex={player.team?.color_hex ?? '#FFE500'}
                size="lg"
              />
            </div>
          )}

          <div className="flex-1 min-w-0 space-y-4">
            <div>
              <div className="font-mono text-xs font-bold uppercase text-black/70">
                {roleMeta.fullName} · {player.nationality}
              </div>
              <h1 className="font-display text-2xl sm:text-4xl uppercase tracking-tight text-black mt-1">
                {player.name}
              </h1>
            </div>

            <div
              className={`grid grid-cols-1 ${
                player.role === 'WK' || player.role === 'BAT' ? '' : 'sm:grid-cols-2'
              } gap-3`}
            >
              <div className="border-[3px] border-black bg-[#F4F0E6] p-3">
                <div className="font-mono text-[11px] font-bold uppercase text-black/70">
                  Batting Style
                </div>
                <div className="text-sm sm:text-base font-bold mt-0.5">
                  {player.batting_style || 'Not specified'}
                </div>
              </div>

              {player.role !== 'WK' && player.role !== 'BAT' && (
                <div className="border-[3px] border-black bg-[#F4F0E6] p-3">
                  <div className="font-mono text-[11px] font-bold uppercase text-black/70">
                    Bowling Style
                  </div>
                  <div className="text-sm sm:text-base font-bold mt-0.5">
                    {player.bowling_style || 'Not specified'}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Headline T20 KPI Strip */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="nb-card bg-white p-4">
          <div className="font-mono text-xs font-bold uppercase text-black/75">Matches</div>
          <div className="font-mono text-3xl font-bold tabular-nums mt-1">
            {player.t20_matches}
          </div>
        </div>
        <div className="nb-card bg-[#FFE500] p-4">
          <div className="font-mono text-xs font-bold uppercase text-black/80">Total Runs</div>
          <div className="font-mono text-3xl font-bold tabular-nums mt-1">
            {player.t20_runs}
          </div>
        </div>
        <div className="nb-card bg-[#FF3EA5] p-4">
          <div className="font-mono text-xs font-bold uppercase text-black/80">Wickets</div>
          <div className="font-mono text-3xl font-bold tabular-nums mt-1">
            {player.t20_wickets}
          </div>
        </div>
        <div className="nb-card bg-[#B6FF3B] p-4">
          <div className="font-mono text-xs font-bold uppercase text-black/80">Strike Rate</div>
          <div className="font-mono text-3xl font-bold tabular-nums mt-1">
            {player.t20_strike_rate.toFixed(2)}
          </div>
        </div>
      </section>

      {/* Full T20 Career Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 nb-card bg-white p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg uppercase border-b-[3px] border-black pb-2">
            T20 Batting Career
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {battingStats.map((stat) => (
              <div
                key={stat.label}
                className="border-[3px] border-black p-3"
                style={{ backgroundColor: stat.accent ?? '#F4F0E6' }}
              >
                <div className="font-mono text-[10px] font-bold uppercase text-black/75">
                  {stat.label}
                </div>
                <div className="font-mono text-xl font-bold tabular-nums mt-1">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-4 nb-card bg-white p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg uppercase border-b-[3px] border-black pb-2">
            T20 Bowling Career
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {bowlingStats.map((stat) => (
              <div
                key={stat.label}
                className="border-[3px] border-black p-3"
                style={{ backgroundColor: stat.accent ?? '#F4F0E6' }}
              >
                <div className="font-mono text-[10px] font-bold uppercase text-black/75">
                  {stat.label}
                </div>
                <div className="font-mono text-xl font-bold tabular-nums mt-1">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
