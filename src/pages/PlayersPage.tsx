import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownUp, ArrowRight, Globe, RefreshCw, Search, Users } from 'lucide-react';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { formatPlayerStyle, PlayerRoleStats } from '../components/PlayerRoleStats';
import { RoleBadge } from '../components/RoleBadge';
import { SetupBanner } from '../components/SetupBanner';
import { useLeagues, usePlayers, useTeams } from '../hooks/useQueries';
import { ROLES_ORDER } from '../lib/constants';
import { isSupabaseConfigured } from '../lib/supabase';
import type { PlayerRole } from '../types/database';

type SortOption =
  | 'NAME_ASC'
  | 'RUNS_DESC'
  | 'WICKETS_DESC'
  | 'MATCHES_DESC'
  | 'SR_DESC';
type OverseasFilter = 'ALL' | 'DOMESTIC' | 'OVERSEAS';

export function PlayersPage() {
  const { data: leagues = [] } = useLeagues(true);
  const { data: teams = [] } = useTeams(undefined, true);
  const {
    data: players = [],
    isLoading,
    isError,
    error,
    refetch,
  } = usePlayers(undefined, true);

  const [search, setSearch] = useState('');
  const [leagueFilter, setLeagueFilter] = useState('ALL');
  const [teamFilter, setTeamFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState<PlayerRole | 'ALL'>('ALL');
  const [overseasFilter, setOverseasFilter] = useState<OverseasFilter>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('NAME_ASC');

  const teamsInLeague = useMemo(() => {
    if (leagueFilter === 'ALL' || leagueFilter === 'NONE') return teams;
    return teams.filter((t) => t.league_id === leagueFilter);
  }, [teams, leagueFilter]);

  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = players.filter((p) => {
      if (leagueFilter === 'NONE' && p.league_id !== null) return false;
      if (leagueFilter !== 'ALL' && leagueFilter !== 'NONE' && p.league_id !== leagueFilter) {
        return false;
      }
      if (teamFilter === 'UNASSIGNED' && p.team_id !== null) return false;
      if (teamFilter !== 'ALL' && teamFilter !== 'UNASSIGNED' && p.team_id !== teamFilter) {
        return false;
      }
      if (roleFilter !== 'ALL' && p.role !== roleFilter) return false;
      if (overseasFilter === 'OVERSEAS' && !p.is_overseas) return false;
      if (overseasFilter === 'DOMESTIC' && p.is_overseas) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.nationality.toLowerCase().includes(q) &&
        !(p.team?.short_code ?? '').toLowerCase().includes(q) &&
        !(p.team?.name ?? '').toLowerCase().includes(q) &&
        !(p.batting_style ?? '').toLowerCase().includes(q) &&
        !(p.bowling_style ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'RUNS_DESC') return b.t20_runs - a.t20_runs || a.name.localeCompare(b.name);
      if (sortBy === 'WICKETS_DESC') {
        return b.t20_wickets - a.t20_wickets || a.name.localeCompare(b.name);
      }
      if (sortBy === 'MATCHES_DESC') {
        return b.t20_matches - a.t20_matches || a.name.localeCompare(b.name);
      }
      if (sortBy === 'SR_DESC') {
        return b.t20_strike_rate - a.t20_strike_rate || a.name.localeCompare(b.name);
      }
      return a.name.localeCompare(b.name);
    });
  }, [players, search, leagueFilter, teamFilter, roleFilter, overseasFilter, sortBy]);

  const clearFilters = () => {
    setSearch('');
    setLeagueFilter('ALL');
    setTeamFilter('ALL');
    setRoleFilter('ALL');
    setOverseasFilter('ALL');
    setSortBy('NAME_ASC');
  };

  if (!isSupabaseConfigured) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <SetupBanner />
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Page Header */}
      <section className="nb-card bg-[#FFE500] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 border-2 border-black bg-white px-2.5 py-0.5 font-mono text-xs font-bold uppercase">
            <Users className="w-3.5 h-3.5" />
            <span>T20 PLAYER DATABASE</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl uppercase tracking-tight text-black">
            ALL PLAYERS
          </h1>
          <p className="text-sm sm:text-base font-medium text-black/85 max-w-2xl">
            Scout batting and bowling styles, compare T20 career numbers, and open full player profiles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="border-[3px] border-black bg-white px-4 py-2.5 font-mono text-xs font-bold uppercase tabular-nums shadow-[3px_3px_0px_#000]">
            {filteredPlayers.length} / {players.length} PLAYERS
          </div>
          <Link
            to="/build/IPL"
            className="nb-btn bg-black text-white px-5 py-2.5 text-xs inline-flex items-center gap-2 whitespace-nowrap"
          >
            <span>Open Builder</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Search, Filters & Sort */}
      <section className="nb-card bg-white p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-black" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, nationality, club, style..."
              aria-label="Search players"
              className="nb-input w-full pl-9 pr-3 py-2 text-sm font-medium"
            />
          </div>

          <div className="sm:col-span-2">
            <select
              value={leagueFilter}
              onChange={(e) => {
                setLeagueFilter(e.target.value);
                setTeamFilter('ALL');
              }}
              aria-label="Filter by league"
              className="nb-input w-full px-3 py-2 text-xs font-bold uppercase"
            >
              <option value="ALL">All Leagues</option>
              <option value="NONE">Global (No League)</option>
              {leagues.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.code}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <select
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              aria-label="Filter by team"
              className="nb-input w-full px-3 py-2 text-xs font-bold uppercase"
            >
              <option value="ALL">All Teams</option>
              <option value="UNASSIGNED">Free Agents</option>
              {teamsInLeague.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.short_code} — {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <div className="relative">
              <ArrowDownUp className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort players"
                className="nb-input w-full pl-8 pr-2 py-2 text-xs font-bold uppercase"
              >
                <option value="NAME_ASC">Name: A-Z</option>
                <option value="RUNS_DESC">T20 Runs: High-Low</option>
                <option value="WICKETS_DESC">T20 Wickets: High-Low</option>
                <option value="MATCHES_DESC">T20 Matches: High-Low</option>
                <option value="SR_DESC">Strike Rate: High-Low</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRoleFilter('ALL')}
              className={`nb-btn-sm px-3 py-1.5 text-xs ${
                roleFilter === 'ALL' ? 'bg-black text-white' : 'bg-[#F4F0E6] text-black'
              }`}
            >
              ALL ({players.length})
            </button>
            {ROLES_ORDER.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`nb-btn-sm px-3 py-1.5 text-xs ${
                  roleFilter === r ? 'bg-black text-white' : 'bg-white text-black'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {(['ALL', 'DOMESTIC', 'OVERSEAS'] as OverseasFilter[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setOverseasFilter(opt)}
                className={`nb-btn-sm px-2.5 py-1.5 text-[11px] ${
                  overseasFilter === opt
                    ? 'bg-[#FFE500] text-black'
                    : 'bg-white text-black'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Player Grid Cards */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="nb-card bg-white h-52 animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <div className="nb-card bg-[#FF3EA5] p-6 space-y-3">
          <h2 className="font-display text-lg uppercase">Could Not Load Players</h2>
          <p className="font-mono text-xs font-bold">
            {error instanceof Error ? error.message : 'Unexpected database error'}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="nb-btn-sm bg-white px-4 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : filteredPlayers.length === 0 ? (
        <div className="nb-card bg-white p-10 text-center space-y-3">
          <h2 className="font-display text-xl uppercase">No Matching Players</h2>
          <p className="text-sm font-medium text-black/75">
            Try adjusting your search, club, role, or overseas filters.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="nb-btn bg-[#FFE500] px-5 py-2.5 text-xs"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
          {filteredPlayers.map((player) => (
            <article
              key={player.id}
              className="nb-card bg-white flex flex-col justify-between"
            >
              <div className="flex flex-1 flex-col">
                <div className="aspect-[4/3] w-full overflow-hidden border-b-[3px] border-black">
                  <PlayerAvatar
                    name={player.name}
                    imageUrl={player.image_url}
                    accentHex={player.team?.color_hex ?? '#FFE500'}
                    size="card"
                    bare
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between gap-2 px-2.5 py-2 sm:px-3.5 sm:py-2.5">
                  <div className="min-h-[4.5rem] space-y-1">
                    <Link
                      to={`/players/${player.id}`}
                      className="block font-display text-[11px] sm:text-xs leading-tight text-black hover:underline truncate"
                    >
                      {player.name}
                    </Link>
                    <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                      <RoleBadge role={player.role} size="xs" />
                      {player.is_overseas && (
                        <span className="inline-flex items-center gap-0.5 border-2 border-black bg-[#FFE500] text-black px-0.5 sm:px-1 py-0.5 text-[8px] sm:text-[9px] font-bold uppercase">
                          <Globe className="w-2 h-2" />
                          OS
                        </span>
                      )}
                      <span className="text-[9px] sm:text-[10px] font-bold text-black/80 truncate">
                        {player.nationality}
                      </span>
                    </div>
                    <div className="text-[9px] sm:text-[10px] font-bold text-black/70 truncate">
                      {formatPlayerStyle(player)}
                    </div>
                  </div>

                  {/* Role-Based T20 Career Stats */}
                  <PlayerRoleStats
                    player={player}
                    compact
                    className="min-h-[92px] sm:min-h-12"
                  />
                </div>
              </div>

              {/* Card Footer */}
              <div className="border-t-[3px] border-black bg-[#F4F0E6] px-2.5 sm:px-3 py-1.5">
                <Link
                  to={`/players/${player.id}`}
                  className="nb-btn-sm bg-[#FFE500] text-black w-full px-2 sm:px-4 py-1.5 text-[9px] sm:text-[10px] inline-flex items-center justify-center gap-1 sm:gap-1.5"
                >
                  <span className="sm:hidden">View Details</span>
                  <span className="hidden sm:inline">View Player Details</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
