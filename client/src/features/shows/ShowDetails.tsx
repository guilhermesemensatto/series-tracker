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
  Play,
  SlidersHorizontal,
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
} from '../../lib/types/shows';
import { STATUS_STYLES, USER_STATUS_ORDER, formatEpisodeCode } from './showStatusConfig';
import { useI18n } from '../../app/i18n/i18nContext';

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
  const [selectedSeasonIdx, setSelectedSeasonIdx] = useState(0);
  const [expandedEpId, setExpandedEpId] = useState<number | null>(null);
  const [focusedEpisode, setFocusedEpisode] = useState<FocusedEpisode | null>(null);
  const [seasonInitialized, setSeasonInitialized] = useState(false);

  const loadShow = useCallback(
    (preserveTab = false) => {
      if (!id) return;
      Shows.details(id)
        .then((data) => {
          setShow(data);
          if (!preserveTab) {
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
        })
        .catch(() => {
          toast.error(t('toastLoadError'));
        })
        .finally(() => setLoading(false));
    },
    [id, t],
  );

  useEffect(() => {
    setLoading(true);
    setSeasonInitialized(false);
    setExpandedEpId(null);
    setFocusedEpisode(null);
    loadShow(false);
  }, [id, loadShow]);

  const handleToggleEpisode = (episodeId: number) => {
    if (!show || !id) return;

    // Optimistic update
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

    Shows.checkIn(parseInt(id, 10), episodeId)
      .then(() => loadShow(true))
      .catch(() => {
        toast.error(t('toastSyncError'));
        loadShow(true);
      });
  };

  const handleMarkSeasonWatched = () => {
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

    Shows.checkInSeason(parseInt(id, 10), currentSeason.seasonNumber)
      .then(() => {
        toast.success(t('toastSeasonMarked'));
        loadShow(true);
      })
      .catch(() => {
        toast.error(t('toastSyncError'));
        loadShow(true);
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

  if (loading && !seasonInitialized) {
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
          <Typography variant="h5" fontWeight={800} sx={{ color: 'var(--text-primary)' }}>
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

  return (
    <Box sx={{ minHeight: 'calc(100vh - var(--navbar-height))', pb: 10 }}>
      {/* 1. FULL-BLEED HERO BANNER WITH MULTI-LAYER WCAG AA SCRIM */}
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          overflow: 'hidden',
          backgroundColor: '#070a14',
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
              transform: 'scale(1.02)',
            }}
          />
        )}

        {/* Layer 1: Full-surface dim wash preventing bright white backdrops (e.g. Westworld) from breaking white text */}
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            backgroundColor: 'rgba(7, 10, 20, 0.56)',
          }}
        />

        {/* Layer 2: Horizontal editorial scrim behind poster & typography */}
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(90deg, rgba(7, 10, 20, 0.94) 0%, rgba(7, 10, 20, 0.8) 54%, rgba(7, 10, 20, 0.42) 100%)',
          }}
        />

        {/* Layer 3: Bottom transition fade */}
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(7, 10, 20, 0.35) 0%, rgba(7, 10, 20, 0.15) 45%, rgba(7, 10, 20, 0.96) 100%)',
          }}
        />

        <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 2, pt: 3, pb: { xs: 4, md: 5.5 } }}>
          {/* Breadcrumb Back Action */}
          <Button
            component={Link}
            to="/dashboard"
            size="small"
            startIcon={<ArrowLeft size={16} />}
            sx={{
              mb: 3,
              px: 1.5,
              py: 0.65,
              borderRadius: 'var(--radius-pill)',
              color: '#f1f5f9',
              backgroundColor: 'rgba(11, 16, 29, 0.72)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255, 255, 255, 0.22)',
              '&:hover': {
                backgroundColor: 'rgba(11, 16, 29, 0.92)',
                borderColor: 'rgba(255, 255, 255, 0.42)',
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
            {/* Strict 2:3 Poster */}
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

            {/* Hero Metadata & Progress */}
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
                {/* User Tracking Status Badge */}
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

                {/* Media Type Pill */}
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

                {/* TMDB Release Status */}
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

                {show.runTime && show.runTime !== 'm' && (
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
                    {show.runTime}
                  </Box>
                )}
              </Stack>

              {/* Title + Quick Favorite Toggle */}
              <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1.5 }}>
                <Typography
                  variant="h2"
                  component="h1"
                  sx={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 800,
                    fontSize: { xs: '1.9rem', sm: '2.5rem', md: '3rem' },
                    lineHeight: 1.08,
                    color: '#ffffff',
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
                      width: 40,
                      height: 40,
                      flexShrink: 0,
                      backgroundColor: 'rgba(11, 16, 29, 0.78)',
                      border: `1px solid ${show.isFavorite ? '#fbbf24' : 'rgba(255, 255, 255, 0.28)'}`,
                      color: show.isFavorite ? '#fbbf24' : '#f1f5f9',
                      '&:hover': {
                        backgroundColor: 'rgba(11, 16, 29, 0.95)',
                        color: '#fbbf24',
                      },
                    }}
                  >
                    <Star size={19} fill={show.isFavorite ? 'currentColor' : 'none'} />
                  </IconButton>
                </Tooltip>
              </Stack>

              <Typography
                variant="body1"
                sx={{
                  color: '#e2e8f0',
                  maxWidth: 780,
                  lineHeight: 1.65,
                  fontSize: { xs: '0.95rem', md: '1.02rem' },
                  mb: 3,
                }}
              >
                {show.overview || t('noOverviewShow')}
              </Typography>

              {/* Master Progress Bar */}
              <Box sx={{ maxWidth: 520 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 0.9 }}>
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      color: '#67e8f9',
                    }}
                  >
                    {t('overallProgress')}
                  </Typography>
                  <Typography
                    variant="body2"
                    className="tabular-nums"
                    sx={{ fontWeight: 800, color: '#ffffff' }}
                  >
                    {show.watchState.watchedCount} / {show.totalEpisodes} ({progressPct}%)
                  </Typography>
                </Stack>
                <Box
                  sx={{
                    width: '100%',
                    height: 9,
                    borderRadius: 'var(--radius-pill)',
                    backgroundColor: 'rgba(255, 255, 255, 0.2)',
                    overflow: 'hidden',
                  }}
                >
                  <Box
                    sx={{
                      height: '100%',
                      width: `${progressPct}%`,
                      borderRadius: 'var(--radius-pill)',
                      backgroundColor: progressPct === 100 ? '#34d399' : '#22d3ee',
                      transition: 'width 0.35s var(--ease-standard)',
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
        {/* 2. UNIFIED UP NEXT / SELECTED EPISODE ACTION CARD (Zero broken stripes, single-row CTA) */}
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
              alignItems={{ xs: 'flex-start', sm: 'center' }}
              spacing={2.25}
              sx={{ minWidth: 0, flexGrow: 1 }}
            >
              {/* Strict 16:9 Episode Still */}
              <Box
                sx={{
                  width: { xs: '100%', sm: 148 },
                  aspectRatio: '16 / 9',
                  borderRadius: 'var(--radius-sm)',
                  overflow: 'hidden',
                  flexShrink: 0,
                  backgroundColor: 'var(--surface-subblock)',
                  border: '1px solid var(--border-structural)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {activeCardEp.stillPath && activeCardEp.stillPath !== 'Unknown' ? (
                  <img
                    src={
                      activeCardEp.stillPath.startsWith('http')
                        ? activeCardEp.stillPath
                        : `https://image.tmdb.org/t/p/w300${activeCardEp.stillPath}`
                    }
                    alt={activeCardEp.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                ) : (
                  <Play size={22} style={{ color: 'var(--text-muted)' }} />
                )}
              </Box>

              <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap" sx={{ mb: 0.6 }}>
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
                    sx={{
                      fontWeight: 800,
                      fontSize: '0.8rem',
                      color: 'var(--text-primary)',
                    }}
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

            <Stack direction="row" alignItems="center" spacing={1} sx={{ flexShrink: 0 }}>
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
                  px: 2.5,
                  py: 1.05,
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
                    '&:hover': { color: 'var(--text-primary)', borderColor: 'var(--border-strong)' },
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
          {/* LEFT COLUMN: Movie Check-In OR Seasons & Episodes */}
          <Box sx={{ minWidth: 0 }}>
            {isMovie && movieEpisode ? (
              <Box className="dual-cue-card" sx={{ p: 3 }}>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  justifyContent="space-between"
                  spacing={2.5}
                >
                  <Box>
                    <Typography
                      variant="h6"
                      fontWeight={800}
                      sx={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}
                    >
                      {show.name}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.5 }}>
                      {t('movieStatusCardDesc')}
                    </Typography>
                  </Box>

                  <Button
                    variant="contained"
                    size="large"
                    disabled={isFutureDate(movieEpisode.airDate)}
                    startIcon={movieEpisode.watched ? <CheckCircle2 size={18} /> : <Check size={18} />}
                    onClick={() => handleToggleEpisode(movieEpisode.id)}
                    sx={{
                      px: 3,
                      py: 1.2,
                      flexShrink: 0,
                      backgroundColor: movieEpisode.watched
                        ? 'var(--status-completed-bg)'
                        : 'var(--brand-primary)',
                      color: movieEpisode.watched
                        ? 'var(--status-completed-fg)'
                        : 'var(--brand-primary-fg)',
                      border: `1px solid ${movieEpisode.watched ? 'var(--status-completed-border)' : 'transparent'}`,
                      '&:hover': {
                        backgroundColor: movieEpisode.watched
                          ? 'var(--status-completed-bg)'
                          : 'var(--brand-primary-hover)',
                      },
                    }}
                  >
                    {movieEpisode.watched ? t('unmarkMovieWatched') : t('markMovieWatched')}
                  </Button>
                </Stack>
              </Box>
            ) : (
              <Box className="dual-cue-card" sx={{ overflow: 'hidden' }}>
                {/* Clean Season Selector Pills (Zero MUI scroll arrow clipping!) */}
                <Box
                  sx={{
                    p: { xs: 2, sm: 2.5 },
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    alignItems={{ xs: 'flex-start', sm: 'center' }}
                    justifyContent="space-between"
                    spacing={1.5}
                  >
                    <Stack direction="row" spacing={0.85} flexWrap="wrap" useFlexGap>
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

                    {/* Season Action */}
                    {currentSeason && (
                      <Box sx={{ flexShrink: 0 }}>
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
                          <Box
                            sx={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 0.65,
                              px: 1.45,
                              py: 0.65,
                              borderRadius: 'var(--radius-pill)',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              backgroundColor: 'var(--status-completed-bg)',
                              border: '1px solid var(--status-completed-border)',
                              color: 'var(--status-completed-fg)',
                            }}
                          >
                            <CheckCheck size={15} />
                            {t('seasonCompleted')}
                          </Box>
                        ) : (
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<CheckCheck size={15} />}
                            onClick={handleMarkSeasonWatched}
                            sx={{
                              borderRadius: 'var(--radius-pill)',
                              px: 1.75,
                              borderColor: 'var(--brand-secondary-border)',
                              color: 'var(--brand-secondary)',
                              backgroundColor: 'var(--brand-secondary-soft)',
                              '&:hover': {
                                borderColor: 'var(--brand-secondary)',
                                backgroundColor: 'var(--brand-secondary-soft)',
                              },
                            }}
                          >
                            {t('markSeasonWatched')}
                          </Button>
                        )}
                      </Box>
                    )}
                  </Stack>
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
                            {/* Episode Number Pill */}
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

                            {/* Title & Meta */}
                            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                              <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
                                <Typography
                                  variant="body2"
                                  fontWeight={700}
                                  sx={{
                                    color: ep.watched
                                      ? 'var(--text-secondary)'
                                      : 'var(--text-primary)',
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
                              </Stack>

                              <Stack direction="row" alignItems="center" spacing={1.25} sx={{ mt: 0.35 }}>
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
                              </Stack>
                            </Box>

                            {/* High-Contrast Check-In Toggle + Expand Arrow */}
                            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ flexShrink: 0 }}>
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

                          {/* Expandable Episode Details (Strict 16:9 Still + Synopsis) */}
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
                                  sx={{ color: 'var(--text-secondary)', lineHeight: 1.65 }}
                                >
                                  {ep.overview && ep.overview !== 'Unknown'
                                    ? ep.overview
                                    : t('noOverviewEpisode')}
                                </Typography>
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
          </Box>

          {/* RIGHT SIDEBAR: My Tracking Controls + Rich Show Info (Zero Dead Space!) */}
          <Box
            sx={{
              position: { lg: 'sticky' },
              top: { lg: 'calc(var(--navbar-height) + 20px)' },
              display: 'flex',
              flexDirection: 'column',
              gap: 2.5,
            }}
          >
            {/* Card 1: My Tracking (Status + 1–5 Star Rating + Favorite + Remove) */}
            <Box className="dual-cue-card" sx={{ p: 2.5 }}>
              <Stack direction="row" alignItems="center" spacing={1.1} sx={{ mb: 2 }}>
                <Box
                  sx={{
                    width: 30,
                    height: 30,
                    borderRadius: 'var(--radius-sm)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'var(--brand-primary-soft)',
                    color: 'var(--brand-primary-text)',
                    border: '1px solid var(--brand-primary-border)',
                  }}
                >
                  <SlidersHorizontal size={15} />
                </Box>
                <Typography
                  variant="subtitle1"
                  sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text-primary)' }}
                >
                  {t('myTrackingTitle')}
                </Typography>
              </Stack>

              {/* 5 Semantic Status Picker */}
              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: 'var(--text-muted)',
                  mb: 1,
                }}
              >
                {t('yourStatusLabel')}
              </Typography>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 0.85,
                  mb: 2.25,
                }}
              >
                {USER_STATUS_ORDER.map((st) => {
                  const spec = STATUS_STYLES[st];
                  const Icon = spec.icon;
                  const active = show.userStatus === st;
                  return (
                    <Box
                      key={st}
                      component="button"
                      type="button"
                      onClick={() => handleStatusChange(st)}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.75,
                        px: 1.25,
                        py: 0.85,
                        borderRadius: 'var(--radius-sm)',
                        cursor: 'pointer',
                        fontFamily: 'var(--font-sans)',
                        fontSize: '0.78rem',
                        fontWeight: active ? 700 : 600,
                        border: `1px solid ${active ? spec.border : 'var(--border-structural)'}`,
                        backgroundColor: active ? spec.bg : 'var(--surface-subblock)',
                        color: active ? spec.fg : 'var(--text-secondary)',
                        transition: 'all 0.16s ease',
                        '&:hover': {
                          borderColor: spec.border,
                          color: spec.fg,
                        },
                      }}
                    >
                      <Icon size={14} style={{ color: spec.fg, flexShrink: 0 }} />
                      <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {translateStatus(st)}
                      </Box>
                    </Box>
                  );
                })}
              </Box>

              {/* 1–5 Star Rating Picker */}
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 0.85 }}>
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
                    sx={{
                      minWidth: 'auto',
                      p: 0.25,
                      px: 0.75,
                      fontSize: '0.7rem',
                      color: 'var(--text-muted)',
                    }}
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

              <Divider sx={{ my: 1.75, borderColor: 'var(--border-subtle)' }} />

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

            {/* Card 2: Rich Technical Metadata */}
            <Box className="dual-cue-card" sx={{ p: 2.5 }}>
              <Stack direction="row" alignItems="center" spacing={1.1} sx={{ mb: 2 }}>
                <Box
                  sx={{
                    width: 30,
                    height: 30,
                    borderRadius: 'var(--radius-sm)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'var(--brand-secondary-soft)',
                    color: 'var(--brand-secondary)',
                    border: '1px solid var(--brand-secondary-border)',
                  }}
                >
                  <Info size={15} />
                </Box>
                <Typography
                  variant="subtitle1"
                  sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text-primary)' }}
                >
                  {t('showInfoTitle')}
                </Typography>
              </Stack>

              {/* Quick Metrics Grid */}
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 1.25,
                  mb: 2.25,
                }}
              >
                <Box className="dual-cue-subblock" sx={{ p: 1.25 }}>
                  <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>
                    {t('timeWatchedLabel')}
                  </Typography>
                  <Typography variant="body2" className="tabular-nums" fontWeight={800} sx={{ color: 'var(--text-primary)', mt: 0.25 }}>
                    {formatDuration(show.watchedMinutes)}
                  </Typography>
                </Box>

                <Box className="dual-cue-subblock" sx={{ p: 1.25 }}>
                  <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>
                    {t('episodesCountLabel')}
                  </Typography>
                  <Typography variant="body2" className="tabular-nums" fontWeight={800} sx={{ color: 'var(--text-primary)', mt: 0.25 }}>
                    {show.watchState.watchedCount} / {show.totalEpisodes}
                  </Typography>
                </Box>

                <Box className="dual-cue-subblock" sx={{ p: 1.25 }}>
                  <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>
                    {t('firstAirLabel')}
                  </Typography>
                  <Typography variant="body2" className="tabular-nums" fontWeight={700} sx={{ color: 'var(--text-primary)', mt: 0.25, fontSize: '0.8rem' }}>
                    {show.firstAirDate ? formatShortDate(show.firstAirDate) : t('unknownLabel')}
                  </Typography>
                </Box>

                <Box className="dual-cue-subblock" sx={{ p: 1.25 }}>
                  <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>
                    {t('runtimeLabel')}
                  </Typography>
                  <Typography variant="body2" className="tabular-nums" fontWeight={700} sx={{ color: 'var(--text-primary)', mt: 0.25, fontSize: '0.8rem' }}>
                    {show.runTime && show.runTime !== 'm' ? show.runTime : '—'}
                  </Typography>
                </Box>
              </Box>

              {/* Networks */}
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
                  <Stack direction="row" flexWrap="wrap" gap={0.75}>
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

              {/* Genres */}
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
                  <Stack direction="row" flexWrap="wrap" gap={0.75}>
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
    </Box>
  );
}
