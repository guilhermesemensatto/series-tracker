import { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Button, Container, Skeleton, Stack, Typography } from '@mui/material';
import { Clapperboard, Plus, SearchX } from 'lucide-react';
import { toast } from 'react-toastify';
import { Shows } from '../../lib/api/agent';
import type { ContinueWatchingItem, DashboardData, TrackedShow, UserShowStatus } from '../../lib/types/shows';
import { useI18n } from '../../app/i18n/i18nContext';
import DashboardKpiStrip from './components/DashboardKpiStrip';
import DashboardFilters, { type DashboardFilterState } from './components/DashboardFilters';
import ContinueWatchingStrip from './components/ContinueWatchingStrip';
import PosterCard from './components/PosterCard';
import DashboardSidebar from './components/DashboardSidebar';
import QuickAddModal from './components/QuickAddModal';

const INITIAL_FILTERS: DashboardFilterState = {
  search: '',
  status: 'All',
  mediaType: 'all',
  tmdbStatus: 'all',
  genres: [],
  favoritesOnly: false,
  ratedOnly: false,
  sortBy: 'favorites',
};

export default function Dashboard() {
  const { t } = useI18n();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [filters, setFilters] = useState<DashboardFilterState>(INITIAL_FILTERS);

  const loadDashboard = useCallback(
    (silent = false) => {
      if (!silent) setLoading(true);
      Shows.dashboard()
        .then((res) => {
          setData(res);
        })
        .catch(() => {
          toast.error(t('toastLoadError'));
        })
        .finally(() => {
          if (!silent) setLoading(false);
        });
    },
    [t],
  );

  useEffect(() => {
    let active = true;
    Shows.dashboard()
      .then((res) => {
        if (active) setData(res);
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
  }, [t]);

  const shows = useMemo(() => data?.trackedShows ?? [], [data?.trackedShows]);

  const filteredShows = useMemo(() => {
    const query = filters.search.trim().toLowerCase();

    const list = shows.filter((show) => {
      if (query) {
        const matchName = show.name.toLowerCase().includes(query);
        const matchGenre = show.genres.some((g) => g.toLowerCase().includes(query));
        const matchNetwork = show.networks.some((n) => n.toLowerCase().includes(query));
        if (!matchName && !matchGenre && !matchNetwork) return false;
      }

      if (filters.status !== 'All' && show.userStatus !== filters.status) return false;
      if (filters.mediaType !== 'all' && show.mediaType !== filters.mediaType) return false;
      if (filters.tmdbStatus !== 'all' && show.status !== filters.tmdbStatus) return false;
      if (filters.favoritesOnly && !show.isFavorite) return false;
      if (filters.ratedOnly && (!show.rating || show.rating <= 0)) return false;

      if (filters.genres.length > 0) {
        const hasAnyGenre = filters.genres.some((g) => show.genres.includes(g));
        if (!hasAnyGenre) return false;
      }

      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      const pctA = a.totalEpisodes > 0 ? a.watchedEpisodes / a.totalEpisodes : 0;
      const pctB = b.totalEpisodes > 0 ? b.watchedEpisodes / b.totalEpisodes : 0;

      switch (filters.sortBy) {
        case 'favorites':
          if (a.isFavorite !== b.isFavorite) return b.isFavorite ? 1 : -1;
          return a.name.localeCompare(b.name);
        case 'recent':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'progress':
          if (pctB !== pctA) return pctB - pctA;
          return a.name.localeCompare(b.name);
        case 'rating':
          if ((b.rating ?? 0) !== (a.rating ?? 0)) return (b.rating ?? 0) - (a.rating ?? 0);
          return a.name.localeCompare(b.name);
        case 'title':
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });

    return sorted;
  }, [shows, filters]);

  // Optimistic actions
  const handleToggleFavorite = (show: TrackedShow) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            trackedShows: prev.trackedShows.map((s) =>
              s.id === show.id ? { ...s, isFavorite: !s.isFavorite } : s,
            ),
          }
        : prev,
    );
    Shows.toggleFavorite(show.id)
      .then(() => {
        toast.success(t('toastFavoriteUpdated'));
        loadDashboard(true);
      })
      .catch(() => loadDashboard(true));
  };

  const handleChangeStatus = (show: TrackedShow, nextStatus: UserShowStatus) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            trackedShows: prev.trackedShows.map((s) =>
              s.id === show.id ? { ...s, userStatus: nextStatus } : s,
            ),
          }
        : prev,
    );
    Shows.updateStatus(show.id, nextStatus)
      .then(() => {
        toast.success(t('toastStatusUpdated'));
        loadDashboard(true);
      })
      .catch(() => loadDashboard(true));
  };

  const handleChangeRating = (show: TrackedShow, rating: number | null) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            trackedShows: prev.trackedShows.map((s) =>
              s.id === show.id ? { ...s, rating } : s,
            ),
          }
        : prev,
    );
    Shows.updateRating(show.id, rating)
      .then(() => {
        toast.success(t('toastRatingUpdated'));
        loadDashboard(true);
      })
      .catch(() => loadDashboard(true));
  };

  const handleRemove = (show: TrackedShow) => {
    Shows.remove(show.id)
      .then(() => {
        toast.success(t('toastRemoved'));
        loadDashboard(true);
      })
      .catch(() => loadDashboard(true));
  };

  const handleQuickCheckIn = async (item: ContinueWatchingItem) => {
    try {
      await Shows.checkIn(item.showId, item.episodeId, { dateMode: 'now' });
      toast.success(t('continueWatchingDoneToast'));
      loadDashboard(true);
    } catch {
      toast.error(t('toastSyncError'));
    }
  };

  const posterGridSx = {
    display: 'grid',
    gridTemplateColumns: {
      xs: 'repeat(2, minmax(0, 1fr))',
      sm: 'repeat(auto-fill, minmax(154px, 1fr))',
      md: 'repeat(auto-fill, minmax(168px, 1fr))',
    },
    gap: { xs: 1.5, sm: 1.85, md: 2 },
  } as const;

  return (
    <Box sx={{ pt: { xs: 2, md: 2.75 }, pb: { xs: 5, md: 6 }, minHeight: 'calc(100vh - var(--navbar-height))' }}>
      <Container maxWidth="xl" sx={{ px: { xs: 1.75, sm: 3 } }}>
        {/* Compact Page Header + Primary Quick-Add CTA */}
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ alignItems: 'center', justifyContent: 'space-between', mb: { xs: 1.75, md: 2 } }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="h4"
              component="h1"
              sx={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: { xs: '1.38rem', sm: '1.65rem', md: '1.85rem' },
                color: 'var(--text-primary)',
                letterSpacing: '-0.025em',
                lineHeight: 1.15,
              }}
            >
              {t('dashboardTitle')}
            </Typography>
            <Typography
              variant="body2"
              sx={{
                color: 'var(--text-secondary)',
                mt: 0.35,
                fontSize: '0.86rem',
                display: { xs: 'none', sm: 'block' },
              }}
            >
              {t('dashboardSubtitle')}
            </Typography>
          </Box>

          <Button
            variant="contained"
            size="medium"
            onClick={() => setAddModalOpen(true)}
            startIcon={<Plus size={16} strokeWidth={2.4} />}
            sx={{
              px: { xs: 1.65, sm: 2.25 },
              py: { xs: 0.8, sm: 0.95 },
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--brand-primary)',
              color: 'var(--brand-primary-fg)',
              fontWeight: 600,
              fontSize: { xs: '0.8rem', sm: '0.86rem' },
              whiteSpace: 'nowrap',
              flexShrink: 0,
              boxShadow: '0 4px 14px var(--brand-primary-soft)',
              '&:hover': {
                backgroundColor: 'var(--brand-primary-hover)',
              },
            }}
          >
            {t('navAddTitle')}
          </Button>
        </Stack>

        {/* Unified Dual-Cue Metric Ribbon (Zero Duplication, Saves Above-the-Fold Space) */}
        <DashboardKpiStrip
          summary={data?.summary}
          loading={loading}
          activeStatus={filters.status}
          onSelectStatus={(status) => setFilters((prev) => ({ ...prev, status }))}
        />

        {/* 2-Column Main Content: ~72% Library Grid + ~28% Sticky Schedule Sidebar */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 312px' },
            gap: { xs: 2.5, lg: 3 },
            alignItems: 'start',
          }}
        >
          {/* Left Column: Continue Watching + Progressive Filters + 2:3 Poster Grid */}
          <Box sx={{ minWidth: 0 }}>
            {!loading && (data?.continueWatching?.length ?? 0) > 0 && (
              <ContinueWatchingStrip
                items={data?.continueWatching ?? []}
                onQuickCheckIn={handleQuickCheckIn}
              />
            )}

            <DashboardFilters
              shows={shows}
              filteredCount={filteredShows.length}
              filters={filters}
              onChange={setFilters}
              onClearAll={() => setFilters(INITIAL_FILTERS)}
            />

            {loading ? (
              <Box sx={posterGridSx}>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <Box key={n} className="dual-cue-card" sx={{ overflow: 'hidden' }}>
                    <Skeleton variant="rectangular" sx={{ width: '100%', aspectRatio: '2 / 3' }} />
                    <Box sx={{ p: 1.2 }}>
                      <Skeleton width="80%" height={18} />
                      <Skeleton width="52%" height={14} sx={{ mt: 0.5 }} />
                    </Box>
                  </Box>
                ))}
              </Box>
            ) : shows.length === 0 ? (
              <Box
                className="dual-cue-card"
                sx={{
                  py: 7,
                  px: 3,
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                <Box
                  sx={{
                    width: 52,
                    height: 52,
                    borderRadius: 'var(--radius-lg)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'var(--brand-primary-soft)',
                    color: 'var(--brand-primary-text)',
                    border: '1px solid var(--brand-primary-border)',
                    mb: 2,
                  }}
                >
                  <Clapperboard size={24} />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {t('emptyLibraryTitle')}
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.75, maxWidth: 420 }}>
                  {t('emptyLibraryDesc')}
                </Typography>
                <Button
                  variant="contained"
                  onClick={() => setAddModalOpen(true)}
                  startIcon={<Plus size={16} />}
                  sx={{
                    mt: 2.75,
                    px: 2.5,
                    py: 1,
                    backgroundColor: 'var(--brand-primary)',
                    color: 'var(--brand-primary-fg)',
                    '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                  }}
                >
                  {t('emptyLibraryCta')}
                </Button>
              </Box>
            ) : filteredShows.length === 0 ? (
              <Box
                className="dual-cue-card"
                sx={{
                  py: 6,
                  px: 3,
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: 'var(--radius-lg)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'var(--surface-subblock)',
                    color: 'var(--text-muted)',
                    border: '1px solid var(--border-structural)',
                    mb: 1.5,
                  }}
                >
                  <SearchX size={22} />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {t('noFilterMatchesTitle')}
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.5, maxWidth: 380 }}>
                  {t('noFilterMatchesDesc')}
                </Typography>
                <Button
                  variant="outlined"
                  onClick={() => setFilters(INITIAL_FILTERS)}
                  sx={{
                    mt: 2.25,
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {t('filterClearAll')}
                </Button>
              </Box>
            ) : (
              <Box sx={posterGridSx}>
                {filteredShows.map((show) => (
                  <PosterCard
                    key={show.id}
                    show={show}
                    onToggleFavorite={handleToggleFavorite}
                    onChangeStatus={handleChangeStatus}
                    onChangeRating={handleChangeRating}
                    onRemove={handleRemove}
                  />
                ))}
              </Box>
            )}
          </Box>

          {/* Right Column: Sticky 3-Horizon Schedule & Status Sidebar */}
          <DashboardSidebar
            upcomingTimeline={data?.upcomingTimeline ?? []}
            returningShows={data?.returningShows ?? []}
            recentlyEnded={data?.recentlyEnded ?? []}
            loading={loading}
          />
        </Box>
      </Container>

      <QuickAddModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        trackedShows={shows}
        onAdded={() => loadDashboard(true)}
      />
    </Box>
  );
}
