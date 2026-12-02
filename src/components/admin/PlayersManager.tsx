import Papa from 'papaparse';
import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowUpDown,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  uploadPlayerImage,
  useBulkInsertPlayersMutation,
  useDeletePlayerMutation,
  useLeagues,
  usePlayers,
  useTeams,
  useTogglePlayerActiveMutation,
  useUpsertPlayerMutation,
} from '../../hooks/useQueries';
import {
  BATTING_STYLES,
  BOWLING_STYLES,
  ROLES_ORDER,
} from '../../lib/constants';
import { csvPlayerRowSchema, playerFormSchema } from '../../lib/validation';
import type { Player, PlayerRole, Team } from '../../types/database';
import { ConfirmDialog } from '../ConfirmDialog';
import { PlayerAvatar } from '../PlayerAvatar';
import { PlayerStatsModal } from '../PlayerStatsModal';
import { RoleBadge } from '../RoleBadge';

const PAGE_SIZE = 10;

interface CsvParsedPreview {
  validRows: Array<{
    league_id: string | null;
    team_id: string | null;
    name: string;
    role: PlayerRole;
    nationality: string;
    is_overseas: boolean;
    image_url: string | null;
    batting_style: string | null;
    bowling_style: string | null;
    t20_matches: number;
    t20_innings: number;
    t20_runs: number;
    t20_not_outs: number;
    t20_highest: string;
    t20_avg: number;
    t20_50s: number;
    t20_100s: number;
    t20_strike_rate: number;
    t20_4s: number;
    t20_6s: number;
    t20_wickets: number;
    t20_economy: number;
    t20_bowling_avg: number;
    is_active: boolean;
    label: string;
  }>;
  errors: string[];
}

