import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw, ShieldCheck, Trophy, Users } from 'lucide-react';
import { SetupBanner } from '../components/SetupBanner';
import { useLeagues } from '../hooks/useQueries';
import { getLeagueTheme, sanitizeUrl } from '../lib/constants';
import { isSupabaseConfigured } from '../lib/supabase';

export function HomePage() {
  const { data: leagues, isLoading, isError, error, refetch } = useLeagues(true);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
      {/* Hero Banner */}
      <section className="nb-card bg-white p-6 sm:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-5">
            <div className="inline-block border-[3px] border-black bg-[#FFE500] px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider">
              11–25 PLAYERS · MAX 8 OVERSEAS · CAPTAIN 2X · VC 1.5X
            </div>
            <h1 className="font-display text-2xl sm:text-4xl lg:text-[2.65rem] uppercase tracking-tight leading-[1.08] text-black [text-wrap:balance]">
              BUILD YOUR ULTIMATE T20 LEAGUE XI
            </h1>
            <p className="text-base sm:text-lg font-medium text-black/85 max-w-2xl leading-relaxed">
              Draft across IPL, BBL, SA20, and MLC with live role quotas, overseas
              limits, T20 career stats, and shareable matchday squads.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#leagues"
                className="nb-btn bg-[#FFE500] text-black px-6 py-3.5 text-sm inline-flex items-center gap-2 whitespace-nowrap"
              >
                <span>Pick a League</span>
                <ArrowRight className="w-4 h-4" strokeWidth={3} />
              </a>
              <Link
                to="/my-squads"
                className="nb-btn bg-[#B6FF3B] text-black px-6 py-3.5 text-sm inline-flex items-center gap-2 whitespace-nowrap"
              >
                <span>My Saved Squads</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 grid grid-cols-2 gap-3 sm:gap-4">
            <div className="border-[3px] border-black bg-[#FFE500] p-4 shadow-[4px_4px_0px_#000]">
              <div className="text-xs font-bold uppercase">Squad Size</div>
              <div className="font-display text-3xl tabular-nums mt-1">25</div>
              <div className="text-xs font-bold mt-1">Max Squad Players</div>
            </div>
            <div className="border-[3px] border-black bg-[#FF3EA5] text-black p-4 shadow-[4px_4px_0px_#000]">
              <div className="text-xs font-bold uppercase">Overseas</div>
              <div className="font-display text-3xl tabular-nums mt-1">08</div>
              <div className="text-xs font-bold mt-1">Max Imports</div>
            </div>
            <div className="border-[3px] border-black bg-[#2F6BFF] text-white p-4 shadow-[4px_4px_0px_#000]">
              <div className="text-xs font-bold uppercase">Captain</div>
              <div className="font-display text-3xl tabular-nums mt-1">2.0X</div>
              <div className="text-xs font-bold mt-1">Points Multiplier</div>
            </div>
            <div className="border-[3px] border-black bg-[#B6FF3B] text-black p-4 shadow-[4px_4px_0px_#000]">
              <div className="text-xs font-bold uppercase">Vice-Captain</div>
              <div className="font-display text-3xl tabular-nums mt-1">1.5X</div>
              <div className="text-xs font-bold mt-1">Points Multiplier</div>
            </div>
          </div>
        </div>
      </section>

      {!isSupabaseConfigured && <SetupBanner />}

      {/* Leagues Grid */}
      <section id="leagues" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-[3px] border-black pb-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl uppercase tracking-tight">
              Select Active League
            </h2>
            <p className="text-sm font-medium text-black/75 mt-1">
              Choose a tournament to open its live player pool and squad builder.
            </p>
          </div>
          {isSupabaseConfigured && (
            <div className="font-mono text-xs font-bold uppercase bg-white border-[3px] border-black px-3 py-1.5 shadow-[3px_3px_0px_#000] tabular-nums">
              {leagues ? `${leagues.length} ACTIVE LEAGUES` : 'LOADING...'}
            </div>
          )}
        </div>

        {isSupabaseConfigured && isLoading && (
          <div className="grid grid-cols-2 gap-3 sm:gap-6">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="nb-card bg-white p-4 sm:p-6 h-52 sm:h-64 animate-pulse flex flex-col justify-between"
              >
                <div className="h-6 sm:h-8 w-16 sm:w-24 bg-black/15" />
                <div className="h-8 sm:h-10 w-3/4 bg-black/15" />
                <div className="h-10 sm:h-12 w-full bg-black/15" />
              </div>
            ))}
          </div>
        )}

        {isSupabaseConfigured && isError && (
          <div className="nb-card bg-[#FF3EA5] p-6 space-y-4">
            <h3 className="font-display text-xl uppercase text-black">
              Could Not Load Leagues
            </h3>
            <p className="font-mono text-xs font-bold text-black">
              {error instanceof Error ? error.message : 'Unexpected database error'}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="nb-btn bg-white text-black px-4 py-2 text-xs inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {isSupabaseConfigured && !isLoading && !isError && leagues && leagues.length === 0 && (
          <div className="nb-card bg-white p-8 text-center space-y-3">
            <Trophy className="w-10 h-10 mx-auto" />
            <h3 className="font-display text-xl uppercase">No Active Leagues Found</h3>
            <p className="text-sm font-medium text-black/75 max-w-md mx-auto">
              Run <code className="font-mono bg-[#FFE500] px-1">supabase/seed.sql</code>{' '}
              or add leagues in the Admin Panel to populate IPL, BBL, SA20, and MLC.
            </p>
          </div>
        )}

        {isSupabaseConfigured && !isLoading && !isError && leagues && leagues.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:gap-6">
            {leagues.map((league) => {
              const theme = getLeagueTheme(league.code);
              const logoUrl = sanitizeUrl(league.logo_url);
              return (
                <article
                  key={league.id}
                  className="nb-card flex flex-col justify-between overflow-hidden"
                  style={{ backgroundColor: theme.accent, color: theme.textOnAccent }}
                >
                  <div className="p-3 sm:p-7 space-y-3 sm:space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-4">
                      <div className="inline-flex items-center gap-2 sm:gap-3 min-w-0">
                        {logoUrl ? (
                          <img
                            src={logoUrl}
                            alt={league.name}
                            referrerPolicy="no-referrer"
                            className="w-9 h-9 sm:w-12 sm:h-12 object-cover border-[3px] border-black bg-white shrink-0"
                          />
                        ) : (
                          <div className="px-2 sm:px-3 py-1 sm:py-1.5 bg-black text-white font-display text-sm sm:text-lg uppercase tracking-wider shrink-0">
                            {league.code}
                          </div>
                        )}
                        <div className="text-[10px] sm:text-xs font-bold uppercase tracking-wider truncate">
                          {league.country} · {league.season}
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-display text-base sm:text-3xl uppercase tracking-tight leading-tight">
                        {league.name}
                      </h3>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:gap-3">
                      <div className="bg-white text-black border-2 sm:border-[3px] border-black p-2 sm:p-3 shadow-[2px_2px_0px_#000] sm:shadow-[3px_3px_0px_#000]">
                        <div className="flex items-center gap-1 text-[9px] sm:text-[11px] font-bold uppercase truncate">
                          <ShieldCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                          <span className="truncate">Clubs</span>
                        </div>
                        <div className="font-display text-lg sm:text-2xl tabular-nums mt-0.5">
                          {league.team_count}
                        </div>
                      </div>

                      <div className="bg-white text-black border-2 sm:border-[3px] border-black p-2 sm:p-3 shadow-[2px_2px_0px_#000] sm:shadow-[3px_3px_0px_#000]">
                        <div className="flex items-center gap-1 text-[9px] sm:text-[11px] font-bold uppercase truncate">
                          <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                          <span className="truncate">Players</span>
                        </div>
                        <div className="font-display text-lg sm:text-2xl tabular-nums mt-0.5">
                          {league.player_count}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="border-t-[3px] border-black bg-white p-2.5 sm:p-4 flex items-center justify-between gap-2 sm:gap-4">
                    <span className="hidden sm:inline text-xs font-bold uppercase text-black">
                      RULES: 11–25 PLAYERS · MAX 8 OS · C 2X · VC 1.5X
                    </span>
                    <Link
                      to={`/build/${league.code}`}
                      className="nb-btn-sm bg-black text-white w-full sm:w-auto px-3 sm:px-5 py-2 sm:py-2.5 text-[11px] sm:text-xs inline-flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0"
                    >
                      <span>Build Squad</span>
                      <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
