import { useEffect, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Dialog,
  Divider,
  Drawer,
  IconButton,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  AlertTriangle,
  BookOpenText,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Film,
  Maximize2,
  PanelRight,
  Play,
  Sparkles,
  Star,
  Users,
  Video,
  X,
} from 'lucide-react';
import { Shows } from '../../../lib/api/agent';
import type {
  EpisodeDetailItem,
  EpisodeInsights,
  MediaType,
  WatchDateMode,
} from '../../../lib/types/shows';
import { useI18n } from '../../../app/i18n/i18nContext';
import { formatEpisodeCode } from '../showStatusConfig';
import WatchDateMenu from './WatchDateMenu';
import MediaNotesPanel from './MediaNotesPanel';

const LAYOUT_STORAGE_KEY = 'st_insights_layout';

interface EpisodeInsightsViewerProps {
  open: boolean;
  onClose: () => void;
  showId: number;
  mediaType: MediaType;
  seasonNumber: number;
  episode: EpisodeDetailItem | null;
  onToggleWatch: (episodeId: number, mode?: WatchDateMode, customDate?: string, updateOnly?: boolean) => void;
  onNotesUpdated?: () => void;
}

export default function EpisodeInsightsViewer({
  open,
  onClose,
  showId,
  mediaType,
  seasonNumber,
  episode,
  onToggleWatch,
  onNotesUpdated,
}: EpisodeInsightsViewerProps) {
  const { t, lang, formatShortDate } = useI18n();

  const [layoutMode, setLayoutMode] = useState<'drawer' | 'modal'>(() => {
    const saved = localStorage.getItem(LAYOUT_STORAGE_KEY);
    return saved === 'modal' || saved === 'drawer' ? saved : 'drawer';
  });

  const [insights, setInsights] = useState<EpisodeInsights | null>(null);
  const [fetchedKey, setFetchedKey] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [activeStillIdx, setActiveStillIdx] = useState(0);
  const [spoilerRevealed, setSpoilerRevealed] = useState(false);
  const [dateAnchor, setDateAnchor] = useState<HTMLElement | null>(null);

  const changeLayout = (next: 'drawer' | 'modal') => {
    setLayoutMode(next);
    localStorage.setItem(LAYOUT_STORAGE_KEY, next);
  };

  const epNumber = episode?.episodeNumber;
  const epWatched = episode?.watched ?? false;
  const requestKey =
    open && epNumber !== undefined ? `${showId}:${seasonNumber}:${epNumber}:${lang}` : null;
  const loading = Boolean(requestKey && fetchedKey !== requestKey);

  useEffect(() => {
    if (!requestKey || epNumber === undefined) return;
    let active = true;

    Shows.episodeInsights(showId, seasonNumber, epNumber, lang)
      .then((res) => {
        if (!active) return;
        setInsights(res);
        setError(false);
        setActiveStillIdx(0);
        setSpoilerRevealed(epWatched);
        setFetchedKey(requestKey);
      })
      .catch(() => {
        if (!active) return;
        setInsights(null);
        setError(true);
        setActiveStillIdx(0);
        setSpoilerRevealed(epWatched);
        setFetchedKey(requestKey);
      });

    return () => {
      active = false;
    };
  }, [requestKey, showId, seasonNumber, epNumber, epWatched, lang]);

  if (!episode) return null;

  const isMovie = mediaType === 'movie';
  const stills = insights?.stills?.length
    ? insights.stills
    : episode.stillPath && episode.stillPath !== 'Unknown'
      ? [episode.stillPath]
      : [];

  const activeStill = stills[activeStillIdx] ?? stills[0] ?? null;

  const contentBody = (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        backgroundColor: 'var(--surface-card)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Sticky Viewer Header with Drawer <-> Modal Selector Button */}
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ alignItems: "center", justifyContent: "space-between",
          px: { xs: 2, sm: 3 },
          py: 1.75,
          borderBottom: '1px solid var(--border-structural)',
          backgroundColor: 'var(--surface-card)',
          position: 'sticky',
          top: 0,
          zIndex: 10,
        }}
      >
        <Stack direction="row" spacing={1.1} sx={{ alignItems: "center", minWidth: 0 }}>
          <Box
            sx={{
              width: 32,
              height: 32,
              borderRadius: 'var(--radius-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'var(--brand-primary-soft)',
              color: 'var(--brand-primary-text)',
              border: '1px solid var(--brand-primary-border)',
              flexShrink: 0,
            }}
          >
            <Sparkles size={16} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="caption"
              className="tabular-nums"
              sx={{
                display: 'block',
                fontWeight: 800,
                color: 'var(--brand-secondary)',
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                lineHeight: 1.1,
              }}
            >
              {isMovie
                ? t('insightsMovieTitle')
                : `${t('insightsTitle')} · ${formatEpisodeCode(seasonNumber, episode.episodeNumber)}`}
            </Typography>
            <Typography
              variant="subtitle1"
              noWrap
              title={insights?.name || episode.title}
              sx={{
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                color: 'var(--text-primary)',
                lineHeight: 1.25,
              }}
            >
              {insights?.name || episode.title}
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexShrink: 0 }}>
          {/* Drawer vs Modal Switcher */}
          <Box
            role="group"
            aria-label="Viewer layout mode"
            sx={{
              display: 'inline-flex',
              p: '3px',
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--surface-subblock)',
              border: '1px solid var(--border-structural)',
            }}
          >
            <Tooltip title={t('insightsLayoutDrawer')} arrow>
              <Box
                component="button"
                type="button"
                onClick={() => changeLayout('drawer')}
                sx={{
                  border: 'none',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.5,
                  px: 1.1,
                  py: 0.45,
                  borderRadius: 'var(--radius-pill)',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  backgroundColor: layoutMode === 'drawer' ? 'var(--brand-secondary)' : 'transparent',
                  color: layoutMode === 'drawer' ? 'var(--brand-secondary-fg)' : 'var(--text-secondary)',
                }}
              >
                <PanelRight size={13} />
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                  {t('insightsLayoutDrawer')}
                </Box>
              </Box>
            </Tooltip>

            <Tooltip title={t('insightsLayoutModal')} arrow>
              <Box
                component="button"
                type="button"
                onClick={() => changeLayout('modal')}
                sx={{
                  border: 'none',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.5,
                  px: 1.1,
                  py: 0.45,
                  borderRadius: 'var(--radius-pill)',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  backgroundColor: layoutMode === 'modal' ? 'var(--brand-secondary)' : 'transparent',
                  color: layoutMode === 'modal' ? 'var(--brand-secondary-fg)' : 'var(--text-secondary)',
                }}
              >
                <Maximize2 size={13} />
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                  {t('insightsLayoutModal')}
                </Box>
              </Box>
            </Tooltip>
          </Box>

          <IconButton
            size="small"
            onClick={onClose}
            aria-label="Close"
            sx={{
              color: 'var(--text-secondary)',
              backgroundColor: 'var(--surface-subblock)',
              border: '1px solid var(--border-structural)',
              '&:hover': { color: 'var(--text-primary)', borderColor: 'var(--border-strong)' },
            }}
          >
            <X size={16} />
          </IconButton>
        </Stack>
      </Stack>

      {/* Scrollable Content */}
      <Box sx={{ flexGrow: 1, overflowY: 'auto', p: { xs: 2, sm: 3 } }}>
        {/* Strict 16:9 Still + Thumbnail Strip */}
        <Box
          sx={{
            width: '100%',
            aspectRatio: '16 / 9',
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            backgroundColor: 'var(--surface-subblock)',
            border: '1px solid var(--border-structural)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: stills.length > 1 ? 1.25 : 2,
          }}
        >
          {activeStill ? (
            <img
              src={activeStill.startsWith('http') ? activeStill : `https://image.tmdb.org/t/p/w780${activeStill}`}
              alt={episode.title}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          ) : (
            <Film size={36} style={{ color: 'var(--text-muted)' }} />
          )}
        </Box>

        {stills.length > 1 && (
          <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', pb: 0.75, mb: 2 }}>
            {stills.map((st, idx) => (
              <Box
                key={st}
                component="button"
                type="button"
                onClick={() => setActiveStillIdx(idx)}
                sx={{
                  p: 0,
                  width: 92,
                  aspectRatio: '16 / 9',
                  borderRadius: 'var(--radius-xs)',
                  overflow: 'hidden',
                  flexShrink: 0,
                  cursor: 'pointer',
                  border: `2px solid ${idx === activeStillIdx ? 'var(--brand-secondary)' : 'var(--border-structural)'}`,
                  opacity: idx === activeStillIdx ? 1 : 0.72,
                  '&:hover': { opacity: 1 },
                }}
              >
                <img
                  src={st.startsWith('http') ? st : `https://image.tmdb.org/t/p/w300${st}`}
                  alt={`Scene ${idx + 1}`}
                  loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              </Box>
            ))}
          </Stack>
        )}

        {/* Ratings, Meta & Watch-Date Action Bar */}
        <Stack
          direction="row"
          sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1.25, mb: 2.5 }}
        >
          <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
            {/* IMDb Rating Pill (via OMDb or Direct Link) */}
            {insights?.imdbRating ? (
              <Box
                component="a"
                href={insights.imdbUrl || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="tabular-nums"
                sx={{
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.6,
                  px: 1.2,
                  py: 0.5,
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: '#f5c518',
                  color: '#0b0f19',
                  fontWeight: 900,
                  fontSize: '0.8rem',
                }}
              >
                <span>IMDb</span>
                <span>{insights.imdbRating}</span>
                {insights.imdbVotes && (
                  <Box component="span" sx={{ fontWeight: 600, fontSize: '0.7rem', opacity: 0.8 }}>
                    ({insights.imdbVotes})
                  </Box>
                )}
              </Box>
            ) : insights?.imdbUrl ? (
              <Tooltip title={insights.omdbConfigured ? '' : t('insightsImdbHint')} arrow>
                <Box
                  component="a"
                  href={insights.imdbUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.55,
                    px: 1.15,
                    py: 0.5,
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'rgba(245, 197, 24, 0.16)',
                    border: '1px solid rgba(245, 197, 24, 0.48)',
                    color: 'var(--accent-rating)',
                    fontWeight: 800,
                    fontSize: '0.78rem',
                  }}
                >
                  <span>IMDb</span>
                  <ExternalLink size={12} />
                </Box>
              </Tooltip>
            ) : null}

            {/* TMDB Rating Pill */}
            {insights && insights.tmdbRating > 0 && (
              <Box
                className="tabular-nums"
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.55,
                  px: 1.15,
                  py: 0.5,
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--brand-secondary-soft)',
                  border: '1px solid var(--brand-secondary-border)',
                  color: 'var(--brand-secondary)',
                  fontWeight: 800,
                  fontSize: '0.78rem',
                }}
              >
                <Star size={12} fill="currentColor" />
                TMDB {insights.tmdbRating.toFixed(1)}
                {insights.tmdbVoteCount > 0 && (
                  <Box component="span" sx={{ fontWeight: 600, opacity: 0.8, fontSize: '0.7rem' }}>
                    ({insights.tmdbVoteCount})
                  </Box>
                )}
              </Box>
            )}

            {(insights?.airDate || episode.airDate) && episode.airDate !== 'Unknown' && (
              <Box
                className="tabular-nums"
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.5,
                  px: 1,
                  py: 0.45,
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--surface-subblock)',
                  border: '1px solid var(--border-structural)',
                  color: 'var(--text-secondary)',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                }}
              >
                <Calendar size={12} />
                {formatShortDate(insights?.airDate || episode.airDate)}
              </Box>
            )}

            {(insights?.runtime || episode.runtime) > 0 && (
              <Box
                className="tabular-nums"
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.5,
                  px: 1,
                  py: 0.45,
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--surface-subblock)',
                  border: '1px solid var(--border-structural)',
                  color: 'var(--text-secondary)',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                }}
              >
                <Clock size={12} />
                {insights?.runtime || episode.runtime} min
              </Box>
            )}
          </Stack>

          {/* Quick Watch Toggle + Watch Date Editor */}
          <Stack direction="row" spacing={0.85} sx={{ alignItems: "center" }}>
            <Button
              size="small"
              variant="contained"
              startIcon={episode.watched ? <CheckCircle2 size={15} /> : <Check size={15} />}
              onClick={() => onToggleWatch(episode.id, 'now')}
              sx={{
                backgroundColor: episode.watched ? 'var(--status-completed-bg)' : 'var(--brand-primary)',
                color: episode.watched ? 'var(--status-completed-fg)' : 'var(--brand-primary-fg)',
                border: `1px solid ${episode.watched ? 'var(--status-completed-border)' : 'transparent'}`,
                '&:hover': {
                  backgroundColor: episode.watched ? 'var(--status-completed-bg)' : 'var(--brand-primary-hover)',
                },
              }}
            >
              {episode.watched ? t('unmarkAsWatched') : t('markAsWatched')}
            </Button>

            <Button
              size="small"
              variant="outlined"
              startIcon={<Calendar size={14} />}
              onClick={(e) => setDateAnchor(e.currentTarget)}
              sx={{
                borderColor: 'var(--border-structural)',
                backgroundColor: 'var(--surface-subblock)',
                color: 'var(--text-primary)',
              }}
            >
              {t('watchDateAdjustEpisode')}
            </Button>
          </Stack>
        </Stack>

        {/* Watched Date Pill Indicator */}
        {episode.watched && (
          <Typography
            variant="caption"
            className="tabular-nums"
            sx={{ display: 'block', mb: 2, color: 'var(--status-completed-fg)', fontWeight: 600 }}
          >
            {episode.excludeFromTimeline
              ? `${t('watchDateOffTimeline')}`
              : `${t('watchDateWatchedOn')}: ${formatShortDate(episode.watchedAt || undefined)}`}
          </Typography>
        )}

        {/* Loading State */}
        {loading ? (
          <Stack spacing={1.5} sx={{ my: 2 }}>
            <Typography variant="caption" sx={{ color: 'var(--brand-secondary)', fontWeight: 700 }}>
              {t('insightsLoading')}
            </Typography>
            <Skeleton variant="rounded" height={110} />
            <Skeleton variant="rounded" height={90} />
          </Stack>
        ) : error ? (
          <Box className="dual-cue-subblock" sx={{ p: 2.5, mb: 2.5 }}>
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
              {t('insightsError')}
            </Typography>
          </Box>
        ) : (
          <>
            {/* Official Short Synopsis */}
            <Box className="dual-cue-subblock" sx={{ p: 2, mb: 2.5 }}>
              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: 'var(--text-muted)',
                  mb: 0.75,
                }}
              >
                {t('insightsTeaserHeading')}
              </Typography>
              <Typography variant="body2" sx={{ color: 'var(--text-primary)', lineHeight: 1.65 }}>
                {insights?.tmdbOverview || episode.overview || t('noOverviewEpisode')}
              </Typography>
            </Box>

            {/* Full Detailed Plot Recap (Wikipedia / OMDb / TVMaze) with Anti-Spoiler Shield */}
            <Box className="dual-cue-subblock" sx={{ p: 2, mb: 2.5 }}>
              <Stack
                direction="row"
                sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1, mb: 1.25 }}
              >
                <Stack direction="row" spacing={0.85} sx={{ alignItems: "center" }}>
                  <BookOpenText size={16} style={{ color: 'var(--brand-secondary)' }} />
                  <Typography
                    variant="subtitle2"
                    sx={{ fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}
                  >
                    {t('insightsPlotHeading')}
                  </Typography>
                </Stack>

                <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                  {insights?.detailedPlotSource && (
                    <Box
                      sx={{
                        px: 0.9,
                        py: 0.2,
                        borderRadius: 'var(--radius-pill)',
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        backgroundColor: 'var(--surface-card)',
                        border: '1px solid var(--border-structural)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {insights.detailedPlotSource}
                    </Box>
                  )}

                  {insights?.wikipediaUrl && (
                    <Box
                      component="a"
                      href={insights.wikipediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.4,
                        fontSize: '0.73rem',
                        fontWeight: 700,
                        color: 'var(--brand-secondary)',
                        textDecoration: 'none',
                        '&:hover': { textDecoration: 'underline' },
                      }}
                    >
                      {t('insightsOpenWiki')}
                      <ExternalLink size={12} />
                    </Box>
                  )}
                </Stack>
              </Stack>

              {insights?.detailedPlot ? (
                spoilerRevealed ? (
                  <Stack spacing={1.5}>
                    {insights.detailedPlot.split('\n\n').map((paragraph, pIdx) => (
                      <Typography
                        key={pIdx}
                        variant="body2"
                        sx={{ color: 'var(--text-secondary)', lineHeight: 1.72 }}
                      >
                        {paragraph}
                      </Typography>
                    ))}
                  </Stack>
                ) : (
                  <Box
                    sx={{
                      p: 2.25,
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--surface-card)',
                      border: '1px dashed var(--status-paused-border)',
                      textAlign: 'center',
                    }}
                  >
                    <AlertTriangle size={22} style={{ color: 'var(--status-paused-fg)', marginBottom: 6 }} />
                    <Typography variant="body2" sx={{ fontWeight: 600, color: 'var(--text-primary)', mb: 1.5 }}>
                      {t('insightsSpoilerWarning')}
                    </Typography>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<Eye size={15} />}
                      onClick={() => setSpoilerRevealed(true)}
                      sx={{
                        borderColor: 'var(--status-paused-border)',
                        color: 'var(--status-paused-fg)',
                        backgroundColor: 'var(--status-paused-bg)',
                      }}
                    >
                      {t('insightsRevealPlot')}
                    </Button>
                  </Box>
                )
              ) : (
                <Typography variant="body2" sx={{ color: 'var(--text-muted)' }}>
                  {t('insightsNoDetailedPlot')}
                </Typography>
              )}
            </Box>

            {/* Directors & Writers */}
            {((insights?.directors.length ?? 0) > 0 || (insights?.writers.length ?? 0) > 0) && (
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                  gap: 1.5,
                  mb: 2.5,
                }}
              >
                {(insights?.directors.length ?? 0) > 0 && (
                  <Box className="dual-cue-subblock" sx={{ p: 1.5 }}>
                    <Typography variant="caption" sx={{ color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                      {t('insightsDirectors')}
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: 'var(--text-primary)', mt: 0.4 }}>
                      {insights!.directors.join(', ')}
                    </Typography>
                  </Box>
                )}

                {(insights?.writers.length ?? 0) > 0 && (
                  <Box className="dual-cue-subblock" sx={{ p: 1.5 }}>
                    <Typography variant="caption" sx={{ color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
                      {t('insightsWriters')}
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: 'var(--text-primary)', mt: 0.4 }}>
                      {insights!.writers.join(', ')}
                    </Typography>
                  </Box>
                )}
              </Box>
            )}

            {/* Guest Stars / Cast */}
            {(insights?.guestStars.length ?? 0) > 0 && (
              <Box sx={{ mb: 2.5 }}>
                <Stack direction="row" spacing={0.85} sx={{ alignItems: "center", mb: 1.25 }}>
                  <Users size={15} style={{ color: 'var(--brand-secondary)' }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'var(--text-primary)' }}>
                    {isMovie ? t('insightsCast') : t('insightsGuestStars')}
                  </Typography>
                </Stack>

                <Box sx={{ display: 'flex', gap: 1.25, overflowX: 'auto', pb: 0.75 }}>
                  {insights!.guestStars.map((person) => (
                    <Box
                      key={`${person.name}-${person.character}`}
                      className="dual-cue-subblock"
                      sx={{
                        p: 1.15,
                        minWidth: 155,
                        maxWidth: 175,
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.1,
                      }}
                    >
                      <Avatar
                        src={person.profilePath ? `https://image.tmdb.org/t/p/w185${person.profilePath}` : undefined}
                        alt={person.name}
                        sx={{
                          width: 38,
                          height: 38,
                          flexShrink: 0,
                          border: '1px solid var(--border-structural)',
                          backgroundColor: 'var(--surface-card)',
                        }}
                      >
                        {person.name.charAt(0)}
                      </Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="caption" noWrap sx={{ fontWeight: 700, display: 'block', color: 'var(--text-primary)' }}>
                          {person.name}
                        </Typography>
                        {person.character && (
                          <Typography variant="caption" noWrap sx={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.7rem' }}>
                            {person.character}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  ))}
                </Box>
              </Box>
            )}

            {/* Videos (YouTube Featurettes / Trailers) */}
            {(insights?.videos.length ?? 0) > 0 && (
              <Box sx={{ mb: 2.5 }}>
                <Stack direction="row" spacing={0.85} sx={{ alignItems: "center", mb: 1.25 }}>
                  <Video size={15} style={{ color: 'var(--brand-primary-text)' }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'var(--text-primary)' }}>
                    {t('insightsVideos')}
                  </Typography>
                </Stack>

                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
                  {insights!.videos.map((v) => (
                    <Button
                      key={v.key}
                      component="a"
                      href={`https://www.youtube.com/watch?v=${v.key}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      size="small"
                      variant="outlined"
                      startIcon={<Play size={13} />}
                      endIcon={<ExternalLink size={12} />}
                      sx={{
                        borderColor: 'var(--border-structural)',
                        backgroundColor: 'var(--surface-subblock)',
                        color: 'var(--text-primary)',
                        '&:hover': { borderColor: 'var(--brand-primary-border)', color: 'var(--brand-primary-text)' },
                      }}
                    >
                      {v.name}
                    </Button>
                  ))}
                </Stack>
              </Box>
            )}
          </>
        )}

        <Divider sx={{ my: 2.5, borderColor: 'var(--border-structural)' }} />

        {/* 3rd-Level Social & Personal Episode Notes */}
        <MediaNotesPanel
          showId={showId}
          scope="episode"
          seasonNumber={seasonNumber}
          episodeId={episode.id}
          compact
          onNotesCountChange={() => onNotesUpdated?.()}
        />
      </Box>

      <WatchDateMenu
        anchorEl={dateAnchor}
        open={Boolean(dateAnchor)}
        onClose={() => setDateAnchor(null)}
        defaultDate={episode.airDate}
        onSelect={(mode, customDate) => onToggleWatch(episode.id, mode, customDate, true)}
      />
    </Box>
  );

  if (layoutMode === 'modal') {
    return (
      <Dialog
        open={open}
        onClose={onClose}
        fullWidth
        maxWidth="md"
        transitionDuration={{ enter: 160, exit: 120 }}
        slotProps={{
          backdrop: {
            sx: {
              backgroundColor: 'var(--surface-overlay)',
              backdropFilter: 'blur(8px)',
            },
          },
          paper: {
            sx: {
              height: { xs: '92vh', md: '88vh' },
              overflow: 'hidden',
              backgroundColor: 'var(--surface-card)',
              backgroundImage: 'none',
              border: '1px solid var(--border-strong)',
              boxShadow: 'var(--shadow-elevated)',
            },
          },
        }}
      >
        {contentBody}
      </Dialog>
    );
  }

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      transitionDuration={{ enter: 180, exit: 140 }}
      slotProps={{
        backdrop: {
          sx: {
            backgroundColor: 'var(--surface-overlay)',
            backdropFilter: 'blur(6px)',
          },
        },
        paper: {
          sx: {
            width: { xs: '100%', sm: 560, md: 660 },
            maxWidth: '100vw',
            borderLeft: '1px solid var(--border-strong)',
            borderTop: 'none',
            borderBottom: 'none',
            borderRight: 'none',
            borderRadius: 0,
            backgroundColor: 'var(--surface-card)',
            backgroundImage: 'none',
          },
        },
      }}
    >
      {contentBody}
    </Drawer>
  );
}
