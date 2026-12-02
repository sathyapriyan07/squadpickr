import type { PlayerRole } from '../types/database';

export interface LeagueTheme {
  accent: string;
  textOnAccent: string;
  label: string;
}

export const LEAGUE_THEMES: Record<string, LeagueTheme> = {
  IPL: {
    accent: '#FFE500',
    textOnAccent: '#000000',
    label: 'INDIA T20',
  },
  BBL: {
    accent: '#FF3EA5',
    textOnAccent: '#000000',
    label: 'AUSTRALIA T20',
  },
  SA20: {
    accent: '#2F6BFF',
    textOnAccent: '#FFFFFF',
    label: 'SOUTH AFRICA T20',
  },
  MLC: {
    accent: '#B6FF3B',
    textOnAccent: '#000000',
    label: 'USA T20',
  },
};

const FALLBACK_ACCENTS: LeagueTheme[] = [
  { accent: '#FFE500', textOnAccent: '#000000', label: 'T20 LEAGUE' },
  { accent: '#FF3EA5', textOnAccent: '#000000', label: 'T20 LEAGUE' },
  { accent: '#2F6BFF', textOnAccent: '#FFFFFF', label: 'T20 LEAGUE' },
  { accent: '#B6FF3B', textOnAccent: '#000000', label: 'T20 LEAGUE' },
];

export function getLeagueTheme(code: string): LeagueTheme {
  const upper = code.toUpperCase();
  if (LEAGUE_THEMES[upper]) return LEAGUE_THEMES[upper];
  let hash = 0;
  for (let i = 0; i < upper.length; i++) {
    hash = (hash * 31 + upper.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_ACCENTS[hash % FALLBACK_ACCENTS.length];
}

export const ROLE_META: Record<
  PlayerRole,
  { label: string; fullName: string; bg: string; text: string; min: number; max: number }
> = {
  WK: {
    label: 'WK',
    fullName: 'Wicketkeeper',
    bg: '#FFE500',
    text: '#000000',
    min: 1,
    max: 6,
  },
  BAT: {
    label: 'BAT',
    fullName: 'Batter',
    bg: '#2F6BFF',
    text: '#FFFFFF',
    min: 3,
    max: 12,
  },
  AR: {
    label: 'AR',
    fullName: 'All-Rounder',
    bg: '#FF3EA5',
    text: '#000000',
    min: 1,
    max: 10,
  },
  BOWL: {
    label: 'BOWL',
    fullName: 'Bowler',
    bg: '#B6FF3B',
    text: '#000000',
    min: 3,
    max: 12,
  },
};

export const ROLES_ORDER: PlayerRole[] = ['WK', 'BAT', 'AR', 'BOWL'];

export const BATTING_STYLES = [
  'Right-Handed Bat',
  'Left-Handed Bat',
] as const;

export const BOWLING_STYLES = [
  'Right-Arm Fast',
  'Right-Arm Fast-Medium',
  'Right-Arm Medium',
  'Right-Arm Offbreak',
  'Right-Arm Legbreak',
  'Left-Arm Fast',
  'Left-Arm Fast-Medium',
  'Left-Arm Medium',
  'Slow Left-Arm Orthodox',
  'Left-Arm Wrist-Spin',
  'Does Not Bowl',
] as const;

export const MIN_SQUAD_PLAYERS = 11;
export const MAX_SQUAD_PLAYERS = 25;
export const MAX_OVERSEAS = 8;

export function sanitizeUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
