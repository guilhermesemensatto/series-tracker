import { useState } from 'react';
import { Box, Button, Chip, Container, Skeleton, Stack, Typography } from '@mui/material';
import {
  CheckCircle2,
  Compass,
  ExternalLink,
  Film,
  Flame,
  Newspaper,
  Plus,
  Sparkles,
  Star,
  Tv,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { toast } from 'react-toastify';
import { Discover, Shows } from '../../lib/api/agent';
import type { DiscoverItem, NewsItem } from '../../lib/types/shows';
import { useI18n } from '../../app/i18n/i18nContext';

type ExploreTab = 'all' | 'forYou' | 'trending' | 'news';
type MediaFilter = 'all' | 'tv' | 'movie';

export default function ExplorePage() {
  const { t, lang, translateGenre, formatShortDate } = useI18n();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<ExploreTab>('all');
  const [trendingWindow, setTrendingWindow] = useState<'day' | 'week'>('day');
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('all');
  const [addingKeys, setAddingKeys] = useState<Record<string, boolean>>({});
  const [locallyAddedKeys, setLocallyAddedKeys] = useState<Set<string>>(new Set());

  // Bulkhead UI: 3 completely independent queries so a single upstream hiccup never breaks the page
  const recsQuery = useQuery({
    queryKey: ['discover-recommendations', lang],
    queryFn: () => Discover.recommendations(lang),
    staleTime: 1000 * 60 * 20,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const trendingQuery = useQuery({
    queryKey: ['discover-trending', trendingWindow, lang],
    queryFn: () => Discover.trending(trendingWindow, lang),
    staleTime: 1000 * 60 * 15,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const newsQuery = useQuery({
    queryKey: ['discover-news', lang],
    queryFn: () => Discover.news(lang),
    staleTime: 1000 * 60 * 10,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const handleAddToLibrary = async (item: DiscoverItem) => {
    const key = `${item.mediaType}:${item.id}`;
    if (addingKeys[key]) return;
    setAddingKeys((prev) => ({ ...prev, [key]: true }));
    try {
      await Shows.add(item.id, item.mediaType);
      setLocallyAddedKeys((prev) => new Set(prev).add(key));
      toast.success(t('toastAdded'));
      queryClient.invalidateQueries({ queryKey: ['discover-trending'] });
    } catch {
      toast.error(t('toastAddError'));
    } finally {
      setAddingKeys((prev) => ({ ...prev, [key]: false }));
    }
  };

  const renderReasonLabel = (item: DiscoverItem): string | null => {
    if (item.reasonType === 'similar' && item.reasonParam) {
      return `${t('exploreForYouReasonSimilar')} ${item.reasonParam}`;
    }
    if (item.reasonType === 'genre' && item.reasonParam) {
      return `${t('exploreForYouReasonGenre')} ${translateGenre(item.reasonParam)}`;
    }
    if (item.reasonType === 'acclaimed') {
      return t('exploreForYouReasonAcclaimed');
    }
    return null;
  };

  const filteredTrending = (trendingQuery.data?.items ?? []).filter((item) => {
    if (mediaFilter === 'all') return true;
    return item.mediaType === mediaFilter;
  });

  const recsItems = recsQuery.data?.items ?? [];
  const libraryNews = newsQuery.data?.libraryNews ?? [];
  const trendingNews = newsQuery.data?.trendingNews ?? [];

  const gridSx = {
    display: 'grid',
    gridTemplateColumns: {
      xs: 'repeat(2, minmax(0, 1fr))',
      sm: 'repeat(3, minmax(0, 1fr))',
      md: 'repeat(4, minmax(0, 1fr))',
      lg: 'repeat(6, minmax(0, 1fr))',
    },
    gap: { xs: 1.5, sm: 2 },
  } as const;

  const renderMediaCard = (item: DiscoverItem, showTrendingBadge = false) => {
    const key = `${item.mediaType}:${item.id}`;
    const isAdded = item.isTracked || locallyAddedKeys.has(key);
    const isAdding = Boolean(addingKeys[key]);
    const reason = renderReasonLabel(item);

    return (
      <Box
        key={key}
        className="dual-cue-card"
        sx={{
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          transition: 'transform var(--duration-base) var(--ease-standard), border-color var(--duration-fast) ease',
          '&:hover': {
            transform: 'translateY(-3px)',
            borderColor: 'var(--border-strong)',
          },
        }}
      >
        <Box
          sx={{
            position: 'relative',
            width: '100%',
            aspectRatio: '2 / 3',
            backgroundColor: 'var(--surface-subblock)',
            overflow: 'hidden',
          }}
        >
          <Box
            component="img"
            src={item.posterUrl}
            alt={item.title}
            loading="lazy"
            sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />

          {/* Top Left Badge: Trending or Media Type */}
          <Box
            sx={{
              position: 'absolute',
              top: 8,
              left: 8,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.4,
              px: 0.75,
              py: 0.25,
              borderRadius: 'var(--radius-xs)',
              backgroundColor: 'rgba(14, 16, 22, 0.86)',
              border: `1px solid ${showTrendingBadge ? 'rgba(232, 93, 74, 0.5)' : 'rgba(255,255,255,0.16)'}`,
              color: showTrendingBadge ? '#ff8b7a' : '#f4f2ee',
              fontSize: '0.63rem',
              fontWeight: 800,
              backdropFilter: 'blur(6px)',
            }}
          >
            {showTrendingBadge ? (
              <Flame size={10} />
            ) : item.mediaType === 'movie' ? (
              <Film size={10} />
            ) : (
              <Tv size={10} />
            )}
            {item.mediaType === 'movie' ? t('badgeMovie') : t('badgeSeries')}
          </Box>

          {/* Bottom Scrim: TMDB Star Score + Year */}
          <Box
            sx={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              pt: 3.5,
              pb: 0.85,
              px: 1,
              background: 'var(--scrim-poster-bottom)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Box
              className="tabular-nums"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.3,
                px: 0.65,
                py: 0.16,
                borderRadius: 'var(--radius-xs)',
                backgroundColor: 'rgba(14, 16, 22, 0.85)',
                border: '1px solid rgba(245, 184, 65, 0.45)',
                color: '#f5b841',
                fontSize: '0.67rem',
                fontWeight: 700,
              }}
            >
              <Star size={9} fill="currentColor" />
              {item.voteAverage.toFixed(1)}
            </Box>
            {item.year && (
              <Typography variant="caption" className="tabular-nums" sx={{ fontSize: '0.68rem', fontWeight: 700, color: '#f4f2ee' }}>
                {item.year}
              </Typography>
            )}
          </Box>
        </Box>

        <Box sx={{ p: 1.15, display: 'flex', flexDirection: 'column', flexGrow: 1, justifyContent: 'space-between', gap: 1 }}>
          <Box>
            <Typography
              variant="body2"
              noWrap
              title={item.title}
              sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.84rem', color: 'var(--text-primary)' }}
            >
              {item.title}
            </Typography>
            {reason && (
              <Typography
                variant="caption"
                title={reason}
                sx={{
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  mt: 0.35,
                  fontSize: '0.69rem',
                  lineHeight: 1.35,
                  color: 'var(--brand-secondary)',
                  fontWeight: 600,
                }}
              >
                {reason}
              </Typography>
            )}
          </Box>

          {isAdded ? (
            <Button
              size="small"
              fullWidth
              disabled
              startIcon={<CheckCircle2 size={13} />}
              sx={{
                py: 0.45,
                fontSize: '0.72rem',
                fontWeight: 700,
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--status-completed-bg)',
                color: 'var(--status-completed-fg) !important',
                border: '1px solid var(--status-completed-border)',
              }}
            >
              {t('exploreAddedBadge')}
            </Button>
          ) : (
            <Button
              size="small"
              fullWidth
              variant="outlined"
              disabled={isAdding}
              onClick={() => handleAddToLibrary(item)}
              startIcon={<Plus size={13} />}
              sx={{
                py: 0.45,
                fontSize: '0.73rem',
                fontWeight: 700,
                borderRadius: 'var(--radius-sm)',
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--surface-subblock)',
                color: 'var(--text-primary)',
                '&:hover': {
                  borderColor: 'var(--brand-primary)',
                  backgroundColor: 'var(--brand-primary)',
                  color: 'var(--brand-primary-fg)',
                },
              }}
            >
              {t('exploreAddBtn')}
            </Button>
          )}
        </Box>
      </Box>
    );
  };

  const renderNewsCard = (item: NewsItem, isLibrary: boolean) => (
    <Box
      key={item.id}
      className="dual-cue-card"
      sx={{
        p: 2,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 1.25,
        borderLeft: isLibrary ? '3px solid var(--brand-secondary)' : '1px solid var(--border-structural)',
        transition: 'border-color var(--duration-fast) ease, background-color var(--duration-fast) ease',
        '&:hover': {
          borderColor: isLibrary ? 'var(--brand-secondary)' : 'var(--border-strong)',
          backgroundColor: 'var(--surface-card-hover)',
        },
      }}
    >
      <Box>
        <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1, flexWrap: 'wrap', gap: 0.5 }}>
          <Stack direction="row" spacing={0.65} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}>
            {isLibrary && item.showName && item.showId ? (
              <Chip
                component={Link}
                to={`/shows/${item.showId}`}
                clickable
                size="small"
                label={item.showName}
                sx={{
                  height: 22,
                  fontSize: '0.67rem',
                  fontWeight: 800,
                  backgroundColor: 'var(--brand-secondary-soft)',
                  color: 'var(--brand-secondary)',
                  border: '1px solid var(--brand-secondary-border)',
                  textDecoration: 'none',
                }}
              />
            ) : null}
            <Typography
              variant="caption"
              sx={{
                px: 0.75,
                py: 0.18,
                borderRadius: 'var(--radius-xs)',
                backgroundColor: 'var(--surface-subblock)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.67rem',
                fontWeight: 700,
                color: 'var(--text-secondary)',
              }}
            >
              {item.publisher}
            </Typography>
          </Stack>

          <Typography variant="caption" className="tabular-nums" sx={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
            {formatShortDate(item.publishedAt)}
          </Typography>
        </Stack>

        <Typography
          component="a"
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          variant="subtitle2"
          sx={{
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: '0.92rem',
            lineHeight: 1.32,
            color: 'var(--text-primary)',
            textDecoration: 'none',
            '&:hover': { color: 'var(--brand-primary-text)' },
          }}
        >
          {item.title}
        </Typography>

        {item.snippet && (
          <Typography
            variant="body2"
            sx={{
              mt: 0.75,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              fontSize: '0.78rem',
              lineHeight: 1.5,
              color: 'var(--text-secondary)',
            }}
          >
            {item.snippet}
          </Typography>
        )}
      </Box>

      <Box>
        <Button
          component="a"
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          size="small"
          endIcon={<ExternalLink size={12} />}
          sx={{
            px: 0,
            py: 0.25,
            fontSize: '0.74rem',
            fontWeight: 700,
            color: 'var(--brand-secondary)',
            '&:hover': { backgroundColor: 'transparent', textDecoration: 'underline' },
          }}
        >
          {t('exploreNewsReadSource')}
        </Button>
      </Box>
    </Box>
  );

  const showForYou = activeTab === 'all' || activeTab === 'forYou';
  const showTrending = activeTab === 'all' || activeTab === 'trending';
  const showNews = activeTab === 'all' || activeTab === 'news';

  return (
    <Box sx={{ pt: { xs: 2.25, md: 3 }, pb: { xs: 6, md: 7 }, minHeight: 'calc(100vh - var(--navbar-height))' }}>
      <Container maxWidth="xl" sx={{ px: { xs: 1.75, sm: 3 } }}>
        {/* Header + Clean Section Filter Tabs */}
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          sx={{ alignItems: { xs: 'flex-start', md: 'center' }, justifyContent: 'space-between', mb: 3 }}
        >
          <Box>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Compass size={22} style={{ color: 'var(--brand-primary-text)' }} />
              <Typography
                variant="h4"
                component="h1"
                sx={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: { xs: '1.45rem', sm: '1.75rem', md: '1.95rem' },
                  letterSpacing: '-0.025em',
                  color: 'var(--text-primary)',
                }}
              >
                {t('exploreTitle')}
              </Typography>
            </Stack>
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.4, fontSize: '0.88rem' }}>
              {t('exploreSubtitle')}
            </Typography>
          </Box>

          <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.75 }}>
            {(
              [
                { id: 'all', label: t('exploreTabAll') },
                { id: 'forYou', label: t('exploreTabForYou') },
                { id: 'trending', label: t('exploreTabTrending') },
                { id: 'news', label: t('exploreTabNews') },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <Chip
                  key={tab.id}
                  clickable
                  onClick={() => setActiveTab(tab.id)}
                  label={tab.label}
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.78rem',
                    backgroundColor: active ? 'var(--brand-primary)' : 'var(--surface-card)',
                    color: active ? 'var(--brand-primary-fg)' : 'var(--text-secondary)',
                    border: `1px solid ${active ? 'var(--brand-primary)' : 'var(--border-structural)'}`,
                    '&:hover': {
                      backgroundColor: active ? 'var(--brand-primary-hover)' : 'var(--surface-card-hover)',
                      color: active ? 'var(--brand-primary-fg)' : 'var(--text-primary)',
                    },
                  }}
                />
              );
            })}
          </Stack>
        </Stack>

        <Stack spacing={4.5}>
          {/* SECTION 1: Picked For You (Personalized Taste Engine) */}
          {showForYou && (recsQuery.isLoading || recsItems.length > 0) && (
            <Box component="section">
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.25}
                sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', mb: 2 }}
              >
                <Box>
                  <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center' }}>
                    <Sparkles size={18} style={{ color: 'var(--brand-secondary)' }} />
                    <Typography variant="h6" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.15rem' }}>
                      {t('exploreForYouTitle')}
                    </Typography>
                  </Stack>
                  <Typography variant="caption" sx={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                    {t('exploreForYouSub')}
                  </Typography>
                </Box>

                {(recsQuery.data?.topGenres?.length ?? 0) > 0 && (
                  <Stack direction="row" spacing={0.65} sx={{ flexWrap: 'wrap', gap: 0.65 }}>
                    {recsQuery.data!.topGenres.map((g) => (
                      <Chip
                        key={g}
                        size="small"
                        label={translateGenre(g)}
                        sx={{
                          height: 24,
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          backgroundColor: 'var(--brand-secondary-soft)',
                          color: 'var(--brand-secondary)',
                          border: '1px solid var(--brand-secondary-border)',
                        }}
                      />
                    ))}
                  </Stack>
                )}
              </Stack>

              {recsQuery.isLoading ? (
                <Box sx={gridSx}>
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <Box key={n} className="dual-cue-card" sx={{ overflow: 'hidden' }}>
                      <Skeleton variant="rectangular" sx={{ width: '100%', aspectRatio: '2 / 3' }} />
                      <Box sx={{ p: 1.15 }}>
                        <Skeleton width="78%" height={18} />
                        <Skeleton width="55%" height={14} sx={{ mt: 0.5 }} />
                      </Box>
                    </Box>
                  ))}
                </Box>
              ) : (
                <Box sx={gridSx}>
                  {recsItems.slice(0, activeTab === 'forYou' ? 12 : 6).map((item) => renderMediaCard(item, false))}
                </Box>
              )}
            </Box>
          )}

          {/* SECTION 2: Em Alta Hoje & Top da Semana */}
          {showTrending && (trendingQuery.isLoading || filteredTrending.length > 0) && (
            <Box component="section">
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.5}
                sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', mb: 2 }}
              >
                <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center' }}>
                  <Flame size={18} style={{ color: 'var(--brand-primary-text)' }} />
                  <Typography variant="h6" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.15rem' }}>
                    {t('exploreTrendingTitle')}
                  </Typography>
                </Stack>

                <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.85, alignItems: 'center' }}>
                  {/* Day / Week toggle */}
                  <Stack
                    direction="row"
                    sx={{
                      p: 0.3,
                      borderRadius: 'var(--radius-pill)',
                      backgroundColor: 'var(--surface-card)',
                      border: '1px solid var(--border-structural)',
                    }}
                  >
                    {(['day', 'week'] as const).map((win) => {
                      const active = trendingWindow === win;
                      return (
                        <Button
                          key={win}
                          size="small"
                          onClick={() => setTrendingWindow(win)}
                          sx={{
                            px: 1.4,
                            py: 0.3,
                            minWidth: 'auto',
                            borderRadius: 'var(--radius-pill)',
                            fontSize: '0.73rem',
                            fontWeight: 700,
                            backgroundColor: active ? 'var(--brand-primary)' : 'transparent',
                            color: active ? 'var(--brand-primary-fg)' : 'var(--text-secondary)',
                            '&:hover': {
                              backgroundColor: active ? 'var(--brand-primary-hover)' : 'var(--surface-subblock)',
                              color: active ? 'var(--brand-primary-fg)' : 'var(--text-primary)',
                            },
                          }}
                        >
                          {win === 'day' ? t('exploreTrendingDay') : t('exploreTrendingWeek')}
                        </Button>
                      );
                    })}
                  </Stack>

                  {/* Media Filter */}
                  <Stack direction="row" spacing={0.5}>
                    {(
                      [
                        { id: 'all', label: t('mediaAll') },
                        { id: 'tv', label: t('mediaTv') },
                        { id: 'movie', label: t('mediaMovie') },
                      ] as const
                    ).map((mf) => {
                      const active = mediaFilter === mf.id;
                      return (
                        <Chip
                          key={mf.id}
                          clickable
                          size="small"
                          label={mf.label}
                          onClick={() => setMediaFilter(mf.id)}
                          sx={{
                            height: 26,
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            backgroundColor: active ? 'var(--brand-secondary-soft)' : 'var(--surface-card)',
                            color: active ? 'var(--brand-secondary)' : 'var(--text-secondary)',
                            border: `1px solid ${active ? 'var(--brand-secondary-border)' : 'var(--border-structural)'}`,
                          }}
                        />
                      );
                    })}
                  </Stack>
                </Stack>
              </Stack>

              {trendingQuery.isLoading ? (
                <Box sx={gridSx}>
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <Box key={n} className="dual-cue-card" sx={{ overflow: 'hidden' }}>
                      <Skeleton variant="rectangular" sx={{ width: '100%', aspectRatio: '2 / 3' }} />
                      <Box sx={{ p: 1.15 }}>
                        <Skeleton width="78%" height={18} />
                        <Skeleton width="48%" height={14} sx={{ mt: 0.5 }} />
                      </Box>
                    </Box>
                  ))}
                </Box>
              ) : (
                <Box sx={gridSx}>
                  {filteredTrending.slice(0, activeTab === 'trending' ? 18 : 12).map((item) => renderMediaCard(item, true))}
                </Box>
              )}
            </Box>
          )}

          {/* SECTION 3: News & Renewals (Library-First + Top Buzz) */}
          {showNews && (
            <Box component="section">
              <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center', mb: 0.5 }}>
                <Newspaper size={18} style={{ color: 'var(--accent-rating)' }} />
                <Typography variant="h6" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.15rem' }}>
                  {t('exploreNewsTitle')}
                </Typography>
              </Stack>
              <Typography variant="caption" sx={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.8rem', mb: 2 }}>
                {t('exploreNewsSub')}
              </Typography>

              {newsQuery.isLoading ? (
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }, gap: 2 }}>
                  {[1, 2, 3].map((n) => (
                    <Box key={n} className="dual-cue-card" sx={{ p: 2 }}>
                      <Skeleton width="45%" height={16} />
                      <Skeleton width="92%" height={20} sx={{ mt: 1 }} />
                      <Skeleton width="80%" height={15} sx={{ mt: 0.6 }} />
                    </Box>
                  ))}
                </Box>
              ) : libraryNews.length === 0 && trendingNews.length === 0 ? (
                <Box className="dual-cue-card" sx={{ p: 3, textAlign: 'center' }}>
                  <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                    {t('exploreNewsEmpty')}
                  </Typography>
                </Box>
              ) : (
                <Stack spacing={3}>
                  {/* Group A: News about the user's tracked shows */}
                  {libraryNews.length > 0 && (
                    <Box>
                      <Typography
                        variant="caption"
                        sx={{
                          display: 'block',
                          mb: 1.25,
                          fontWeight: 800,
                          fontSize: '0.7rem',
                          letterSpacing: '0.09em',
                          textTransform: 'uppercase',
                          color: 'var(--brand-secondary)',
                        }}
                      >
                        {t('exploreNewsLibraryBadge')} ({libraryNews.length})
                      </Typography>
                      <Box
                        sx={{
                          display: 'grid',
                          gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' },
                          gap: 1.75,
                        }}
                      >
                        {libraryNews.slice(0, activeTab === 'news' ? 9 : 6).map((item) => renderNewsCard(item, true))}
                      </Box>
                    </Box>
                  )}

                  {/* Group B: Top general TV & Cinema buzz */}
                  {trendingNews.length > 0 && (
                    <Box>
                      <Typography
                        variant="caption"
                        sx={{
                          display: 'block',
                          mb: 1.25,
                          fontWeight: 800,
                          fontSize: '0.7rem',
                          letterSpacing: '0.09em',
                          textTransform: 'uppercase',
                          color: 'var(--text-muted)',
                        }}
                      >
                        {t('exploreNewsGeneralBadge')} ({trendingNews.length})
                      </Typography>
                      <Box
                        sx={{
                          display: 'grid',
                          gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' },
                          gap: 1.75,
                        }}
                      >
                        {trendingNews.slice(0, activeTab === 'news' ? 9 : 6).map((item) => renderNewsCard(item, false))}
                      </Box>
                    </Box>
                  )}

                  <Typography variant="caption" sx={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                    {t('exploreNewsAttribution')}
                  </Typography>
                </Stack>
              )}
            </Box>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
