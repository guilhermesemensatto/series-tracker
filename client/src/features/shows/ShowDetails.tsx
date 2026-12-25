import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Collapse,
  Container,
  Divider,
  IconButton,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  ArrowLeft,
  Calendar,
  CalendarClock,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Film,
  Info,
  Layers,
  MessageSquareText,
  Play,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'react-toastify';
import { Shows } from '../../lib/api/agent';
import type {
  EpisodeDetailItem,
  ShowDetailsData,
  UserShowStatus,
  WatchDateMode,
} from '../../lib/types/shows';
import { STATUS_STYLES, USER_STATUS_ORDER, formatEpisodeCode } from './showStatusConfig';
import { useI18n } from '../../app/i18n/i18nContext';
import WatchDateMenu from './components/WatchDateMenu';
import EpisodeInsightsViewer from './components/EpisodeInsightsViewer';
import MediaNotesPanel from './components/MediaNotesPanel';

const isFutureDate = (dateString?: string) => {
  if (!dateString || dateString === 'Unknown') return true;
  const parts = dateString.split('-').map(Number);
  const airDate =
    parts.length === 3 && parts.every((n) => !Number.isNaN(n))
      ? new Date(parts[0], parts[1] - 1, parts[2], 23, 59, 59, 999)
      : new Date(dateString);
  return airDate.getTime() > Date.now();
};

interface FocusedEpisode extends EpisodeDetailItem {
  season: number;
  episode: number;
}

