import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDownUp,
  BarChart3,
  Check,
  CheckCircle2,
  Crown,
  Globe,
  RotateCcw,
  Save,
  Search,
  Shield,
  X,
  XCircle,
} from 'lucide-react';
import { AuthModal } from '../components/AuthModal';
import { PlayerAvatar } from '../components/PlayerAvatar';
import { formatPlayerStyle, PlayerRoleStats } from '../components/PlayerRoleStats';
import { PlayerStatsModal } from '../components/PlayerStatsModal';
import { RoleBadge } from '../components/RoleBadge';
import { SetupBanner } from '../components/SetupBanner';
import { useAuth } from '../context/AuthContext';
import {
  useLeagueByCode,
  useLeagues,
  usePlayers,
  useSaveSquadMutation,
  useSquadById,
  useTeams,
} from '../hooks/useQueries';
import {
  getLeagueTheme,
  MAX_OVERSEAS,
  MAX_SQUAD_PLAYERS,
  ROLE_META,
  ROLES_ORDER,
  sanitizeUrl,
} from '../lib/constants';
import { isSupabaseConfigured } from '../lib/supabase';
import { squadSaveSchema, validateSquad } from '../lib/validation';
import type { Player, PlayerRole } from '../types/database';

type SortOption = 'NAME_ASC' | 'RUNS_DESC' | 'WICKETS_DESC' | 'MATCHES_DESC';
type OverseasFilter = 'ALL' | 'DOMESTIC' | 'OVERSEAS';

