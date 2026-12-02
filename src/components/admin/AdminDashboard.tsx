import { useAdminSquadCount, useLeagues, usePlayers, useTeams } from '../../hooks/useQueries';
import { getLeagueTheme, ROLE_META, ROLES_ORDER } from '../../lib/constants';

export function AdminDashboard() {
  const { data: leagues = [], isLoading: lLoading } = useLeagues(false);
  const { data: teams = [], isLoading: tLoading } = useTeams(undefined, false);
  const { data: players = [], isLoading: pLoading } = usePlayers(undefined, false);
  const { data: totalSquads = 0 } = useAdminSquadCount(true);

  const loading = lLoading || tLoading || pLoading;

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="nb-card bg-white h-28 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="nb-card bg-[#FFE500] p-4">
          <div className="font-mono text-xs font-bold uppercase">Total Leagues</div>
          <div className="font-mono text-3xl font-bold tabular-nums mt-1">
            {leagues.length}
          </div>
          <div className="font-mono text-[11px] font-bold mt-1">
            {leagues.filter((l) => l.is_active).length} ACTIVE
          </div>
        </div>

        <div className="nb-card bg-[#2F6BFF] text-white p-4">
          <div className="font-mono text-xs font-bold uppercase">Total Teams</div>
          <div className="font-mono text-3xl font-bold tabular-nums mt-1">
            {teams.length}
          </div>
          <div className="font-mono text-[11px] font-bold mt-1">
            {teams.filter((t) => t.is_active).length} ACTIVE
          </div>
        </div>

        <div className="nb-card bg-[#B6FF3B] p-4">
          <div className="font-mono text-xs font-bold uppercase">Total Players</div>
          <div className="font-mono text-3xl font-bold tabular-nums mt-1">
            {players.length}
          </div>
          <div className="font-mono text-[11px] font-bold mt-1">
            {players.filter((p) => p.is_active).length} ACTIVE
          </div>
        </div>

        <div className="nb-card bg-[#FF3EA5] p-4">
          <div className="font-mono text-xs font-bold uppercase">Saved Squads</div>
          <div className="font-mono text-3xl font-bold tabular-nums mt-1">
            {totalSquads}
          </div>
          <div className="font-mono text-[11px] font-bold mt-1">USER LINEUPS</div>
        </div>
      </div>

      {/* Counts Per League */}
      <section className="nb-card bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-black pb-2">
          <h2 className="font-display text-lg uppercase">
            Counts Per League
          </h2>
          <span className="font-mono text-xs font-bold uppercase bg-[#FFE500] border-2 border-black px-2.5 py-1">
            GLOBAL / UNASSIGNED PLAYERS: {players.filter((p) => !p.league_id).length} · ALL ACTIVE PLAYERS AVAILABLE IN EVERY LEAGUE
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {leagues.map((league) => {
            const theme = getLeagueTheme(league.code);
            const leaguePlayers = players.filter((p) => p.league_id === league.id);
            const overseasCount = leaguePlayers.filter((p) => p.is_overseas).length;
            return (
              <div
                key={league.id}
                className="border-[3px] border-black p-4 flex items-center justify-between gap-4"
                style={{ backgroundColor: theme.accent, color: theme.textOnAccent }}
              >
                <div>
                  <div className="font-display text-xl uppercase">{league.code}</div>
                  <div className="text-xs font-bold">{league.name}</div>
                </div>
                <div className="flex items-center gap-3 font-mono text-xs font-bold tabular-nums">
                  <div className="bg-white text-black border-2 border-black px-2.5 py-1.5 text-center">
                    <div>TEAMS</div>
                    <div className="text-base">{league.team_count}</div>
                  </div>
                  <div className="bg-white text-black border-2 border-black px-2.5 py-1.5 text-center">
                    <div>PLAYERS</div>
                    <div className="text-base">{league.player_count}</div>
                  </div>
                  <div className="bg-white text-black border-2 border-black px-2.5 py-1.5 text-center">
                    <div>OS</div>
                    <div className="text-base">{overseasCount}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Players Per Role */}
      <section className="nb-card bg-white p-5 space-y-4">
        <h2 className="font-display text-lg uppercase border-b-[3px] border-black pb-2">
          Players Per Role
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {ROLES_ORDER.map((role) => {
            const meta = ROLE_META[role];
            const rolePlayers = players.filter((p) => p.role === role);
            const activeRolePlayers = rolePlayers.filter((p) => p.is_active).length;
            return (
              <div
                key={role}
                className="border-[3px] border-black p-4 space-y-1"
                style={{ backgroundColor: meta.bg, color: meta.text }}
              >
                <div className="font-mono text-xs font-bold uppercase">
                  {meta.fullName} ({meta.label})
                </div>
                <div className="font-mono text-3xl font-bold tabular-nums">
                  {rolePlayers.length}
                </div>
                <div className="font-mono text-[11px] font-bold">
                  {activeRolePlayers} ACTIVE
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
