import { Bookmark, CheckCircle2, PauseCircle, Play, XCircle, type LucideIcon } from 'lucide-react';
import type { UserShowStatus } from '../../lib/types/shows';

export interface StatusStyleSpec {
  key: UserShowStatus;
  fg: string;
  bg: string;
  border: string;
  icon: LucideIcon;
}

export const USER_STATUS_ORDER: UserShowStatus[] = [
  'Watching',
  'PlanToWatch',
  'Completed',
  'Paused',
  'Dropped',
];

export const STATUS_STYLES: Record<UserShowStatus, StatusStyleSpec> = {
  Watching: {
    key: 'Watching',
    fg: 'var(--status-watching-fg)',
    bg: 'var(--status-watching-bg)',
    border: 'var(--status-watching-border)',
    icon: Play,
  },
  PlanToWatch: {
    key: 'PlanToWatch',
    fg: 'var(--status-plan-fg)',
    bg: 'var(--status-plan-bg)',
    border: 'var(--status-plan-border)',
    icon: Bookmark,
  },
  Completed: {
    key: 'Completed',
    fg: 'var(--status-completed-fg)',
    bg: 'var(--status-completed-bg)',
    border: 'var(--status-completed-border)',
    icon: CheckCircle2,
  },
  Paused: {
    key: 'Paused',
    fg: 'var(--status-paused-fg)',
    bg: 'var(--status-paused-bg)',
    border: 'var(--status-paused-border)',
    icon: PauseCircle,
  },
  Dropped: {
    key: 'Dropped',
    fg: 'var(--status-dropped-fg)',
    bg: 'var(--status-dropped-bg)',
    border: 'var(--status-dropped-border)',
    icon: XCircle,
  },
};

export function formatEpisodeCode(season: number, episode: number): string {
  return `S${String(season).padStart(2, '0')}E${String(episode).padStart(2, '0')}`;
}