export function SquadBuilderPage() {
  const { leagueCode = 'IPL', squadId } = useParams<{
    leagueCode: string;
    squadId?: string;
  }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: allLeagues } = useLeagues(true);
  const {
    data: league,
    isLoading: leagueLoading,
    isError: leagueError,
  } = useLeagueByCode(leagueCode);
  const { data: teams = [] } = useTeams(undefined, true);
  const {
    data: players = [],
    isLoading: playersLoading,
    isError: playersError,
  } = usePlayers(undefined, true);

  const isEditMode = Boolean(squadId);
  const { data: existingSquad, isLoading: existingLoading } = useSquadById(
    squadId,
    isEditMode && Boolean(user)
  );

  const saveMutation = useSaveSquadMutation();

  // Selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [captainId, setCaptainId] = useState<string | null>(null);
  const [viceCaptainId, setViceCaptainId] = useState<string | null>(null);
  const [squadName, setSquadName] = useState('');
  const [hydratedSquadId, setHydratedSquadId] = useState<string | null>(null);

  // Filter & sort state
  const [search, setSearch] = useState('');
  const [teamFilter, setTeamFilter] = useState<string>('ALL');
  const [roleFilter, setRoleFilter] = useState<PlayerRole | 'ALL'>('ALL');
  const [overseasFilter, setOverseasFilter] = useState<OverseasFilter>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('NAME_ASC');

  // UI feedback state
  const [actionAlert, setActionAlert] = useState<string | null>(null);
  const [saveSuccessId, setSaveSuccessId] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [statsPlayer, setStatsPlayer] = useState<Player | null>(null);

  // Reset draft when switching leagues in create mode
  useEffect(() => {
    if (!isEditMode) {
      setSelectedIds([]);
      setCaptainId(null);
      setViceCaptainId(null);
      setSquadName('');
      setTeamFilter('ALL');
      setRoleFilter('ALL');
      setOverseasFilter('ALL');
      setSearch('');
      setActionAlert(null);
      setSaveSuccessId(null);
    }
  }, [leagueCode, isEditMode]);

  // Hydrate edit mode squad once loaded
  useEffect(() => {
    if (isEditMode && existingSquad && hydratedSquadId !== existingSquad.id) {
      setSelectedIds((existingSquad.players ?? []).map((p) => p.id));
      setCaptainId(existingSquad.captain_id);
      setViceCaptainId(existingSquad.vice_captain_id);
      setSquadName(existingSquad.name);
      setHydratedSquadId(existingSquad.id);
    }
  }, [isEditMode, existingSquad, hydratedSquadId]);

  const playerMap = useMemo(() => {
    const map = new Map<string, Player>();
    for (const p of players) map.set(p.id, p);
    // Include existing squad players in case an admin deactivated one later
    if (existingSquad?.players) {
      for (const p of existingSquad.players) {
        if (!map.has(p.id)) map.set(p.id, p);
      }
    }
    return map;
  }, [players, existingSquad]);

  const selectedPlayers = useMemo(() => {
    return selectedIds
      .map((id) => playerMap.get(id))
      .filter((p): p is Player => Boolean(p))
      .sort((a, b) => ROLES_ORDER.indexOf(a.role) - ROLES_ORDER.indexOf(b.role));
  }, [selectedIds, playerMap]);

  const validation = useMemo(
    () => validateSquad(selectedPlayers, captainId, viceCaptainId),
    [selectedPlayers, captainId, viceCaptainId]
  );

  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = players.filter((p) => {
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
        !(p.team?.short_code ?? '').toLowerCase().includes(q)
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
      return a.name.localeCompare(b.name);
    });
  }, [players, search, teamFilter, roleFilter, overseasFilter, sortBy]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const togglePlayer = (player: Player) => {
    setActionAlert(null);
    setSaveSuccessId(null);

    if (selectedSet.has(player.id)) {
      setSelectedIds((prev) => prev.filter((id) => id !== player.id));
      if (captainId === player.id) setCaptainId(null);
      if (viceCaptainId === player.id) setViceCaptainId(null);
      return;
    }

    if (selectedIds.length >= MAX_SQUAD_PLAYERS) {
      setActionAlert(
        `Squad is full (${MAX_SQUAD_PLAYERS}/${MAX_SQUAD_PLAYERS}). Remove a player before adding ${player.name}.`
      );
      return;
    }

    setSelectedIds((prev) => [...prev, player.id]);
  };

  const assignCaptain = (id: string) => {
    setActionAlert(null);
    if (viceCaptainId === id) {
      setViceCaptainId(captainId);
    }
    setCaptainId(id === captainId ? null : id);
  };

  const assignViceCaptain = (id: string) => {
    setActionAlert(null);
    if (captainId === id) {
      setCaptainId(viceCaptainId);
    }
    setViceCaptainId(id === viceCaptainId ? null : id);
  };

  const handleReset = () => {
    setSelectedIds([]);
    setCaptainId(null);
    setViceCaptainId(null);
    setActionAlert(null);
    setSaveSuccessId(null);
  };

  const handleSave = async () => {
    setActionAlert(null);
    setSaveSuccessId(null);

    if (!league) return;

    const nameParsed = squadSaveSchema.safeParse({ name: squadName });
    if (!nameParsed.success) {
      setActionAlert(nameParsed.error.issues[0]?.message ?? 'Enter a valid squad name');
      return;
    }

    if (!validation.isValid) {
      setActionAlert(validation.errors[0] ?? 'Complete all squad rules before saving.');
      return;
    }

    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    try {
      const savedId = await saveMutation.mutateAsync({
        squadId: isEditMode ? squadId : undefined,
        userId: user.id,
        leagueId: league.id,
        name: nameParsed.data.name,
        captainId: captainId as string,
        viceCaptainId: viceCaptainId as string,
        playerIds: selectedIds,
      });
      setSaveSuccessId(savedId);
    } catch (err) {
      setActionAlert(err instanceof Error ? err.message : 'Failed to save squad');
    }
  };

  if (!isSupabaseConfigured) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <SetupBanner />
      </main>
    );
  }

  const theme = getLeagueTheme(leagueCode);

  if (leagueLoading || (isEditMode && existingLoading)) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="nb-card bg-white p-6 h-28 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 nb-card bg-white h-96 animate-pulse" />
          <div className="lg:col-span-5 nb-card bg-white h-96 animate-pulse" />
        </div>
      </main>
    );
  }

  if (leagueError || !league) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="nb-card bg-[#FF3EA5] p-8 space-y-4">
          <h1 className="font-display text-2xl uppercase">League Not Found</h1>
          <p className="text-sm font-bold">
            No league matched code &ldquo;{leagueCode.toUpperCase()}&rdquo;.
          </p>
          <Link to="/" className="inline-block nb-btn bg-white px-5 py-2.5 text-xs">
            Back to Leagues
          </Link>
        </div>
      </main>
    );
  }

  const LivePanelContent = (
    <div className="space-y-5">
      {/* Squad Name & Save Header */}
      <div className="space-y-2">
        <label
          htmlFor="squad-name-input"
          className="block font-mono text-xs font-bold uppercase"
        >
          Squad Name
        </label>
        <input
          id="squad-name-input"
          type="text"
          value={squadName}
          onChange={(e) => setSquadName(e.target.value)}
          placeholder={`${league.code} MATCHDAY SQUAD`}
          maxLength={80}
          className="nb-input w-full px-3 py-2.5 text-sm font-bold"
        />
      </div>

      {/* Live Metrics */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="border-[3px] border-black bg-[#FFE500] p-3">
          <div className="text-[11px] font-bold uppercase">Players</div>
          <div className="font-display text-2xl font-bold tabular-nums">
            {validation.totalPlayers}
            <span className="text-sm text-black/60">/{MAX_SQUAD_PLAYERS}</span>
          </div>
        </div>

        <div
          className={`border-[3px] border-black p-3 ${
            validation.overseasCount > MAX_OVERSEAS ? 'bg-[#FF3EA5]' : 'bg-white'
          }`}
        >
          <div className="text-[11px] font-bold uppercase">Overseas</div>
          <div className="font-display text-2xl font-bold tabular-nums">
            {validation.overseasCount}
            <span className="text-sm text-black/60">/{MAX_OVERSEAS}</span>
          </div>
        </div>
      </div>

      {/* Role Counts */}
      <div className="grid grid-cols-4 gap-2">
        {ROLES_ORDER.map((role) => {
          const meta = ROLE_META[role];
          const count = validation.roleCounts[role];
          const ok = count >= meta.min && count <= meta.max;
          return (
            <div
              key={role}
              className="border-[3px] border-black p-2 text-center"
              style={{ backgroundColor: ok ? '#B6FF3B' : '#FFFFFF' }}
            >
              <div className="text-xs font-bold">{meta.label}</div>
              <div className="font-display text-lg font-bold tabular-nums">{count}</div>
              <div className="font-display text-[10px] font-bold tabular-nums text-black/75">
                {meta.min}-{meta.max}
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Rule Checklist */}
      <div className="border-[3px] border-black bg-[#F4F0E6] p-3 space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider border-b-2 border-black pb-1.5">
          Rule Checklist (
          <span className="font-display tabular-nums">
            {validation.rules.filter((r) => r.passed).length}/{validation.rules.length}
          </span>
          )
        </div>
        <ul className="space-y-1.5">
          {validation.rules.map((rule) => (
            <li
              key={rule.id}
              className={`flex items-start gap-2 border-2 border-black px-2.5 py-1.5 text-xs font-bold ${
                rule.passed ? 'bg-[#B6FF3B] text-black' : 'bg-[#FF3EA5] text-black'
              }`}
            >
              {rule.passed ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2.5} />
              ) : (
                <XCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2.5} />
              )}
              <div className="min-w-0">
                <span className="font-mono uppercase mr-1.5">
                  [{rule.passed ? 'PASS' : 'FAIL'}]
                </span>
                <span>{rule.message}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Selected Players + Captain / VC Picker */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm uppercase">
            Selected Squad &amp; Captains
          </h3>
          {selectedPlayers.length > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="nb-btn-sm bg-white px-2.5 py-1 text-[11px] inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {selectedPlayers.length === 0 ? (
          <div className="border-[3px] border-dashed border-black bg-white p-5 text-center text-xs font-bold text-black/70">
            Click players from the pool to build your squad (max {MAX_SQUAD_PLAYERS} players).
          </div>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {selectedPlayers.map((p) => {
              const isC = captainId === p.id;
              const isVC = viceCaptainId === p.id;
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 border-[3px] border-black bg-white p-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <RoleBadge role={p.role} size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{p.name}</div>
                      <div className="font-mono text-[11px] text-black/75">
                        {p.team?.short_code ?? 'FREE'}
                        {p.is_overseas ? ' · OS' : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => assignCaptain(p.id)}
                      title="Set Captain (2x points)"
                      className={`nb-btn-sm px-2 py-1 font-mono text-[11px] ${
                        isC ? 'bg-[#FFE500] text-black' : 'bg-white text-black'
                      }`}
                    >
                      C
                    </button>
                    <button
                      type="button"
                      onClick={() => assignViceCaptain(p.id)}
                      title="Set Vice-Captain (1.5x points)"
                      className={`nb-btn-sm px-2 py-1 font-mono text-[11px] ${
                        isVC ? 'bg-[#2F6BFF] text-white' : 'bg-white text-black'
                      }`}
                    >
                      VC
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePlayer(p)}
                      aria-label={`Remove ${p.name}`}
                      className="nb-btn-sm bg-[#FF3EA5] text-black p-1"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Feedback & Save Button */}
      {actionAlert && (
        <div className="border-[3px] border-black bg-[#FF3EA5] p-3 text-xs font-bold text-black flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{actionAlert}</span>
        </div>
      )}

      {saveSuccessId && (
        <div className="border-[3px] border-black bg-[#B6FF3B] p-3 space-y-2 text-xs font-bold text-black">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" strokeWidth={3} />
            <span>Squad saved to Supabase!</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to={`/squad/${saveSuccessId}`}
              className="nb-btn-sm bg-white px-3 py-1.5 text-[11px]"
            >
              View Share Link
            </Link>
            <Link
              to="/my-squads"
              className="nb-btn-sm bg-[#FFE500] px-3 py-1.5 text-[11px]"
            >
              Go to My Squads
            </Link>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleSave}
        disabled={saveMutation.isPending}
        className={`nb-btn w-full py-3.5 text-sm flex items-center justify-center gap-2 ${
          validation.isValid
            ? 'bg-[#B6FF3B] text-black'
            : 'bg-white text-black'
        }`}
      >
        <Save className="w-4 h-4" strokeWidth={2.5} />
        <span>
          {saveMutation.isPending
            ? 'Saving Squad...'
            : !user
            ? 'Sign In & Save Squad'
            : isEditMode
            ? 'Update Squad'
            : 'Save Squad'}
        </span>
      </button>
    </div>
  );

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 pb-24 lg:pb-10">
      {/* League Banner & Switcher */}
      <section
        className="nb-card p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
        style={{ backgroundColor: theme.accent, color: theme.textOnAccent }}
      >
        <div className="flex items-center gap-4">
          {sanitizeUrl(league.logo_url) && (
            <img
              src={sanitizeUrl(league.logo_url) as string}
              alt={league.name}
              referrerPolicy="no-referrer"
              className="w-14 h-14 object-cover border-[3px] border-black bg-white shrink-0"
            />
          )}
          <div className="space-y-1">
            <div className="font-mono text-xs font-bold uppercase tracking-wider">
              {isEditMode ? 'EDITING SAVED SQUAD' : 'SQUAD BUILDER'} · {league.country} · SEASON {league.season}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl uppercase tracking-tight">
              {league.code} — {league.name}
            </h1>
          </div>
        </div>

        {!isEditMode && allLeagues && allLeagues.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {allLeagues.map((l) => {
              const active = l.code.toUpperCase() === league.code.toUpperCase();
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => navigate(`/build/${l.code}`)}
                  className={`nb-btn-sm px-3 py-1.5 text-xs ${
                    active ? 'bg-black text-white' : 'bg-white text-black'
                  }`}
                >
                  {l.code}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Main 2-column Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Player Pool */}
        <section className="lg:col-span-7 space-y-4">
          {/* Search & Filters */}
          <div className="nb-card bg-white p-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6 relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-black" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search player, club, country..."
                  aria-label="Search players"
                  className="nb-input w-full pl-9 pr-3 py-2 text-sm font-medium"
                />
              </div>

              <div className="sm:col-span-3">
                <select
                  value={teamFilter}
                  onChange={(e) => setTeamFilter(e.target.value)}
                  aria-label="Filter by team"
                  className="nb-input w-full px-3 py-2 text-xs font-bold uppercase"
                >
                  <option value="ALL">All Teams</option>
                  <option value="UNASSIGNED">No Club / Free Agent</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.short_code} — {t.name}
                      {t.league?.code ? ` (${t.league.code})` : ''}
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
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Role Filter Tabs */}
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

              {/* Overseas Filter */}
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
          </div>

          {/* Pool Grid */}
          {playersLoading ? (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="nb-card-sm bg-white h-48 animate-pulse" />
              ))}
            </div>
          ) : playersError ? (
            <div className="nb-card bg-[#FF3EA5] p-6 text-sm font-bold">
              Failed to load players for {league.code}.
            </div>
          ) : filteredPlayers.length === 0 ? (
            <div className="nb-card bg-white p-8 text-center space-y-2">
              <p className="font-display text-lg uppercase">No Matching Players</p>
              <p className="text-xs font-medium text-black/75">
                Try clearing your search or role filters.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              {filteredPlayers.map((player) => {
                const isSelected = selectedSet.has(player.id);
                const isC = captainId === player.id;
                const isVC = viceCaptainId === player.id;
                return (
                  <article
                    key={player.id}
                    className={`nb-card-sm flex flex-col transition-colors ${
                      isSelected ? 'bg-[#B6FF3B]' : 'bg-white'
                    }`}
                  >
                    <div className="flex flex-col">
                      <div className="relative aspect-[4/3] w-full overflow-hidden border-b-[3px] border-black">
                        <PlayerAvatar
                          name={player.name}
                          imageUrl={player.image_url}
                          accentHex={player.team?.color_hex ?? '#FFE500'}
                          size="card"
                          bare
                        />
                        <div className="absolute right-2 top-2">
                          <RoleBadge role={player.role} size="xs" />
                        </div>
                      </div>

                      <div className="px-2.5 py-2 sm:px-3 sm:py-2.5">
                        <div className="space-y-1">
                          <Link
                            to={`/players/${player.id}`}
                            className="block font-display text-[11px] sm:text-xs leading-tight text-black hover:underline truncate"
                          >
                            {player.name}
                          </Link>
                          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                            {player.is_overseas && (
                              <span className="inline-flex items-center gap-0.5 border-2 border-black bg-[#FFE500] text-black px-0.5 sm:px-1 py-0.5 text-[8px] sm:text-[9px] font-bold uppercase">
                                <Globe className="w-2 h-2" />
                                OS
                              </span>
                            )}
                            {isC && (
                              <span className="border-2 border-black bg-[#FFE500] text-black px-0.5 sm:px-1 py-0.5 text-[8px] sm:text-[9px] font-bold uppercase font-display tabular-nums">
                                C · 2X
                              </span>
                            )}
                            {isVC && (
                              <span className="border-2 border-black bg-[#2F6BFF] text-white px-0.5 sm:px-1 py-0.5 text-[8px] sm:text-[9px] font-bold uppercase font-display tabular-nums">
                                VC · 1.5X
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
                        <div className="mt-1.5">
                          <PlayerRoleStats
                            player={player}
                            bgClass={isSelected ? 'bg-white' : 'bg-[#F4F0E6]'}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Card Footer Actions */}
                    <div
                      className={`border-t-[3px] border-black px-2 sm:px-3 py-2 flex items-center gap-1.5 sm:gap-2 ${
                        isSelected ? 'bg-white' : 'bg-[#F4F0E6]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setStatsPlayer(player)}
                        aria-label={`View T20 stats for ${player.name}`}
                        className="nb-btn-sm bg-white text-black px-2 sm:px-3 py-1.5 text-[9px] sm:text-[10px] inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap"
                      >
                        <BarChart3 className="w-3 h-3" />
                        <span>Stats</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => togglePlayer(player)}
                        className={`nb-btn-sm flex-1 px-2 sm:px-3 py-1.5 text-[9px] sm:text-[10px] text-center whitespace-nowrap ${
                          isSelected
                            ? 'bg-black text-white'
                            : 'bg-[#FFE500] text-black'
                        }`}
                      >
                        <span className="sm:hidden">{isSelected ? 'Remove' : '+ Add'}</span>
                        <span className="hidden sm:inline">
                          {isSelected ? 'Remove' : '+ Add to Squad'}
                        </span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Desktop Sticky Live Squad Panel */}
        <aside className="hidden lg:block lg:col-span-5 sticky top-20">
          <div className="nb-card bg-white p-5">
            <div className="flex items-center justify-between border-b-[3px] border-black pb-3 mb-4">
              <h2 className="font-display text-lg uppercase flex items-center gap-2">
                <Crown className="w-5 h-5" />
                <span>Live Squad Sheet</span>
              </h2>
              <span
                className={`border-2 border-black px-2 py-0.5 font-mono text-xs font-bold ${
                  validation.isValid ? 'bg-[#B6FF3B]' : 'bg-[#FFE500]'
                }`}
              >
                {validation.isValid ? 'READY' : 'DRAFTING'}
              </span>
            </div>
            {LivePanelContent}
          </div>
        </aside>
      </div>

      {/* Mobile Bottom Summary Bar (<=15% viewport height) */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t-[3px] border-black bg-[#FFE500] px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="font-mono text-xs font-bold tabular-nums">
          <span>
            {validation.totalPlayers}/{MAX_SQUAD_PLAYERS} PLAYERS
          </span>
          <span className="mx-2">·</span>
          <span>
            {validation.overseasCount}/{MAX_OVERSEAS} OS
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobilePanelOpen(true)}
          className="nb-btn-sm bg-black text-white px-4 py-2 text-xs whitespace-nowrap"
        >
          Squad Sheet ({validation.rules.filter((r) => r.passed).length}/{validation.rules.length})
        </button>
      </div>

      {/* Mobile Drawer for Live Squad Panel */}
      {mobilePanelOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/70 flex flex-col justify-end">
          <div className="bg-white border-t-[3px] border-black max-h-[88vh] overflow-y-auto p-5">
            <div className="flex items-center justify-between border-b-[3px] border-black pb-3 mb-4">
              <h2 className="font-display text-lg uppercase flex items-center gap-2">
                <Shield className="w-5 h-5" />
                <span>Live Squad Sheet</span>
              </h2>
              <button
                type="button"
                onClick={() => setMobilePanelOpen(false)}
                className="nb-btn-sm bg-[#F4F0E6] p-1.5"
                aria-label="Close squad sheet"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {LivePanelContent}
          </div>
        </div>
      )}

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        subtitle="Sign in to save your validated squad to Supabase."
      />

      <PlayerStatsModal
        player={statsPlayer}
        onClose={() => setStatsPlayer(null)}
      />
    </main>
  );
}
