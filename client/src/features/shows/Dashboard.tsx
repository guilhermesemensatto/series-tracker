import { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Button, Container, Skeleton, Stack, Typography } from '@mui/material';
import { Clapperboard, Plus, SearchX } from 'lucide-react';
import { toast } from 'react-toastify';
import { Shows } from '../../lib/api/agent';
import type { DashboardData, TrackedShow, UserShowStatus } from '../../lib/types/shows';
import { useI18n } from '../../app/i18n/i18nContext';
import DashboardKpiStrip from './components/DashboardKpiStrip';
import DashboardFilters, { type DashboardFilterState } from './components/DashboardFilters';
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

  const loadDashboard = useCallback((silent = false) => {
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
  }, [t]);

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

  return (
    <Box sx={{ py: { xs: 3, md: 4 }, minHeight: 'calc(100vh - var(--navbar-height))' }}>
      <Container maxWidth="xl">
        {/* Page Header + Primary Quick-Add CTA */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          sx={{ alignItems: { xs: 'flex-start', sm: 'flex-end' }, justifyContent: "space-between", mb: 3 }}
        >
          <Box>
            <Typography
              variant="h4"
              component="h1"
              sx={{
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                fontSize: { xs: '1.65rem', md: '2rem' },
                color: 'var(--text-primary)',
                letterSpacing: '-0.03em',
                lineHeight: 1.15,
              }}
            >
              {t('dashboardTitle')}
            </Typography>
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.6 }}>
              {t('dashboardSubtitle')}
            </Typography>
          </Box>

          <Button
            variant="contained"
            size="medium"
            onClick={() => setAddModalOpen(true)}
            startIcon={<Plus size={18} strokeWidth={2.4} />}
            sx={{
              px: 2.5,
              py: 1.1,
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--brand-primary)',
              color: 'var(--brand-primary-fg)',
              fontWeight: 700,
              boxShadow: '0 6px 20px var(--brand-primary-soft)',
              '&:hover': {
                backgroundColor: 'var(--brand-primary-hover)',
              },
            }}
          >
            {t('navAddTitle')}
          </Button>
        </Stack>

        {/* Compact KPI Strip (4 Dual-Cue Metric Cards) */}
        <DashboardKpiStrip
          summary={data?.summary}
          loading={loading}
          activeStatus={filters.status}
          onSelectStatus={(status) => setFilters((prev) => ({ ...prev, status }))}
        />

        {/* 2-Column Main Content: 70% Library Grid + 30% Sticky Schedule Sidebar */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 340px' },
            gap: 3,
            alignItems: 'start',
          }}
        >
          {/* Left Column: Progressive Filters + 2:3 Poster Grid */}
          <Box sx={{ minWidth: 0 }}>
            <DashboardFilters
              shows={shows}
              filteredCount={filteredShows.length}
              filters={filters}
              onChange={setFilters}
              onClearAll={() => setFilters(INITIAL_FILTERS)}
            />

            {loading ? (
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(172px, 1fr))',
                  gap: 2.25,
                }}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <Box key={n} className="dual-cue-card" sx={{ overflow: 'hidden' }}>
                    <Skeleton variant="rectangular" sx={{ width: '100%', aspectRatio: '2 / 3' }} />
                    <Box sx={{ p: 1.35 }}>
                      <Skeleton width="80%" height={20} />
                      <Skeleton width="55%" height={15} sx={{ mt: 0.5 }} />
                    </Box>
                  </Box>
                ))}
              </Box>
            ) : shows.length === 0 ? (
              <Box
                className="dual-cue-card"
                sx={{
                  py: 8,
                  px: 3,
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                <Box
                  sx={{
                    width: 58,
                    height: 58,
                    borderRadius: 'var(--radius-lg)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'var(--brand-primary-soft)',
                    color: 'var(--brand-primary)',
                    border: '1px solid var(--brand-primary-border)',
                    mb: 2,
                  }}
                >
                  <Clapperboard size={28} />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 800, color: 'var(--text-primary)' }}>
                  {t('emptyLibraryTitle')}
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.75, maxWidth: 420 }}>
                  {t('emptyLibraryDesc')}
                </Typography>
                <Button
                  variant="contained"
                  onClick={() => setAddModalOpen(true)}
                  startIcon={<Plus size={17} />}
                  sx={{
                    mt: 3,
                    px: 2.75,
                    py: 1.1,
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
                    backgroundColor: 'var(--surface-subblock)',
                    color: 'var(--text-muted)',
                    border: '1px solid var(--border-structural)',
                    mb: 1.75,
                  }}
                >
                  <SearchX size={24} />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {t('noFilterMatchesTitle')}
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.6, maxWidth: 380 }}>
                  {t('noFilterMatchesDesc')}
                </Typography>
                <Button
                  variant="outlined"
                  onClick={() => setFilters(INITIAL_FILTERS)}
                  sx={{
                    mt: 2.5,
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {t('filterClearAll')}
                </Button>
              </Box>
            ) : (
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(172px, 1fr))',
                  gap: 2.25,
                }}
              >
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

          {/* Right Column: Sticky Upcoming & Ended Sidebar */}
          <DashboardSidebar
            upcomingTimeline={data?.upcomingTimeline ?? []}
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