export function PlayersManager() {
  const { data: leagues = [] } = useLeagues(false);
  const { data: teams = [] } = useTeams(undefined, false);
  const { data: players = [], isLoading, isError, error } = usePlayers(undefined, false);

  const upsertMutation = useUpsertPlayerMutation();
  const bulkInsertMutation = useBulkInsertPlayersMutation();
  const toggleActiveMutation = useTogglePlayerActiveMutation();
  const deleteMutation = useDeletePlayerMutation();

  // Table filters & sorting
  const [search, setSearch] = useState('');
  const [leagueFilter, setLeagueFilter] = useState('ALL');
  const [teamFilter, setTeamFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState<PlayerRole | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [sortField, setSortField] = useState<'name' | 'role'>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Player | null>(null);
  const [formLeagueId, setFormLeagueId] = useState('');
  const [formTeamId, setFormTeamId] = useState('');
  const [formName, setFormName] = useState('');
  const [formRole, setFormRole] = useState<PlayerRole>('BAT');
  const [formNationality, setFormNationality] = useState('');
  const [formOverseas, setFormOverseas] = useState(false);
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formBattingStyle, setFormBattingStyle] = useState<string>('');
  const [formBowlingStyle, setFormBowlingStyle] = useState<string>('');
  const [formMatches, setFormMatches] = useState('0');
  const [formInnings, setFormInnings] = useState('0');
  const [formRuns, setFormRuns] = useState('0');
  const [formNotOuts, setFormNotOuts] = useState('0');
  const [formHighest, setFormHighest] = useState('0');
  const [formAvg, setFormAvg] = useState('0');
  const [form50s, setForm50s] = useState('0');
  const [form100s, setForm100s] = useState('0');
  const [formStrikeRate, setFormStrikeRate] = useState('0');
  const [form4s, setForm4s] = useState('0');
  const [form6s, setForm6s] = useState('0');
  const [formWickets, setFormWickets] = useState('0');
  const [formEconomy, setFormEconomy] = useState('0');
  const [formBowlingAvg, setFormBowlingAvg] = useState('0');
  const [formActive, setFormActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // CSV Import modal state
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvRaw, setCsvRaw] = useState('');
  const [csvError, setCsvError] = useState<string | null>(null);
  const [csvSuccessMsg, setCsvSuccessMsg] = useState<string | null>(null);

  const [statsPlayer, setStatsPlayer] = useState<Player | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Player | null>(null);

  const teamsInFilterLeague = useMemo(() => {
    if (leagueFilter === 'ALL' || leagueFilter === 'NONE') return teams;
    return teams.filter((t) => t.league_id === leagueFilter);
  }, [teams, leagueFilter]);

  const teamsInFormLeague = useMemo(() => {
    if (!formLeagueId) return teams;
    return teams.filter((t) => t.league_id === formLeagueId);
  }, [teams, formLeagueId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return players
      .filter((p) => {
        if (leagueFilter === 'NONE' && p.league_id !== null) return false;
        if (leagueFilter !== 'ALL' && leagueFilter !== 'NONE' && p.league_id !== leagueFilter) {
          return false;
        }
        if (teamFilter === 'NONE' && p.team_id !== null) return false;
        if (teamFilter !== 'ALL' && teamFilter !== 'NONE' && p.team_id !== teamFilter) {
          return false;
        }
        if (roleFilter !== 'ALL' && p.role !== roleFilter) return false;
        if (statusFilter === 'ACTIVE' && !p.is_active) return false;
        if (statusFilter === 'INACTIVE' && p.is_active) return false;
        if (
          q &&
          !p.name.toLowerCase().includes(q) &&
          !p.nationality.toLowerCase().includes(q) &&
          !(p.team?.short_code ?? '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const dir = sortAsc ? 1 : -1;
        return a[sortField].localeCompare(b[sortField]) * dir;
      });
  }, [players, search, leagueFilter, teamFilter, roleFilter, statusFilter, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openCreate = () => {
    setEditing(null);
    setFormLeagueId('');
    setFormTeamId('');
    setFormName('');
    setFormRole('BAT');
    setFormNationality('');
    setFormOverseas(false);
    setFormImageUrl('');
    setFormBattingStyle('');
    setFormBowlingStyle('');
    setFormMatches('0');
    setFormInnings('0');
    setFormRuns('0');
    setFormNotOuts('0');
    setFormHighest('0');
    setFormAvg('0');
    setForm50s('0');
    setForm100s('0');
    setFormStrikeRate('0');
    setForm4s('0');
    setForm6s('0');
    setFormWickets('0');
    setFormEconomy('0');
    setFormBowlingAvg('0');
    setFormActive(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (player: Player) => {
    setEditing(player);
    setFormLeagueId(player.league_id ?? '');
    setFormTeamId(player.team_id ?? '');
    setFormName(player.name);
    setFormRole(player.role);
    setFormNationality(player.nationality);
    setFormOverseas(player.is_overseas);
    setFormImageUrl(player.image_url ?? '');
    setFormBattingStyle(player.batting_style ?? '');
    setFormBowlingStyle(player.bowling_style ?? '');
    setFormMatches(String(player.t20_matches ?? 0));
    setFormInnings(String(player.t20_innings ?? 0));
    setFormRuns(String(player.t20_runs ?? 0));
    setFormNotOuts(String(player.t20_not_outs ?? 0));
    setFormHighest(player.t20_highest || '0');
    setFormAvg(String(player.t20_avg ?? 0));
    setForm50s(String(player.t20_50s ?? 0));
    setForm100s(String(player.t20_100s ?? 0));
    setFormStrikeRate(String(player.t20_strike_rate ?? 0));
    setForm4s(String(player.t20_4s ?? 0));
    setForm6s(String(player.t20_6s ?? 0));
    setFormWickets(String(player.t20_wickets ?? 0));
    setFormEconomy(String(player.t20_economy ?? 0));
    setFormBowlingAvg(String(player.t20_bowling_avg ?? 0));
    setFormActive(player.is_active);
    setFormError(null);
    setModalOpen(true);
  };

  const handleLeagueChangeInModal = (nextLeagueId: string) => {
    setFormLeagueId(nextLeagueId);
    if (nextLeagueId && formTeamId) {
      const selectedTeam = teams.find((t) => t.id === formTeamId);
      if (selectedTeam && selectedTeam.league_id !== nextLeagueId) {
        setFormTeamId('');
      }
    }
  };

  const handleImageFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setUploadingImage(true);
    try {
      const publicUrl = await uploadPlayerImage(file);
      setFormImageUrl(publicUrl);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to upload image to Supabase Storage'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsed = playerFormSchema.safeParse({
      league_id: formLeagueId,
      team_id: formTeamId,
      name: formName,
      role: formRole,
      nationality: formNationality,
      is_overseas: formOverseas,
      image_url: formImageUrl || null,
      batting_style: formBattingStyle || null,
      bowling_style: formBowlingStyle || null,
      t20_matches: formMatches,
      t20_innings: formInnings,
      t20_runs: formRuns,
      t20_not_outs: formNotOuts,
      t20_highest: formHighest || '0',
      t20_avg: formAvg,
      t20_50s: form50s,
      t20_100s: form100s,
      t20_strike_rate: formStrikeRate,
      t20_4s: form4s,
      t20_6s: form6s,
      t20_wickets: formWickets,
      t20_economy: formEconomy,
      t20_bowling_avg: formBowlingAvg,
      is_active: formActive,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Invalid player details');
      return;
    }

    try {
      await upsertMutation.mutateAsync({
        id: editing?.id,
        ...parsed.data,
      });
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save player');
    }
  };

  const csvPreview: CsvParsedPreview = useMemo(() => {
    if (!csvRaw.trim()) return { validRows: [], errors: [] };

    const parsed = Papa.parse<Record<string, string>>(csvRaw.trim(), {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase(),
    });

    const leagueByCode = new Map(leagues.map((l) => [l.code.toUpperCase(), l]));
    const teamByLeagueAndCode = new Map<string, string>();
    const teamsByShortCode = new Map<string, Team[]>();
    for (const t of teams) {
      const code = t.short_code.toUpperCase();
      const list = teamsByShortCode.get(code) ?? [];
      list.push(t);
      teamsByShortCode.set(code, list);

      const league = leagues.find((l) => l.id === t.league_id);
      if (league) {
        teamByLeagueAndCode.set(`${league.code.toUpperCase()}::${code}`, t.id);
      }
    }

    const validRows: CsvParsedPreview['validRows'] = [];
    const errors: string[] = [];

    parsed.data.forEach((rawRow, idx) => {
      const rowNum = idx + 2;
      const res = csvPlayerRowSchema.safeParse(rawRow);
      if (!res.success) {
        errors.push(`Row ${rowNum}: ${res.error.issues[0]?.message ?? 'Invalid fields'}`);
        return;
      }

      let leagueId: string | null = null;
      if (res.data.league_code) {
        const league = leagueByCode.get(res.data.league_code);
        if (!league) {
          errors.push(`Row ${rowNum}: Unknown league_code "${res.data.league_code}"`);
          return;
        }
        leagueId = league.id;
      }

      let teamId: string | null = null;
      if (res.data.team_short_code) {
        if (res.data.league_code) {
          const matchedId = teamByLeagueAndCode.get(
            `${res.data.league_code}::${res.data.team_short_code}`
          );
          if (!matchedId) {
            errors.push(
              `Row ${rowNum}: Team "${res.data.team_short_code}" not found in ${res.data.league_code}`
            );
            return;
          }
          teamId = matchedId;
        } else {
          const matches = teamsByShortCode.get(res.data.team_short_code) ?? [];
          if (matches.length === 0) {
            errors.push(`Row ${rowNum}: Team "${res.data.team_short_code}" not found`);
            return;
          }
          if (matches.length > 1) {
            errors.push(
              `Row ${rowNum}: Team "${res.data.team_short_code}" exists in multiple leagues; specify league_code`
            );
            return;
          }
          teamId = matches[0].id;
        }
      }

      const tag = `${res.data.league_code || 'ALL'}/${res.data.team_short_code || 'FREE'}`;

      validRows.push({
        league_id: leagueId,
        team_id: teamId,
        name: res.data.name,
        role: res.data.role,
        nationality: res.data.nationality,
        is_overseas: res.data.is_overseas,
        image_url: res.data.image_url ?? null,
        batting_style: res.data.batting_style || null,
        bowling_style: res.data.bowling_style || null,
        t20_matches: res.data.t20_matches,
        t20_innings: res.data.t20_innings,
        t20_runs: res.data.t20_runs,
        t20_not_outs: res.data.t20_not_outs,
        t20_highest: res.data.t20_highest,
        t20_avg: res.data.t20_avg,
        t20_50s: res.data.t20_50s,
        t20_100s: res.data.t20_100s,
        t20_strike_rate: res.data.t20_strike_rate,
        t20_4s: res.data.t20_4s,
        t20_6s: res.data.t20_6s,
        t20_wickets: res.data.t20_wickets,
        t20_economy: res.data.t20_economy,
        t20_bowling_avg: res.data.t20_bowling_avg,
        is_active: res.data.is_active,
        label: `${res.data.name} (${tag} · ${res.data.role})`,
      });
    });

    return { validRows, errors };
  }, [csvRaw, leagues, teams]);

  const handleCsvFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvRaw(text);
    setCsvError(null);
    setCsvSuccessMsg(null);
  };

  const handleDownloadSampleCsv = () => {
    const sample = [
      'league_code,team_short_code,name,role,nationality,is_overseas,image_url,batting_style,bowling_style,t20_matches,t20_innings,t20_runs,t20_not_outs,t20_highest,t20_avg,t20_50s,t20_100s,t20_strike_rate,t20_4s,t20_6s,t20_wickets,t20_economy,t20_bowling_avg,is_active',
      'IPL,MI,Tilak Varma,BAT,India,false,,Left-Handed Bat,Right-Arm Offbreak,95,88,2840,15,120*,38.90,18,2,148.50,245,132,5,7.40,28.00,true',
      ',,Jos Buttler,WK,England,true,,Right-Handed Bat,Does Not Bowl,410,390,11850,48,124,34.65,82,8,145.20,1080,515,0,0,0,true',
    ].join('\n');
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sample-players.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvCommit = async () => {
    setCsvError(null);
    setCsvSuccessMsg(null);
    if (csvPreview.validRows.length === 0) {
      setCsvError('No valid player rows found to import.');
      return;
    }

    try {
      const payload = csvPreview.validRows.map(({ label: _label, ...rest }) => rest);
      const count = await bulkInsertMutation.mutateAsync(payload);
      setCsvSuccessMsg(`Imported ${count} player(s) into Supabase.`);
      setCsvRaw('');
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : 'Bulk import failed');
    }
  };

  const handleSort = (field: 'name' | 'role') => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="nb-card bg-white p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search player, nationality, club..."
                className="nb-input w-full pl-9 pr-3 py-2 text-xs font-medium"
              />
            </div>

            <select
              value={leagueFilter}
              onChange={(e) => {
                setLeagueFilter(e.target.value);
                setTeamFilter('ALL');
                setPage(1);
              }}
              className="nb-input px-3 py-2 text-xs font-bold uppercase"
            >
              <option value="ALL">All Leagues</option>
              <option value="NONE">No League (Global)</option>
              {leagues.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.code}
                </option>
              ))}
            </select>

            <select
              value={teamFilter}
              onChange={(e) => {
                setTeamFilter(e.target.value);
                setPage(1);
              }}
              className="nb-input px-3 py-2 text-xs font-bold uppercase"
            >
              <option value="ALL">All Teams</option>
              <option value="NONE">No Team</option>
              {teamsInFilterLeague.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.short_code}
                </option>
              ))}
            </select>

            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as PlayerRole | 'ALL');
                setPage(1);
              }}
              className="nb-input px-3 py-2 text-xs font-bold uppercase"
            >
              <option value="ALL">All Roles</option>
              {ROLES_ORDER.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE');
                setPage(1);
              }}
              className="nb-input px-3 py-2 text-xs font-bold uppercase"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCsvError(null);
                setCsvSuccessMsg(null);
                setCsvOpen(true);
              }}
              className="nb-btn bg-[#B6FF3B] text-black px-4 py-2 text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Bulk CSV Import</span>
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="nb-btn bg-[#FFE500] text-black px-4 py-2 text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" strokeWidth={3} />
              <span>Add Player</span>
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="nb-card bg-white h-72 animate-pulse" />
      ) : isError ? (
        <div className="nb-card bg-[#FF3EA5] p-4 text-xs font-bold">
          {error instanceof Error ? error.message : 'Failed to load players'}
        </div>
      ) : (
        <div className="nb-card bg-white overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-[3px] border-black bg-[#F4F0E6] font-mono text-xs uppercase">
                <th className="p-3">
                  <button
                    type="button"
                    onClick={() => handleSort('name')}
                    className="inline-flex items-center gap-1 font-bold"
                  >
                    Player <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="p-3">League / Club</th>
                <th className="p-3">
                  <button
                    type="button"
                    onClick={() => handleSort('role')}
                    className="inline-flex items-center gap-1 font-bold"
                  >
                    Role <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="p-3">Nationality</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-black text-xs font-medium">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center font-bold">
                    No players match your filters.
                  </td>
                </tr>
              ) : (
                rows.map((player) => (
                  <tr key={player.id} className="hover:bg-[#F4F0E6]/60">
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        <PlayerAvatar
                          name={player.name}
                          imageUrl={player.image_url}
                          accentHex={player.team?.color_hex ?? '#FFE500'}
                          size="sm"
                        />
                        <div>
                          <div className="font-bold">{player.name}</div>
                          {(player.batting_style || player.bowling_style) && (
                            <div className="text-[11px] text-black/70">
                              {[player.batting_style, player.bowling_style]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-3 font-mono font-bold">
                      {player.league?.code ?? 'ALL'} · {player.team?.short_code ?? 'FREE'}
                    </td>
                    <td className="p-3">
                      <RoleBadge role={player.role} size="sm" />
                    </td>
                    <td className="p-3">
                      <span>{player.nationality}</span>
                      {player.is_overseas && (
                        <span className="ml-1.5 border border-black bg-[#FFE500] px-1 font-mono text-[10px] font-bold">
                          OS
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() =>
                          toggleActiveMutation.mutate({
                            id: player.id,
                            is_active: !player.is_active,
                          })
                        }
                        className={`nb-btn-sm px-2.5 py-1 font-mono text-[11px] ${
                          player.is_active ? 'bg-[#B6FF3B]' : 'bg-[#FF3EA5]'
                        }`}
                      >
                        {player.is_active ? 'ACTIVE' : 'INACTIVE'}
                      </button>
                    </td>
                    <td className="p-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setStatsPlayer(player)}
                        className="nb-btn-sm bg-white px-2 py-1 text-[11px] inline-flex"
                      >
                        Stats
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(player)}
                        className="nb-btn-sm bg-[#FFE500] p-1.5 inline-flex"
                        aria-label={`Edit ${player.name}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(player)}
                        className="nb-btn-sm bg-[#FF3EA5] p-1.5 inline-flex"
                        aria-label={`Delete ${player.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <div className="border-t-[3px] border-black bg-[#F4F0E6] px-4 py-2.5 flex items-center justify-between font-mono text-xs font-bold">
            <span>
              PAGE {safePage} / {totalPages} ({filtered.length} TOTAL)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="nb-btn-sm bg-white px-3 py-1"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="nb-btn-sm bg-white px-3 py-1"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Player Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 overflow-y-auto">
          <div className="nb-card w-full max-w-2xl bg-[#F4F0E6] p-6 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b-[3px] border-black pb-3 mb-4">
              <h3 className="font-display text-lg uppercase">
                {editing ? `Edit Player (${editing.name})` : 'Create Player'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="nb-btn-sm bg-white p-1.5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase mb-1">
                    League (Optional)
                  </label>
                  <select
                    value={formLeagueId}
                    onChange={(e) => handleLeagueChangeInModal(e.target.value)}
                    className="nb-input w-full px-3 py-2 text-xs font-bold"
                  >
                    <option value="">No League — Global (Optional)</option>
                    {leagues.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.code} — {l.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase mb-1">
                    Team (Optional)
                  </label>
                  <select
                    value={formTeamId}
                    onChange={(e) => setFormTeamId(e.target.value)}
                    className="nb-input w-full px-3 py-2 text-xs font-bold"
                  >
                    <option value="">No Team (Optional)</option>
                    {teamsInFormLeague.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.short_code} — {t.name}
                        {!formLeagueId && t.league?.code ? ` (${t.league.code})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase mb-1">Player Name</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Jasprit Bumrah"
                  className="nb-input w-full px-3 py-2 text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase mb-1">Role</label>
                  <select
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as PlayerRole)}
                    className="nb-input w-full px-3 py-2 text-xs font-bold uppercase"
                  >
                    {ROLES_ORDER.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase mb-1">Nationality</label>
                  <input
                    type="text"
                    value={formNationality}
                    onChange={(e) => setFormNationality(e.target.value)}
                    placeholder="India"
                    className="nb-input w-full px-3 py-2 text-sm"
                    required
                  />
                </div>
              </div>

              {/* Batting & Bowling Style Dropdowns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase mb-1">
                    Batting Style
                  </label>
                  <select
                    value={formBattingStyle}
                    onChange={(e) => setFormBattingStyle(e.target.value)}
                    className="nb-input w-full px-3 py-2 text-xs font-bold"
                  >
                    <option value="">Select Batting Style</option>
                    {BATTING_STYLES.map((style) => (
                      <option key={style} value={style}>
                        {style}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase mb-1">
                    Bowling Style
                  </label>
                  <select
                    value={formBowlingStyle}
                    onChange={(e) => setFormBowlingStyle(e.target.value)}
                    className="nb-input w-full px-3 py-2 text-xs font-bold"
                  >
                    <option value="">Select Bowling Style</option>
                    {BOWLING_STYLES.map((style) => (
                      <option key={style} value={style}>
                        {style}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* T20 Career Stats */}
              <div className="border-[3px] border-black bg-white p-3.5 space-y-3">
                <div className="font-mono text-xs font-bold uppercase border-b-2 border-black pb-1.5">
                  T20 Career Stats
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase mb-1">
                      Matches
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formMatches}
                      onChange={(e) => setFormMatches(e.target.value)}
                      className="nb-input w-full px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase mb-1">
                      Innings
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formInnings}
                      onChange={(e) => setFormInnings(e.target.value)}
                      className="nb-input w-full px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase mb-1">
                      Runs
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formRuns}
                      onChange={(e) => setFormRuns(e.target.value)}
                      className="nb-input w-full px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase mb-1">
                      Not Outs
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formNotOuts}
                      onChange={(e) => setFormNotOuts(e.target.value)}
                      className="nb-input w-full px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase mb-1">
                      Highest
                    </label>
                    <input
                      type="text"
                      value={formHighest}
                      onChange={(e) => setFormHighest(e.target.value)}
                      placeholder="113*"
                      className="nb-input w-full px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase mb-1">
                      Avg
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formAvg}
                      onChange={(e) => setFormAvg(e.target.value)}
                      className="nb-input w-full px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase mb-1">
                      50s
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form50s}
                      onChange={(e) => setForm50s(e.target.value)}
                      className="nb-input w-full px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase mb-1">
                      100s
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form100s}
                      onChange={(e) => setForm100s(e.target.value)}
                      className="nb-input w-full px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase mb-1">
                      Strike Rate
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formStrikeRate}
                      onChange={(e) => setFormStrikeRate(e.target.value)}
                      className="nb-input w-full px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase mb-1">
                      4s
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form4s}
                      onChange={(e) => setForm4s(e.target.value)}
                      className="nb-input w-full px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase mb-1">
                      6s
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form6s}
                      onChange={(e) => setForm6s(e.target.value)}
                      className="nb-input w-full px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase mb-1">
                      Wickets
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formWickets}
                      onChange={(e) => setFormWickets(e.target.value)}
                      className="nb-input w-full px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase mb-1">
                      Economy
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formEconomy}
                      onChange={(e) => setFormEconomy(e.target.value)}
                      className="nb-input w-full px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] font-bold uppercase mb-1">
                      Bowling Avg
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={formBowlingAvg}
                      onChange={(e) => setFormBowlingAvg(e.target.value)}
                      className="nb-input w-full px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Supabase Storage Image Upload */}
              <div className="border-[3px] border-black bg-white p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase">
                    Player Photo (Supabase Storage)
                  </span>
                  <PlayerAvatar
                    name={formName || 'XI'}
                    imageUrl={formImageUrl}
                    size="sm"
                  />
                </div>
                <label className="nb-btn-sm bg-[#FFE500] px-3 py-1.5 text-[11px] inline-flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingImage ? 'Uploading...' : 'Upload PNG/JPG/WebP'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleImageFile}
                    disabled={uploadingImage}
                    className="hidden"
                  />
                </label>
                <input
                  type="url"
                  value={formImageUrl}
                  onChange={(e) => setFormImageUrl(e.target.value)}
                  placeholder="Or paste https:// image URL"
                  className="nb-input w-full px-2.5 py-1.5 text-xs"
                />
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formOverseas}
                    onChange={(e) => setFormOverseas(e.target.checked)}
                    className="w-4 h-4 accent-black"
                  />
                  <span className="text-xs font-bold uppercase">Overseas Player</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formActive}
                    onChange={(e) => setFormActive(e.target.checked)}
                    className="w-4 h-4 accent-black"
                  />
                  <span className="text-xs font-bold uppercase">Active</span>
                </label>
              </div>

              {formError && (
                <div className="border-[3px] border-black bg-[#FF3EA5] p-2.5 text-xs font-bold">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="nb-btn-sm bg-white px-4 py-2 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={upsertMutation.isPending || uploadingImage}
                  className="nb-btn bg-[#B6FF3B] px-5 py-2 text-xs"
                >
                  {upsertMutation.isPending ? 'Saving...' : 'Save Player'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk CSV Import Modal */}
      {csvOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 overflow-y-auto">
          <div className="nb-card w-full max-w-2xl bg-[#F4F0E6] p-6 my-8 space-y-4">
            <div className="flex items-center justify-between border-b-[3px] border-black pb-3">
              <h3 className="font-display text-lg uppercase">Bulk CSV Player Import</h3>
              <button
                type="button"
                onClick={() => setCsvOpen(false)}
                className="nb-btn-sm bg-white p-1.5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="nb-btn-sm bg-[#FFE500] px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>Choose CSV File</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvFileUpload}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={handleDownloadSampleCsv}
                className="nb-btn-sm bg-white px-3 py-2 text-xs inline-flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Download Sample CSV</span>
              </button>
            </div>

            <div>
              <label className="block font-mono text-[11px] font-bold uppercase mb-1">
                Required: name, role, nationality, is_overseas (league_code &amp; team_short_code optional)
              </label>
              <textarea
                rows={6}
                value={csvRaw}
                onChange={(e) => {
                  setCsvRaw(e.target.value);
                  setCsvError(null);
                  setCsvSuccessMsg(null);
                }}
                placeholder="league_code,team_short_code,name,role,nationality,is_overseas&#10;,,Jos Buttler,WK,England,true&#10;IPL,MI,Tilak Varma,BAT,India,false"
                className="nb-input w-full p-3 font-mono text-xs"
              />
            </div>

            {csvRaw.trim() && (
              <div className="border-[3px] border-black bg-white p-3 space-y-2 max-h-48 overflow-y-auto">
                <div className="font-mono text-xs font-bold">
                  READY TO IMPORT: {csvPreview.validRows.length} · ERRORS:{' '}
                  {csvPreview.errors.length}
                </div>
                {csvPreview.errors.map((err, i) => (
                  <div key={i} className="text-xs font-bold text-black bg-[#FF3EA5] px-2 py-1">
                    {err}
                  </div>
                ))}
                {csvPreview.validRows.slice(0, 8).map((row, i) => (
                  <div key={i} className="text-xs font-mono bg-[#B6FF3B] px-2 py-1">
                    + {row.label}
                  </div>
                ))}
              </div>
            )}

            {csvError && (
              <div className="border-[3px] border-black bg-[#FF3EA5] p-2.5 text-xs font-bold">
                {csvError}
              </div>
            )}

            {csvSuccessMsg && (
              <div className="border-[3px] border-black bg-[#B6FF3B] p-2.5 text-xs font-bold">
                {csvSuccessMsg}
              </div>
            )}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setCsvOpen(false)}
                className="nb-btn-sm bg-white px-4 py-2 text-xs"
              >
                Close
              </button>
              <button
                type="button"
                disabled={
                  bulkInsertMutation.isPending || csvPreview.validRows.length === 0
                }
                onClick={handleCsvCommit}
                className="nb-btn bg-[#2F6BFF] text-white px-5 py-2 text-xs"
              >
                {bulkInsertMutation.isPending
                  ? 'Importing...'
                  : `Import ${csvPreview.validRows.length} Players`}
              </button>
            </div>
          </div>
        </div>
      )}

      <PlayerStatsModal
        player={statsPlayer}
        onClose={() => setStatsPlayer(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Player"
        message={`Delete ${deleteTarget?.name}? This removes the player from all pools and saved squads.`}
        busy={deleteMutation.isPending}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteMutation.mutateAsync(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