export default function ShowDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, translateStatus, translateTmdbStatus, translateGenre, formatShortDate, formatDuration } =
    useI18n();

  const [show, setShow] = useState<ShowDetailsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [selectedSeasonIdx, setSelectedSeasonIdx] = useState(0);
  const [expandedEpId, setExpandedEpId] = useState<number | null>(null);
  const [focusedEpisode, setFocusedEpisode] = useState<FocusedEpisode | null>(null);
  const [seasonInitialized, setSeasonInitialized] = useState(false);

  // Episode Insights Viewer (Drawer or Modal)
  const [insightsTarget, setInsightsTarget] = useState<{
    seasonNumber: number;
    episodeId: number;
  } | null>(null);

  // Season Notes collapsible toggle
  const [seasonNotesOpen, setSeasonNotesOpen] = useState(false);

  // Watch Date Menu state (supports season check-in, season adjust, show adjust, single episode adjust)
  const [dateMenuState, setDateMenuState] = useState<{
    anchor: HTMLElement | null;
    target: 'seasonCheckIn' | 'seasonAdjust' | 'showAdjust' | 'episodeAdjust';
    episodeId?: number;
    defaultDate?: string;
  }>({ anchor: null, target: 'seasonCheckIn' });

  const applyLoadedShow = useCallback((data: ShowDetailsData, preserveTab: boolean, targetId: string) => {
    setShow(data);
    setLoadedId(targetId);
    if (!preserveTab) {
      setExpandedEpId(null);
      setFocusedEpisode(null);
      setSeasonNotesOpen(false);
      setInsightsTarget(null);
      if (data.watchState?.upNext) {
        const idx = data.seasons.findIndex((s) => s.seasonNumber === data.watchState.upNext!.season);
        if (idx !== -1) {
          setSelectedSeasonIdx(idx);
          setSeasonInitialized(true);
          return;
        }
      }
      const firstRegularIdx = data.seasons.findIndex((s) => s.seasonNumber > 0);
      setSelectedSeasonIdx(firstRegularIdx !== -1 ? firstRegularIdx : 0);
      setSeasonInitialized(true);
    }
  }, []);

  const loadShow = useCallback(
    (preserveTab = false) => {
      if (!id) return;
      Shows.details(id)
        .then((data) => {
          applyLoadedShow(data, preserveTab, id);
        })
        .catch(() => {
          toast.error(t('toastLoadError'));
        })
        .finally(() => setLoading(false));
    },
    [id, t, applyLoadedShow],
  );

  useEffect(() => {
    if (!id) return;
    let active = true;
    Shows.details(id)
      .then((data) => {
        if (!active) return;
        applyLoadedShow(data, false, id);
      })
      .catch(() => {
        if (active) toast.error(t('toastLoadError'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, t, applyLoadedShow]);

  const handleToggleEpisode = (
    episodeId: number,
    dateMode: WatchDateMode = 'now',
    customDate?: string,
    updateOnly = false,
  ) => {
    if (!show || !id) return;

    if (!updateOnly) {
      const nextSeasons = show.seasons.map((season) => ({
        ...season,
        episodes: season.episodes.map((ep) =>
          ep.id === episodeId ? { ...ep, watched: !ep.watched } : ep,
        ),
      }));

      const toggledSeason = nextSeasons.find((s) => s.episodes.some((e) => e.id === episodeId));
      const toggledEp = toggledSeason?.episodes.find((e) => e.id === episodeId);
      const hasRegular = nextSeasons.some((s) => s.seasonNumber > 0);
      const affectsPrimary = !hasRegular || (toggledSeason?.seasonNumber ?? 0) > 0;

      setShow({
        ...show,
        seasons: nextSeasons,
        watchState: {
          ...show.watchState,
          watchedCount:
            affectsPrimary && toggledEp
              ? show.watchState.watchedCount + (toggledEp.watched ? 1 : -1)
              : show.watchState.watchedCount,
        },
      });

      if (focusedEpisode && focusedEpisode.id === episodeId) {
        setFocusedEpisode({ ...focusedEpisode, watched: !focusedEpisode.watched });
      }
    }

    Shows.checkIn(parseInt(id, 10), episodeId, { dateMode, customDate, updateOnly })
      .then(() => {
        if (updateOnly) toast.success(t('toastDatesUpdated'));
        loadShow(true);
      })
      .catch(() => {
        toast.error(t('toastSyncError'));
        loadShow(true);
      });
  };

  const handleMarkSeasonWatched = (dateMode: WatchDateMode = 'now', customDate?: string) => {
    if (!show || !id) return;
    const currentSeason = show.seasons[selectedSeasonIdx];
    if (!currentSeason) return;

    const unwatchedAired = currentSeason.episodes.filter(
      (ep) => !ep.watched && !isFutureDate(ep.airDate),
    );
    if (unwatchedAired.length === 0) {
      toast.info(t('toastSeasonAlreadyDone'));
      return;
    }

    Shows.checkInSeason(parseInt(id, 10), currentSeason.seasonNumber, {
      dateMode,
      customDate,
      updateExisting: false,
    })
      .then(() => {
        toast.success(t('toastSeasonMarked'));
        loadShow(true);
      })
      .catch(() => {
        toast.error(t('toastSyncError'));
        loadShow(true);
      });
  };

  const handleAdjustWatchDates = (
    target: 'seasonAdjust' | 'showAdjust' | 'episodeAdjust',
    dateMode: WatchDateMode,
    customDate?: string,
    episodeId?: number,
  ) => {
    if (!show || !id) return;
    const currentSeason = show.seasons[selectedSeasonIdx];

    Shows.updateWatchDates(parseInt(id, 10), {
      seasonNumber: target === 'seasonAdjust' ? currentSeason?.seasonNumber : null,
      episodeId: target === 'episodeAdjust' ? episodeId : null,
      dateMode,
      customDate,
    })
      .then(() => {
        toast.success(t('toastDatesUpdated'));
        loadShow(true);
      })
      .catch(() => {
        toast.error(t('toastSyncError'));
      });
  };

  const handleStatusChange = (nextStatus: UserShowStatus) => {
    if (!show || !id) return;
    setShow({ ...show, userStatus: nextStatus });
    Shows.updateStatus(parseInt(id, 10), nextStatus)
      .then(() => {
        toast.success(t('toastStatusUpdated'));
        loadShow(true);
      })
      .catch(() => loadShow(true));
  };

  const handleRatingChange = (rating: number | null) => {
    if (!show || !id) return;
    setShow({ ...show, rating });
    Shows.updateRating(parseInt(id, 10), rating)
      .then(() => {
        toast.success(t('toastRatingUpdated'));
        loadShow(true);
      })
      .catch(() => loadShow(true));
  };

  const handleToggleFavorite = () => {
    if (!show || !id) return;
    setShow({ ...show, isFavorite: !show.isFavorite });
    Shows.toggleFavorite(parseInt(id, 10))
      .then(() => {
        toast.success(t('toastFavoriteUpdated'));
        loadShow(true);
      })
      .catch(() => loadShow(true));
  };

  const handleRemove = () => {
    if (!show || !id) return;
    Shows.remove(parseInt(id, 10)).then(() => {
      toast.success(t('toastRemoved'));
      navigate('/dashboard');
    });
  };

  if ((loading || loadedId !== id) && !seasonInitialized) {
    return (
      <Box sx={{ minHeight: 'calc(100vh - var(--navbar-height))', pb: 8 }}>
        <Skeleton variant="rectangular" width="100%" height={400} />
        <Container maxWidth="xl" sx={{ mt: 3 }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 340px' },
              gap: 3,
            }}
          >
            <Skeleton variant="rounded" height={460} />
            <Skeleton variant="rounded" height={340} />
          </Box>
        </Container>
      </Box>
    );
  }

  if (!show) {
    return (
      <Container maxWidth="md" sx={{ py: 10 }}>
        <Box className="dual-cue-card" sx={{ p: 6, textAlign: 'center' }}>
          <Typography variant="h5" sx={{ fontWeight: 800, color: 'var(--text-primary)' }}>
            {t('showNotFound')}
          </Typography>
          <Button
            component={Link}
            to="/dashboard"
            variant="contained"
            startIcon={<ArrowLeft size={16} />}
            sx={{
              mt: 3,
              backgroundColor: 'var(--brand-primary)',
              color: 'var(--brand-primary-fg)',
            }}
          >
            {t('backToLibrary')}
          </Button>
        </Box>
      </Container>
    );
  }

  const isMovie = show.mediaType === 'movie';
  const progressPct =
    show.totalEpisodes > 0
      ? Math.min(100, Math.round((show.watchState.watchedCount / show.totalEpisodes) * 100))
      : 0;

  const bgImage = show.backdropPath
    ? show.backdropPath.startsWith('http')
      ? show.backdropPath
      : `https://image.tmdb.org/t/p/original${show.backdropPath}`
    : null;

  const posterImage = show.posterPath
    ? show.posterPath.startsWith('http')
      ? show.posterPath
      : `https://image.tmdb.org/t/p/w500${show.posterPath}`
    : null;

  const statusSpec = STATUS_STYLES[show.userStatus] ?? STATUS_STYLES.PlanToWatch;
  const StatusIcon = statusSpec.icon;

  const currentSeason = show.seasons[selectedSeasonIdx];
  const seasonAiredCount =
    currentSeason?.episodes.filter((ep) => !isFutureDate(ep.airDate)).length ?? 0;
  const seasonWatchedAiredCount =
    currentSeason?.episodes.filter((ep) => ep.watched && !isFutureDate(ep.airDate)).length ?? 0;
  const isSeasonFullyWatched = seasonAiredCount > 0 && seasonWatchedAiredCount >= seasonAiredCount;
  const isCurrentSeasonFuture =
    (currentSeason?.episodes.length ?? 0) > 0 && seasonAiredCount === 0;

  const activeCardEp = focusedEpisode || show.watchState?.upNext;
  const isActiveEpFuture = activeCardEp ? isFutureDate(activeCardEp.airDate) : false;
  const isActiveEpWatched = focusedEpisode ? focusedEpisode.watched : false;

  const movieEpisode = isMovie ? show.seasons[0]?.episodes[0] : null;
  const computedRuntime = (() => {
    if (show.runTime && show.runTime !== 'm' && show.runTime.trim() !== '') {
      return show.runTime;
    }
    const regularSeasons = show.seasons.filter((s) => s.seasonNumber > 0);
    const sourceSeasons = regularSeasons.length > 0 ? regularSeasons : show.seasons;
    const runtimes = sourceSeasons
      .flatMap((s) => s.episodes)
      .map((ep) => ep.runtime)
      .filter((r): r is number => typeof r === 'number' && r > 0);
    if (runtimes.length === 0) return null;
    const avg = Math.round(runtimes.reduce((acc, n) => acc + n, 0) / runtimes.length);
    return `~${avg} min`;
  })();
  const genreList = show.genres
    ? show.genres
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean)
    : [];
  const networkList = show.networks
    ? show.networks
        .split(',')
        .map((n) => n.trim())
        .filter(Boolean)
    : [];

  // Resolve live EpisodeDetailItem for the open Insights Drawer/Modal so watch toggles reflect instantaneously
  const insightsEpisode = insightsTarget
    ? show.seasons
        .find((s) => s.seasonNumber === insightsTarget.seasonNumber)
        ?.episodes.find((e) => e.id === insightsTarget.episodeId) ?? null
    : null;

  return (
    <Box sx={{ minHeight: 'calc(100vh - var(--navbar-height))', pb: 10 }}>
      {/* 1. FULL-BLEED HERO BANNER WITH MULTI-LAYER WCAG AA SCRIM */}
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          overflow: 'hidden',
          backgroundColor: '#0e1015',
          borderBottom: '1px solid var(--border-structural)',
        }}
      >
        {bgImage && (
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              backgroundImage: `url(${bgImage})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center 22%',
              transform: 'scale(1.015)',
            }}
          />
        )}

        <Box sx={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(14, 16, 21, 0.54)' }} />
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(90deg, rgba(14, 16, 21, 0.94) 0%, rgba(14, 16, 21, 0.8) 54%, rgba(14, 16, 21, 0.4) 100%)',
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(14, 16, 21, 0.3) 0%, rgba(14, 16, 21, 0.14) 45%, rgba(14, 16, 21, 0.96) 100%)',
          }}
        />

        <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 2, pt: 2.5, pb: { xs: 3.5, md: 4.5 } }}>
          <Button
            component={Link}
            to="/dashboard"
            size="small"
            startIcon={<ArrowLeft size={15} />}
            sx={{
              mb: 2.5,
              px: 1.4,
              py: 0.55,
              borderRadius: 'var(--radius-sm)',
              color: '#f4f2ee',
              backgroundColor: 'rgba(14, 16, 21, 0.72)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              '&:hover': {
                backgroundColor: 'rgba(14, 16, 21, 0.92)',
                borderColor: 'rgba(255, 255, 255, 0.36)',
              },
            }}
          >
            {t('backToLibrary')}
          </Button>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '200px minmax(0, 1fr)', md: '220px minmax(0, 1fr)' },
              gap: { xs: 3, md: 4.5 },
              alignItems: 'end',
            }}
          >
            <Box
              sx={{
                width: { xs: 168, sm: 200, md: 220 },
                mx: { xs: 'auto', sm: 0 },
                aspectRatio: '2 / 3',
                borderRadius: 'var(--radius-lg)',
                overflow: 'hidden',
                border: '1px solid rgba(255, 255, 255, 0.22)',
                boxShadow: '0 18px 40px rgba(0, 0, 0, 0.65)',
                backgroundColor: '#111827',
                flexShrink: 0,
              }}
            >
              {posterImage ? (
                <img
                  src={posterImage}
                  alt={show.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              ) : (
                <Box
                  sx={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#94a3b8',
                  }}
                >
                  {isMovie ? <Film size={44} /> : <Tv size={44} />}
                </Box>
              )}
            </Box>

            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap", mb: 1.5 }}>
                <Box
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.6,
                    px: 1.25,
                    py: 0.45,
                    borderRadius: 'var(--radius-pill)',
                    backgroundColor: 'rgba(11, 16, 29, 0.85)',
                    border: `1px solid ${statusSpec.border}`,
                    color: statusSpec.fg,
                    fontSize: '0.76rem',
                    fontWeight: 700,
                  }}
                >
                  <StatusIcon size={13} />
                  {translateStatus(show.userStatus)}
                </Box>

                <Box
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.5,
                    px: 1.1,
                    py: 0.45,
                    borderRadius: 'var(--radius-pill)',
                    backgroundColor: 'rgba(255, 255, 255, 0.14)',
                    border: '1px solid rgba(255, 255, 255, 0.22)',
                    color: '#f8fafc',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                  }}
                >
                  {isMovie ? <Film size={12} /> : <Tv size={12} />}
                  {isMovie ? t('badgeMovie') : t('badgeSeries')}
                </Box>

                {show.status && (
                  <Box
                    sx={{
                      px: 1.1,
                      py: 0.45,
                      borderRadius: 'var(--radius-pill)',
                      backgroundColor: 'rgba(255, 255, 255, 0.12)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      color: '#e2e8f0',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                    }}
                  >
                    {translateTmdbStatus(show.status)}
                  </Box>
                )}

                {show.firstAirDate && (
                  <Box
                    className="tabular-nums"
                    sx={{
                      px: 1.1,
                      py: 0.45,
                      borderRadius: 'var(--radius-pill)',
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      color: '#e2e8f0',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                    }}
                  >
                    {show.firstAirDate.slice(0, 4)}
                  </Box>
                )}

                {computedRuntime && (
                  <Box
                    className="tabular-nums"
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 0.45,
                      px: 1.1,
                      py: 0.45,
                      borderRadius: 'var(--radius-pill)',
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      color: '#e2e8f0',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                    }}
                  >
                    <Clock size={12} />
                    {computedRuntime}
                  </Box>
                )}
              </Stack>

              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 1.25 }}>
                <Typography
                  variant="h2"
                  component="h1"
                  sx={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: { xs: '1.85rem', sm: '2.4rem', md: '2.85rem' },
                    letterSpacing: '-0.025em',
                    lineHeight: 1.1,
                    color: '#f4f2ee',
                    textShadow: '0 2px 14px rgba(0, 0, 0, 0.65)',
                  }}
                >
                  {show.name}
                </Typography>

                <Tooltip title={show.isFavorite ? t('actionUnfavorite') : t('actionFavorite')} arrow>
                  <IconButton
                    onClick={handleToggleFavorite}
                    aria-label={show.isFavorite ? t('actionUnfavorite') : t('actionFavorite')}
                    sx={{
                      width: 38,
                      height: 38,
                      flexShrink: 0,
                      backgroundColor: 'rgba(14, 16, 21, 0.78)',
                      border: `1px solid ${show.isFavorite ? 'var(--accent-rating)' : 'rgba(255, 255, 255, 0.24)'}`,
                      color: show.isFavorite ? 'var(--accent-rating)' : '#f4f2ee',
                      '&:hover': {
                        backgroundColor: 'rgba(14, 16, 21, 0.95)',
                        color: 'var(--accent-rating)',
                      },
                    }}
                  >
                    <Star size={18} fill={show.isFavorite ? 'currentColor' : 'none'} />
                  </IconButton>
                </Tooltip>
              </Stack>

              <Typography
                variant="body1"
                sx={{
                  color: 'rgba(244, 242, 238, 0.84)',
                  maxWidth: 760,
                  lineHeight: 1.65,
                  fontSize: { xs: '0.94rem', md: '1rem' },
                  mb: 2.5,
                }}
              >
                {show.overview || t('noOverviewShow')}
              </Typography>

              <Box sx={{ maxWidth: 500 }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 0.75 }}>
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      color: 'rgba(244, 242, 238, 0.72)',
                    }}
                  >
                    {t('overallProgress')}
                  </Typography>
                  <Typography
                    variant="body2"
                    className="tabular-nums"
                    sx={{ fontWeight: 700, color: '#f4f2ee' }}
                  >
                    {show.watchState.watchedCount} / {show.totalEpisodes} ({progressPct}%)
                  </Typography>
                </Stack>
                <Box
                  sx={{
                    width: '100%',
                    height: 7,
                    borderRadius: 'var(--radius-pill)',
                    backgroundColor: 'rgba(255, 255, 255, 0.18)',
                    overflow: 'hidden',
                  }}
                >
                  <Box
                    sx={{
                      height: '100%',
                      width: `${progressPct}%`,
                      borderRadius: 'var(--radius-pill)',
                      backgroundColor: progressPct === 100 ? 'var(--status-completed-fg)' : 'var(--brand-secondary)',
                      transition: 'width 320ms var(--ease-standard)',
                    }}
                  />
                </Box>
              </Box>
            </Box>
          </Box>
        </Container>
      </Box>

      {/* MAIN CONTENT CONTAINER */}
      <Container maxWidth="xl" sx={{ mt: 3.5 }}>
        {/* 2. UNIFIED UP NEXT / SELECTED EPISODE ACTION CARD */}
        {!isMovie && activeCardEp && (progressPct < 100 || focusedEpisode) && (
          <Box
            className="dual-cue-card"
            sx={{
              mb: 3.5,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: { xs: 'column', md: 'row' },
              alignItems: { xs: 'stretch', md: 'center' },
              justifyContent: 'space-between',
              gap: 2.5,
              p: 2.25,
              position: 'relative',
              borderLeft: `4px solid ${focusedEpisode ? 'var(--brand-secondary)' : 'var(--brand-primary)'}`,
            }}
          >
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2.25}
              sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, minWidth: 0, flexGrow: 1 }}
            >
              {activeCardEp.stillPath && activeCardEp.stillPath !== 'Unknown' ? (
                <Box
                  sx={{
                    width: { xs: '100%', sm: 148 },
                    aspectRatio: '16 / 9',
                    borderRadius: 'var(--radius-sm)',
                    overflow: 'hidden',
                    flexShrink: 0,
                    backgroundColor: 'var(--surface-subblock)',
                    border: '1px solid var(--border-structural)',
                  }}
                >
                  <img
                    src={
                      activeCardEp.stillPath.startsWith('http')
                        ? activeCardEp.stillPath
                        : `https://image.tmdb.org/t/p/w300${activeCardEp.stillPath}`
                    }
                    alt={activeCardEp.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </Box>
              ) : (
                <Box
                  className="tabular-nums"
                  sx={{
                    width: 64,
                    height: 58,
                    borderRadius: 'var(--radius-md)',
                    flexShrink: 0,
                    backgroundColor: 'var(--surface-subblock)',
                    border: '1px solid var(--border-structural)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 0.3,
                  }}
                >
                  <Play size={14} style={{ color: focusedEpisode ? 'var(--brand-secondary)' : 'var(--brand-primary-text)' }} />
                  <Typography variant="caption" sx={{ fontSize: '0.67rem', fontWeight: 700, color: 'var(--text-secondary)', lineHeight: 1 }}>
                    {formatEpisodeCode(activeCardEp.season, activeCardEp.episode)}
                  </Typography>
                </Box>
              )}

              <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", mb: 0.6 }}>
                  <Box
                    sx={{
                      px: 1,
                      py: 0.25,
                      borderRadius: 'var(--radius-xs)',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                      backgroundColor: focusedEpisode
                        ? 'var(--brand-secondary-soft)'
                        : 'var(--brand-primary-soft)',
                      color: focusedEpisode ? 'var(--brand-secondary)' : 'var(--brand-primary-text)',
                      border: `1px solid ${focusedEpisode ? 'var(--brand-secondary-border)' : 'var(--brand-primary-border)'}`,
                    }}
                  >
                    {focusedEpisode ? t('selectedEpisodeLabel') : t('upNextLabel')}
                  </Box>

                  <Typography
                    variant="caption"
                    className="tabular-nums"
                    sx={{ fontWeight: 800, fontSize: '0.8rem', color: 'var(--text-primary)' }}
                  >
                    {formatEpisodeCode(activeCardEp.season, activeCardEp.episode)}
                  </Typography>

                  {activeCardEp.airDate && activeCardEp.airDate !== 'Unknown' && (
                    <Typography
                      variant="caption"
                      className="tabular-nums"
                      sx={{ color: 'var(--text-muted)', fontWeight: 600 }}
                    >
                      · {formatShortDate(activeCardEp.airDate)}
                    </Typography>
                  )}
                </Stack>

                <Typography
                  variant="h6"
                  noWrap
                  title={activeCardEp.title || t('tbaLabel')}
                  sx={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: '1.08rem',
                    color: 'var(--text-primary)',
                  }}
                >
                  {activeCardEp.title || t('tbaLabel')}
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", flexShrink: 0 }}>
              <Button
                variant="outlined"
                size="small"
                startIcon={<Sparkles size={15} />}
                onClick={() =>
                  setInsightsTarget({
                    seasonNumber: activeCardEp.season,
                    episodeId: activeCardEp.id,
                  })
                }
                sx={{
                  px: 1.75,
                  py: 1,
                  borderRadius: 'var(--radius-md)',
                  borderColor: 'var(--brand-secondary-border)',
                  backgroundColor: 'var(--brand-secondary-soft)',
                  color: 'var(--brand-secondary)',
                  whiteSpace: 'nowrap',
                }}
              >
                {t('insightsBtn')}
              </Button>

              <Button
                variant="contained"
                disabled={isActiveEpFuture}
                startIcon={
                  isActiveEpFuture ? (
                    <Calendar size={16} />
                  ) : isActiveEpWatched ? (
                    <CheckCircle2 size={16} />
                  ) : (
                    <Check size={16} />
                  )
                }
                onClick={() => {
                  if (!isActiveEpFuture) handleToggleEpisode(activeCardEp.id);
                }}
                sx={{
                  px: 2.25,
                  py: 1,
                  whiteSpace: 'nowrap',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: isActiveEpFuture
                    ? 'var(--surface-subblock)'
                    : isActiveEpWatched
                      ? 'var(--status-completed-bg)'
                      : 'var(--brand-primary)',
                  color: isActiveEpFuture
                    ? 'var(--text-muted)'
                    : isActiveEpWatched
                      ? 'var(--status-completed-fg)'
                      : 'var(--brand-primary-fg)',
                  border: `1px solid ${isActiveEpWatched ? 'var(--status-completed-border)' : 'transparent'}`,
                  '&:hover': {
                    backgroundColor: isActiveEpWatched
                      ? 'var(--status-completed-bg)'
                      : 'var(--brand-primary-hover)',
                  },
                }}
              >
                {isActiveEpFuture
                  ? `${t('premieresOn')} ${activeCardEp.airDate !== 'Unknown' ? formatShortDate(activeCardEp.airDate) : t('tbaLabel')}`
                  : isActiveEpWatched
                    ? t('unmarkAsWatched')
                    : t('markAsWatched')}
              </Button>

              {focusedEpisode && (
                <IconButton
                  size="small"
                  onClick={() => {
                    setFocusedEpisode(null);
                    setExpandedEpId(null);
                  }}
                  aria-label="Close selected episode"
                  sx={{
                    color: 'var(--text-secondary)',
                    backgroundColor: 'var(--surface-subblock)',
                    border: '1px solid var(--border-structural)',
                  }}
                >
                  <X size={16} />
                </IconButton>
              )}
            </Stack>
          </Box>
        )}

        {/* 3. TWO-COLUMN MAIN AREA */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 340px' },
            gap: 3,
            alignItems: 'start',
          }}
        >
          {/* LEFT COLUMN: Movie OR Seasons + Episodes + 1st-Level Series Community Notes */}
          <Stack spacing={3} sx={{ minWidth: 0 }}>
            {isMovie && movieEpisode ? (
              <Box className="dual-cue-card" sx={{ p: 3 }}>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={2} sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: "space-between" }}
                >
                  <Box>
                    <Typography
                      variant="h6"
                      sx={{ fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}
                    >
                      {show.name}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.5 }}>
                      {t('movieStatusCardDesc')}
                    </Typography>
                  </Box>

                  <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
                    <Button
                      variant="outlined"
                      startIcon={<Sparkles size={16} />}
                      onClick={() =>
                        setInsightsTarget({ seasonNumber: 1, episodeId: movieEpisode.id })
                      }
                      sx={{
                        borderColor: 'var(--brand-secondary-border)',
                        backgroundColor: 'var(--brand-secondary-soft)',
                        color: 'var(--brand-secondary)',
                      }}
                    >
                      {t('insightsMovieBtn')}
                    </Button>

                    <Button
                      variant="contained"
                      disabled={isFutureDate(movieEpisode.airDate)}
                      startIcon={movieEpisode.watched ? <CheckCircle2 size={17} /> : <Check size={17} />}
                      onClick={() => handleToggleEpisode(movieEpisode.id)}
                      sx={{
                        px: 2.5,
                        backgroundColor: movieEpisode.watched
                          ? 'var(--status-completed-bg)'
                          : 'var(--brand-primary)',
                        color: movieEpisode.watched
                          ? 'var(--status-completed-fg)'
                          : 'var(--brand-primary-fg)',
                        border: `1px solid ${movieEpisode.watched ? 'var(--status-completed-border)' : 'transparent'}`,
                      }}
                    >
                      {movieEpisode.watched ? t('unmarkMovieWatched') : t('markMovieWatched')}
                    </Button>
                  </Stack>
                </Stack>
              </Box>
            ) : (
              <Box className="dual-cue-card" sx={{ overflow: 'hidden' }}>
                {/* Clean Season Selector Pills + Split Watch-Date Button + Season Notes Toggle */}
                <Box sx={{ p: { xs: 2, sm: 2.5 }, borderBottom: '1px solid var(--border-subtle)' }}>
                  <Stack
                    direction={{ xs: 'column', md: 'row' }}
                    spacing={1.5} sx={{ alignItems: { xs: 'flex-start', md: 'center' }, justifyContent: "space-between" }}
                  >
                    <Stack direction="row" spacing={0.85} useFlexGap sx={{ flexWrap: "wrap" }}>
                      {show.seasons.map((season, idx) => {
                        const active = idx === selectedSeasonIdx;
                        const sWatched = season.episodes.filter((e) => e.watched).length;
                        const sTotal = season.episodes.length;
                        const sDone = sTotal > 0 && sWatched === sTotal;
                        const label =
                          season.seasonNumber === 0
                            ? t('specialsLabel')
                            : `${t('seasonLabel')} ${season.seasonNumber}`;

                        return (
                          <Box
                            key={season.seasonNumber}
                            component="button"
                            type="button"
                            onClick={() => {
                              setSelectedSeasonIdx(idx);
                              setExpandedEpId(null);
                            }}
                            sx={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 0.7,
                              px: 1.45,
                              py: 0.72,
                              borderRadius: 'var(--radius-pill)',
                              fontFamily: 'var(--font-sans)',
                              fontSize: '0.82rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              border: `1px solid ${active ? 'var(--brand-secondary-border)' : 'var(--border-structural)'}`,
                              backgroundColor: active
                                ? 'var(--brand-secondary-soft)'
                                : 'var(--surface-subblock)',
                              color: active ? 'var(--brand-secondary)' : 'var(--text-secondary)',
                              transition: 'all 0.16s ease',
                              '&:hover': {
                                borderColor: 'var(--border-strong)',
                                color: active ? 'var(--brand-secondary)' : 'var(--text-primary)',
                              },
                            }}
                          >
                            <span>{label}</span>
                            <Box
                              component="span"
                              className="tabular-nums"
                              sx={{
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                color: sDone ? 'var(--status-completed-fg)' : 'inherit',
                                opacity: sDone ? 1 : 0.8,
                              }}
                            >
                              {sWatched}/{sTotal}
                            </Box>
                          </Box>
                        );
                      })}
                    </Stack>

                    {/* Season Actions: Check-in Split Button OR Completed + Adjust Dates */}
                    {currentSeason && (
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", flexShrink: 0 }}>
                        {/* Season-level Social Notes Toggle */}
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<MessageSquareText size={14} />}
                          onClick={() => setSeasonNotesOpen((prev) => !prev)}
                          sx={{
                            borderRadius: 'var(--radius-pill)',
                            px: 1.4,
                            borderColor: seasonNotesOpen
                              ? 'var(--brand-secondary-border)'
                              : 'var(--border-structural)',
                            backgroundColor: seasonNotesOpen
                              ? 'var(--brand-secondary-soft)'
                              : 'var(--surface-subblock)',
                            color: seasonNotesOpen
                              ? 'var(--brand-secondary)'
                              : 'var(--text-secondary)',
                          }}
                        >
                          {t('notesSeasonTitle')}
                          {currentSeason.noteCount > 0 && (
                            <Box component="span" className="tabular-nums" sx={{ ml: 0.65, fontWeight: 800 }}>
                              ({currentSeason.noteCount})
                            </Box>
                          )}
                        </Button>

                        {isCurrentSeasonFuture ? (
                          <Box
                            sx={{
                              px: 1.4,
                              py: 0.6,
                              borderRadius: 'var(--radius-pill)',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              backgroundColor: 'var(--surface-subblock)',
                              border: '1px solid var(--border-structural)',
                              color: 'var(--text-muted)',
                            }}
                          >
                            {t('unreleasedLabel')}
                          </Box>
                        ) : isSeasonFullyWatched ? (
                          <>
                            <Box
                              sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 0.65,
                                px: 1.35,
                                py: 0.6,
                                borderRadius: 'var(--radius-pill)',
                                fontSize: '0.76rem',
                                fontWeight: 700,
                                backgroundColor: 'var(--status-completed-bg)',
                                border: '1px solid var(--status-completed-border)',
                                color: 'var(--status-completed-fg)',
                              }}
                            >
                              <CheckCheck size={14} />
                              {t('seasonCompleted')}
                            </Box>
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<CalendarClock size={14} />}
                              endIcon={<ChevronDown size={14} />}
                              onClick={(e) =>
                                setDateMenuState({
                                  anchor: e.currentTarget,
                                  target: 'seasonAdjust',
                                })
                              }
                              sx={{
                                borderRadius: 'var(--radius-pill)',
                                px: 1.4,
                                borderColor: 'var(--border-structural)',
                                backgroundColor: 'var(--surface-subblock)',
                                color: 'var(--text-primary)',
                              }}
                            >
                              {t('watchDateAdjustSeason')}
                            </Button>
                          </>
                        ) : (
                          /* Split Button: Primary marks today, chevron chooses AirDate / Custom / Off-timeline */
                          <Box
                            sx={{
                              display: 'inline-flex',
                              borderRadius: 'var(--radius-pill)',
                              overflow: 'hidden',
                              border: '1px solid var(--brand-secondary-border)',
                              backgroundColor: 'var(--brand-secondary-soft)',
                            }}
                          >
                            <Button
                              size="small"
                              startIcon={<CheckCheck size={15} />}
                              onClick={() => handleMarkSeasonWatched('now')}
                              sx={{
                                borderRadius: 0,
                                px: 1.5,
                                color: 'var(--brand-secondary)',
                                '&:hover': { backgroundColor: 'var(--brand-secondary-soft)' },
                              }}
                            >
                              {t('markSeasonWatched')}
                            </Button>
                            <IconButton
                              size="small"
                              aria-label="Choose watch date mode for season"
                              onClick={(e) =>
                                setDateMenuState({
                                  anchor: e.currentTarget,
                                  target: 'seasonCheckIn',
                                })
                              }
                              sx={{
                                borderRadius: 0,
                                px: 1,
                                borderLeft: '1px solid var(--brand-secondary-border)',
                                color: 'var(--brand-secondary)',
                                '&:hover': { backgroundColor: 'var(--brand-secondary-soft)' },
                              }}
                            >
                              <ChevronDown size={15} />
                            </IconButton>
                          </Box>
                        )}
                      </Stack>
                    )}
                  </Stack>

                  {/* Collapsible 2nd-Level Season Notes Panel */}
                  {currentSeason && (
                    <Collapse in={seasonNotesOpen} timeout={200} unmountOnExit>
                      <Box
                        sx={{
                          mt: 2.25,
                          pt: 2.25,
                          borderTop: '1px solid var(--border-subtle)',
                        }}
                      >
                        <MediaNotesPanel
                          showId={show.id}
                          scope="season"
                          seasonNumber={currentSeason.seasonNumber}
                          title={
                            currentSeason.seasonNumber === 0
                              ? `${t('notesSeasonTitle')} (${t('specialsLabel')})`
                              : `${t('notesSeasonTitle')} ${currentSeason.seasonNumber}`
                          }
                          compact
                          onNotesCountChange={() => loadShow(true)}
                        />
                      </Box>
                    </Collapse>
                  )}
                </Box>

                {/* Episodes List */}
                <Box sx={{ p: { xs: 1.25, sm: 1.75 } }}>
                  <Stack spacing={1}>
                    {currentSeason?.episodes.map((ep) => {
                      const isFuture = isFutureDate(ep.airDate);
                      const isExpanded = expandedEpId === ep.id;

                      return (
                        <Box
                          key={ep.id}
                          sx={{
                            borderRadius: 'var(--radius-md)',
                            backgroundColor: isExpanded
                              ? 'var(--surface-subblock)'
                              : 'var(--surface-card)',
                            border: `1px solid ${isExpanded ? 'var(--border-strong)' : 'var(--border-subtle)'}`,
                            transition: 'border-color 0.16s ease, background-color 0.16s ease',
                            overflow: 'hidden',
                            '&:hover': {
                              borderColor: 'var(--border-structural)',
                              backgroundColor: 'var(--surface-subblock)',
                            },
                          }}
                        >
                          <Box
                            onClick={() => {
                              const nextExpanded = !isExpanded;
                              setExpandedEpId(nextExpanded ? ep.id : null);
                              setFocusedEpisode(
                                nextExpanded
                                  ? {
                                      ...ep,
                                      season: currentSeason.seasonNumber,
                                      episode: ep.episodeNumber,
                                    }
                                  : null,
                              );
                            }}
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: { xs: 1.25, sm: 2 },
                              px: { xs: 1.5, sm: 2 },
                              py: 1.4,
                              cursor: 'pointer',
                            }}
                          >
                            <Box
                              className="tabular-nums"
                              sx={{
                                width: 34,
                                height: 34,
                                borderRadius: 'var(--radius-sm)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                fontWeight: 800,
                                fontSize: '0.84rem',
                                backgroundColor: ep.watched
                                  ? 'var(--status-completed-bg)'
                                  : 'var(--surface-subblock)',
                                border: `1px solid ${ep.watched ? 'var(--status-completed-border)' : 'var(--border-structural)'}`,
                                color: ep.watched
                                  ? 'var(--status-completed-fg)'
                                  : 'var(--text-secondary)',
                              }}
                            >
                              {String(ep.episodeNumber).padStart(2, '0')}
                            </Box>

                            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                              <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                                <Typography
                                  variant="body2"
                                  sx={{ fontWeight: 700,
                                    color: ep.watched ? 'var(--text-secondary)' : 'var(--text-primary)',
                                    fontSize: '0.94rem',
                                  }}
                                >
                                  {ep.title || `Episode ${ep.episodeNumber}`}
                                </Typography>

                                {isFuture && (
                                  <Box
                                    sx={{
                                      px: 0.85,
                                      py: 0.15,
                                      borderRadius: 'var(--radius-xs)',
                                      fontSize: '0.67rem',
                                      fontWeight: 700,
                                      backgroundColor: 'var(--status-plan-bg)',
                                      color: 'var(--status-plan-fg)',
                                      border: '1px solid var(--status-plan-border)',
                                    }}
                                  >
                                    {t('comingSoonLabel')}
                                  </Box>
                                )}

                                {ep.noteCount > 0 && (
                                  <Box
                                    className="tabular-nums"
                                    sx={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 0.35,
                                      px: 0.75,
                                      py: 0.12,
                                      borderRadius: 'var(--radius-pill)',
                                      fontSize: '0.67rem',
                                      fontWeight: 700,
                                      backgroundColor: 'var(--brand-secondary-soft)',
                                      color: 'var(--brand-secondary)',
                                      border: '1px solid var(--brand-secondary-border)',
                                    }}
                                  >
                                    <MessageSquareText size={10} />
                                    {ep.noteCount}
                                  </Box>
                                )}
                              </Stack>

                              <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", flexWrap: "wrap", mt: 0.35 }}>
                                <Typography
                                  variant="caption"
                                  className="tabular-nums"
                                  sx={{ color: 'var(--text-muted)', fontWeight: 600 }}
                                >
                                  {ep.airDate && ep.airDate !== 'Unknown'
                                    ? formatShortDate(ep.airDate)
                                    : t('tbaLabel')}
                                </Typography>

                                {ep.runtime > 0 && (
                                  <Typography
                                    variant="caption"
                                    className="tabular-nums"
                                    sx={{ color: 'var(--text-muted)', fontWeight: 600 }}
                                  >
                                    · {ep.runtime} min
                                  </Typography>
                                )}

                                {ep.watched && (
                                  <Typography
                                    variant="caption"
                                    className="tabular-nums"
                                    sx={{ color: 'var(--status-completed-fg)', fontWeight: 600, fontSize: '0.7rem' }}
                                  >
                                    ·{' '}
                                    {ep.excludeFromTimeline
                                      ? t('watchDateOffTimeline')
                                      : `${t('watchDateWatchedOn')} ${formatShortDate(ep.watchedAt || undefined)}`}
                                  </Typography>
                                )}
                              </Stack>
                            </Box>

                            <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", flexShrink: 0 }}>
                              <Tooltip title={t('insightsBtn')} arrow>
                                <IconButton
                                  size="small"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setInsightsTarget({
                                      seasonNumber: currentSeason.seasonNumber,
                                      episodeId: ep.id,
                                    });
                                  }}
                                  aria-label={t('insightsBtn')}
                                  sx={{
                                    width: 34,
                                    height: 34,
                                    borderRadius: 'var(--radius-pill)',
                                    backgroundColor: 'var(--brand-secondary-soft)',
                                    border: '1px solid var(--brand-secondary-border)',
                                    color: 'var(--brand-secondary)',
                                    '&:hover': {
                                      borderColor: 'var(--brand-secondary)',
                                    },
                                  }}
                                >
                                  <Sparkles size={15} />
                                </IconButton>
                              </Tooltip>

                              <Tooltip
                                title={
                                  isFuture
                                    ? t('comingSoonLabel')
                                    : ep.watched
                                      ? t('unmarkAsWatched')
                                      : t('markAsWatched')
                                }
                                arrow
                              >
                                <span>
                                  <IconButton
                                    size="small"
                                    disabled={isFuture}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (!isFuture) handleToggleEpisode(ep.id);
                                    }}
                                    aria-label={ep.watched ? t('unmarkAsWatched') : t('markAsWatched')}
                                    sx={{
                                      width: 36,
                                      height: 36,
                                      borderRadius: 'var(--radius-pill)',
                                      backgroundColor: ep.watched
                                        ? 'var(--status-completed-bg)'
                                        : 'var(--surface-card)',
                                      border: `1.5px solid ${
                                        isFuture
                                          ? 'var(--border-subtle)'
                                          : ep.watched
                                            ? 'var(--status-completed-fg)'
                                            : 'var(--border-strong)'
                                      }`,
                                      color: isFuture
                                        ? 'var(--text-muted)'
                                        : ep.watched
                                          ? 'var(--status-completed-fg)'
                                          : 'var(--text-secondary)',
                                      '&:hover': {
                                        borderColor: 'var(--status-completed-fg)',
                                        color: 'var(--status-completed-fg)',
                                        backgroundColor: 'var(--status-completed-bg)',
                                      },
                                    }}
                                  >
                                    {ep.watched ? (
                                      <CheckCircle2 size={18} strokeWidth={2.2} />
                                    ) : (
                                      <Circle size={17} strokeWidth={2} />
                                    )}
                                  </IconButton>
                                </span>
                              </Tooltip>

                              <Box sx={{ color: 'var(--text-muted)', display: 'flex' }}>
                                {isExpanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                              </Box>
                            </Stack>
                          </Box>

                          {/* Expandable Episode Quick Preview + Raio-X Button + Watch Date Picker */}
                          <Collapse in={isExpanded} timeout={180} unmountOnExit>
                            <Box
                              sx={{
                                px: { xs: 1.75, sm: 2.25 },
                                pb: 2,
                                pt: 1.5,
                                borderTop: '1px solid var(--border-subtle)',
                                display: 'grid',
                                gridTemplateColumns: { xs: '1fr', sm: '190px minmax(0, 1fr)' },
                                gap: 2,
                                alignItems: 'start',
                              }}
                            >
                              <Box
                                sx={{
                                  width: '100%',
                                  aspectRatio: '16 / 9',
                                  borderRadius: 'var(--radius-sm)',
                                  overflow: 'hidden',
                                  backgroundColor: 'var(--surface-card)',
                                  border: '1px solid var(--border-structural)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                {ep.stillPath && ep.stillPath !== 'Unknown' ? (
                                  <img
                                    src={
                                      ep.stillPath.startsWith('http')
                                        ? ep.stillPath
                                        : `https://image.tmdb.org/t/p/w500${ep.stillPath}`
                                    }
                                    alt={ep.title}
                                    loading="lazy"
                                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                  />
                                ) : (
                                  <Play size={22} style={{ color: 'var(--text-muted)' }} />
                                )}
                              </Box>

                              <Box>
                                <Typography
                                  variant="body2"
                                  sx={{ color: 'var(--text-secondary)', lineHeight: 1.65, mb: 1.5 }}
                                >
                                  {ep.overview && ep.overview !== 'Unknown'
                                    ? ep.overview
                                    : t('noOverviewEpisode')}
                                </Typography>

                                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
                                  <Button
                                    size="small"
                                    variant="contained"
                                    startIcon={<Sparkles size={14} />}
                                    onClick={() =>
                                      setInsightsTarget({
                                        seasonNumber: currentSeason.seasonNumber,
                                        episodeId: ep.id,
                                      })
                                    }
                                    sx={{
                                      backgroundColor: 'var(--brand-primary)',
                                      color: 'var(--brand-primary-fg)',
                                      '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                                    }}
                                  >
                                    {t('insightsBtn')}
                                  </Button>

                                  {!isFuture && (
                                    <Button
                                      size="small"
                                      variant="outlined"
                                      startIcon={<CalendarClock size={14} />}
                                      onClick={(e) =>
                                        setDateMenuState({
                                          anchor: e.currentTarget,
                                          target: 'episodeAdjust',
                                          episodeId: ep.id,
                                          defaultDate: ep.airDate,
                                        })
                                      }
                                      sx={{
                                        borderColor: 'var(--border-structural)',
                                        backgroundColor: 'var(--surface-card)',
                                        color: 'var(--text-primary)',
                                      }}
                                    >
                                      {t('watchDateAdjustEpisode')}
                                    </Button>
                                  )}
                                </Stack>
                              </Box>
                            </Box>
                          </Collapse>
                        </Box>
                      );
                    })}
                  </Stack>
                </Box>
              </Box>
            )}

            {/* 1st-Level Series / Movie Social Notes & Community Panel */}
            <MediaNotesPanel
              showId={show.id}
              scope="show"
              onNotesCountChange={() => {}}
            />
          </Stack>

          {/* RIGHT SIDEBAR: My Tracking + Retroactive Date Tool + Show Info */}
          <Box
            sx={{
              position: { lg: 'sticky' },
              top: { lg: 'calc(var(--navbar-height) + 20px)' },
              display: 'flex',
              flexDirection: 'column',
              gap: 2.5,
            }}
          >
            {/* Card 1: My Tracking */}
            <Box className="dual-cue-card" sx={{ p: 2.25 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.75 }}>
                <SlidersHorizontal size={16} style={{ color: 'var(--brand-primary-text)' }} />
                <Typography
                  variant="subtitle1"
                  sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}
                >
                  {t('myTrackingTitle')}
                </Typography>
              </Stack>

              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  fontWeight: 700,
                  fontSize: '0.68rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: 'var(--text-muted)',
                  mb: 0.9,
                }}
              >
                {t('yourStatusLabel')}
              </Typography>

              {/* Clean balanced 5-row status list (eliminates orphan 5th item in 2-col grid) */}
              <Stack spacing={0.6} sx={{ mb: 2.25 }}>
                {USER_STATUS_ORDER.map((st) => {
                  const spec = STATUS_STYLES[st];
                  const Icon = spec.icon;
                  const active = show.userStatus === st;
                  return (
                    <Box
                      key={st}
                      component="button"
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleStatusChange(st)}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        width: '100%',
                        px: 1.25,
                        py: 0.78,
                        borderRadius: 'var(--radius-sm)',
                        cursor: 'pointer',
                        fontFamily: 'var(--font-sans)',
                        fontSize: '0.82rem',
                        fontWeight: active ? 700 : 500,
                        border: `1px solid ${active ? spec.border : 'var(--border-subtle)'}`,
                        backgroundColor: active ? spec.bg : 'var(--surface-subblock)',
                        color: active ? spec.fg : 'var(--text-secondary)',
                        transition: 'all var(--duration-fast) var(--ease-standard)',
                        '&:hover': {
                          borderColor: spec.border,
                          color: active ? spec.fg : 'var(--text-primary)',
                        },
                      }}
                    >
                      <Stack direction="row" spacing={0.9} sx={{ alignItems: 'center', minWidth: 0 }}>
                        <Icon size={14} style={{ color: spec.fg, flexShrink: 0 }} />
                        <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {translateStatus(st)}
                        </Box>
                      </Stack>
                      {active && <Check size={14} style={{ color: spec.fg, flexShrink: 0 }} />}
                    </Box>
                  );
                })}
              </Stack>

              <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 0.85 }}>
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.07em',
                    color: 'var(--text-muted)',
                  }}
                >
                  {t('yourRatingLabel')}
                </Typography>

                {show.rating !== null && (
                  <Button
                    size="small"
                    onClick={() => handleRatingChange(null)}
                    sx={{ minWidth: 'auto', p: 0.25, px: 0.75, fontSize: '0.7rem', color: 'var(--text-muted)' }}
                  >
                    {t('actionClearRating')}
                  </Button>
                )}
              </Stack>

              <Box
                className="dual-cue-subblock"
                sx={{
                  p: 1.25,
                  mb: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Stack direction="row" spacing={0.35}>
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = (show.rating ?? 0) >= star;
                    return (
                      <IconButton
                        key={star}
                        size="small"
                        onClick={() => handleRatingChange(show.rating === star ? null : star)}
                        aria-label={`Rate ${star} stars`}
                        sx={{
                          p: 0.65,
                          color: filled ? 'var(--accent-rating)' : 'var(--text-muted)',
                          '&:hover': {
                            color: 'var(--accent-rating)',
                            backgroundColor: 'var(--accent-rating-soft)',
                          },
                        }}
                      >
                        <Star size={20} fill={filled ? 'currentColor' : 'none'} />
                      </IconButton>
                    );
                  })}
                </Stack>

                <Typography
                  variant="body2"
                  className="tabular-nums"
                  sx={{
                    fontWeight: 800,
                    color: show.rating ? 'var(--accent-rating)' : 'var(--text-muted)',
                    fontSize: '0.88rem',
                  }}
                >
                  {show.rating ? `${show.rating.toFixed(1)} / 5` : '—'}
                </Typography>
              </Box>

              {/* Whole-Show Retroactive Watch Date Adjustment */}
              {show.watchState.watchedCount > 0 && (
                <Button
                  fullWidth
                  size="small"
                  variant="outlined"
                  startIcon={<CalendarClock size={14} />}
                  endIcon={<ChevronDown size={14} />}
                  onClick={(e) =>
                    setDateMenuState({
                      anchor: e.currentTarget,
                      target: 'showAdjust',
                      defaultDate: show.firstAirDate,
                    })
                  }
                  sx={{
                    mb: 1.5,
                    px: 1.35,
                    py: 0.85,
                    justifyContent: 'space-between',
                    textAlign: 'left',
                    fontSize: '0.76rem',
                    lineHeight: 1.25,
                    borderColor: 'var(--border-structural)',
                    backgroundColor: 'var(--surface-subblock)',
                    color: 'var(--text-primary)',
                    '& .MuiButton-startIcon': { mr: 0.85 },
                    '&:hover': { borderColor: 'var(--border-strong)', backgroundColor: 'var(--surface-subblock-hover)' },
                  }}
                >
                  <Box component="span" sx={{ flexGrow: 1, textAlign: 'left' }}>
                    {t('watchDateAdjustShow')}
                  </Box>
                </Button>
              )}

              <Divider sx={{ my: 1.5, borderColor: 'var(--border-subtle)' }} />

              <Button
                fullWidth
                size="small"
                variant="outlined"
                startIcon={<Trash2 size={15} />}
                onClick={handleRemove}
                sx={{
                  borderColor: 'var(--status-dropped-border)',
                  color: 'var(--status-dropped-fg)',
                  backgroundColor: 'var(--status-dropped-bg)',
                  '&:hover': {
                    borderColor: 'var(--status-dropped-fg)',
                    backgroundColor: 'var(--status-dropped-bg)',
                  },
                }}
              >
                {t('actionRemove')}
              </Button>
            </Box>

            {/* Card 2: Show Info */}
            <Box className="dual-cue-card" sx={{ p: 2.25 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.75 }}>
                <Info size={16} style={{ color: 'var(--brand-secondary)' }} />
                <Typography
                  variant="subtitle1"
                  sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}
                >
                  {t('showInfoTitle')}
                </Typography>
              </Stack>

              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, mb: 2 }}>
                <Box className="dual-cue-subblock" sx={{ p: 1.2 }}>
                  <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>
                    {t('timeWatchedLabel')}
                  </Typography>
                  <Typography variant="body2" className="tabular-nums" sx={{ fontWeight: 700, color: 'var(--text-primary)', mt: 0.25 }}>
                    {formatDuration(show.watchedMinutes)}
                  </Typography>
                </Box>

                <Box className="dual-cue-subblock" sx={{ p: 1.2 }}>
                  <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>
                    {t('episodesCountLabel')}
                  </Typography>
                  <Typography variant="body2" className="tabular-nums" sx={{ fontWeight: 700, color: 'var(--text-primary)', mt: 0.25 }}>
                    {show.watchState.watchedCount} / {show.totalEpisodes}
                  </Typography>
                </Box>

                <Box className="dual-cue-subblock" sx={{ p: 1.2 }}>
                  <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>
                    {t('firstAirLabel')}
                  </Typography>
                  <Typography variant="body2" className="tabular-nums" sx={{ fontWeight: 600, color: 'var(--text-primary)', mt: 0.25, fontSize: '0.8rem' }}>
                    {show.firstAirDate ? formatShortDate(show.firstAirDate) : t('unknownLabel')}
                  </Typography>
                </Box>

                <Box className="dual-cue-subblock" sx={{ p: 1.2 }}>
                  <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>
                    {t('runtimeLabel')}
                  </Typography>
                  <Typography variant="body2" className="tabular-nums" sx={{ fontWeight: 600, color: 'var(--text-primary)', mt: 0.25, fontSize: '0.8rem' }}>
                    {computedRuntime ?? '—'}
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ mb: 2 }}>
                <Typography
                  variant="caption"
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.6,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.07em',
                    color: 'var(--text-muted)',
                    mb: 0.85,
                  }}
                >
                  <Layers size={12} />
                  {t('networksLabel')}
                </Typography>
                {networkList.length > 0 ? (
                  <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.75 }}>
                    {networkList.map((net) => (
                      <Box
                        key={net}
                        sx={{
                          px: 1.15,
                          py: 0.4,
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          backgroundColor: 'var(--surface-subblock)',
                          border: '1px solid var(--border-structural)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {net}
                      </Box>
                    ))}
                  </Stack>
                ) : (
                  <Typography variant="body2" sx={{ color: 'var(--text-muted)' }}>
                    {t('unknownLabel')}
                  </Typography>
                )}
              </Box>

              <Box>
                <Typography
                  variant="caption"
                  sx={{
                    display: 'block',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.07em',
                    color: 'var(--text-muted)',
                    mb: 0.85,
                  }}
                >
                  {t('genresLabel')}
                </Typography>
                {genreList.length > 0 ? (
                  <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.75 }}>
                    {genreList.map((genre) => (
                      <Box
                        key={genre}
                        sx={{
                          px: 1.15,
                          py: 0.4,
                          borderRadius: 'var(--radius-pill)',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          backgroundColor: 'var(--brand-secondary-soft)',
                          border: '1px solid var(--brand-secondary-border)',
                          color: 'var(--brand-secondary)',
                        }}
                      >
                        {translateGenre(genre)}
                      </Box>
                    ))}
                  </Stack>
                ) : (
                  <Typography variant="body2" sx={{ color: 'var(--text-muted)' }}>
                    —
                  </Typography>
                )}
              </Box>
            </Box>
          </Box>
        </Box>
      </Container>

      {/* Shared Watch Date Selector Menu */}
      <WatchDateMenu
        anchorEl={dateMenuState.anchor}
        open={Boolean(dateMenuState.anchor)}
        onClose={() => setDateMenuState((prev) => ({ ...prev, anchor: null }))}
        defaultDate={dateMenuState.defaultDate}
        onSelect={(mode, customDate) => {
          if (dateMenuState.target === 'seasonCheckIn') {
            handleMarkSeasonWatched(mode, customDate);
          } else if (dateMenuState.target === 'episodeAdjust' && dateMenuState.episodeId) {
            handleToggleEpisode(dateMenuState.episodeId, mode, customDate, true);
          } else if (dateMenuState.target === 'seasonAdjust' || dateMenuState.target === 'showAdjust') {
            handleAdjustWatchDates(dateMenuState.target, mode, customDate);
          }
        }}
      />

      {/* Episode / Movie Deep-Dive X-Ray Viewer (Drawer <-> Modal Switcher) */}
      <EpisodeInsightsViewer
        open={Boolean(insightsTarget && insightsEpisode)}
        onClose={() => setInsightsTarget(null)}
        showId={show.id}
        mediaType={show.mediaType}
        seasonNumber={insightsTarget?.seasonNumber ?? 1}
        episode={insightsEpisode}
        onToggleWatch={handleToggleEpisode}
        onNotesUpdated={() => loadShow(true)}
      />
    </Box>
  );
}
