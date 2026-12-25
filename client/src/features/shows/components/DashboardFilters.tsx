import { useState } from 'react';
import {
  Box,
  Button,
  Collapse,
  IconButton,
  InputAdornment,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  ArrowUpDown,
  Film,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tv,
  X,
} from 'lucide-react';
import type { MediaType, TrackedShow, UserShowStatus } from '../../../lib/types/shows';
import { STATUS_STYLES, USER_STATUS_ORDER } from '../showStatusConfig';
import { useI18n } from '../../../app/i18n/i18nContext';

export type SortOption = 'favorites' | 'recent' | 'progress' | 'rating' | 'title';

export interface DashboardFilterState {
  search: string;
  status: UserShowStatus | 'All';
  mediaType: MediaType | 'all';
  tmdbStatus: string;
  genres: string[];
  favoritesOnly: boolean;
  ratedOnly: boolean;
  sortBy: SortOption;
}

interface DashboardFiltersProps {
  shows: TrackedShow[];
  filteredCount: number;
  filters: DashboardFilterState;
  onChange: (next: DashboardFilterState) => void;
  onClearAll: () => void;
}

export default function DashboardFilters({
  shows,
  filteredCount,
  filters,
  onChange,
  onClearAll,
}: DashboardFiltersProps) {
  const { t, translateStatus, translateTmdbStatus, translateGenre } = useI18n();
  const [advancedOpen, setAdvancedOpen] = useState(false);

  // Live counts per user status
  const statusCounts: Record<string, number> = { All: shows.length };
  USER_STATUS_ORDER.forEach((st) => {
    statusCounts[st] = shows.filter((s) => s.userStatus === st).length;
  });

  // Extract unique genres with counts from user's tracked library
  const genreMap = new Map<string, number>();
  shows.forEach((s) => {
    s.genres.forEach((g) => genreMap.set(g, (genreMap.get(g) ?? 0) + 1));
  });
  const availableGenres = Array.from(genreMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 14);

  const availableTmdbStates = Array.from(new Set(shows.map((s) => s.status).filter(Boolean)));

  const advancedActiveCount =
    (filters.mediaType !== 'all' ? 1 : 0) +
    (filters.tmdbStatus !== 'all' ? 1 : 0) +
    filters.genres.length +
    (filters.favoritesOnly ? 1 : 0) +
    (filters.ratedOnly ? 1 : 0);

  const toggleGenre = (genre: string) => {
    const exists = filters.genres.includes(genre);
    const nextGenres = exists
      ? filters.genres.filter((g) => g !== genre)
      : [...filters.genres, genre];
    onChange({ ...filters, genres: nextGenres });
  };

  // Removable active filter chips (shown conditionally only when filters are active)
  const activeChips: { key: string; label: string; onRemove: () => void }[] = [];
  if (filters.search.trim()) {
    activeChips.push({
      key: 'search',
      label: `"${filters.search.trim()}"`,
      onRemove: () => onChange({ ...filters, search: '' }),
    });
  }
  if (filters.status !== 'All') {
    activeChips.push({
      key: 'status',
      label: translateStatus(filters.status),
      onRemove: () => onChange({ ...filters, status: 'All' }),
    });
  }
  if (filters.mediaType !== 'all') {
    activeChips.push({
      key: 'media',
      label: filters.mediaType === 'movie' ? t('mediaMovie') : t('mediaTv'),
      onRemove: () => onChange({ ...filters, mediaType: 'all' }),
    });
  }
  if (filters.tmdbStatus !== 'all') {
    activeChips.push({
      key: 'tmdbStatus',
      label: translateTmdbStatus(filters.tmdbStatus),
      onRemove: () => onChange({ ...filters, tmdbStatus: 'all' }),
    });
  }
  if (filters.favoritesOnly) {
    activeChips.push({
      key: 'fav',
      label: t('filterFavoritesOnly'),
      onRemove: () => onChange({ ...filters, favoritesOnly: false }),
    });
  }
  if (filters.ratedOnly) {
    activeChips.push({
      key: 'rated',
      label: t('filterRatedOnly'),
      onRemove: () => onChange({ ...filters, ratedOnly: false }),
    });
  }
  filters.genres.forEach((g) => {
    activeChips.push({
      key: `genre-${g}`,
      label: translateGenre(g),
      onRemove: () => toggleGenre(g),
    });
  });

  return (
    <Box className="dual-cue-card" sx={{ p: { xs: 1.25, sm: 1.5 }, mb: { xs: 2, md: 2.5 } }}>
      {/* Row 1: Search + Advanced Filters Trigger + Sort */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1}
        sx={{ alignItems: { xs: 'stretch', sm: 'center' } }}
      >
        <TextField
          size="small"
          fullWidth
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          placeholder={t('filterSearchPlaceholder')}
          sx={{
            '& .MuiOutlinedInput-root': {
              height: 38,
              fontSize: '0.86rem',
            },
          }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={15} style={{ color: 'var(--text-muted)' }} />
                </InputAdornment>
              ),
              endAdornment: filters.search ? (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    aria-label={t('filterClearAll')}
                    onClick={() => onChange({ ...filters, search: '' })}
                    sx={{ color: 'var(--text-secondary)' }}
                  >
                    <X size={14} />
                  </IconButton>
                </InputAdornment>
              ) : null,
            },
          }}
        />

        <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
          {/* Collapsible Advanced Filters (Progressive Disclosure) */}
          <Button
            variant="outlined"
            size="small"
            onClick={() => setAdvancedOpen((prev) => !prev)}
            startIcon={<SlidersHorizontal size={14} />}
            sx={{
              height: 38,
              px: 1.5,
              flex: { xs: '0 0 auto', sm: 'none' },
              whiteSpace: 'nowrap',
              fontSize: '0.82rem',
              borderColor:
                advancedOpen || advancedActiveCount > 0
                  ? 'var(--brand-secondary-border)'
                  : 'var(--border-structural)',
              backgroundColor:
                advancedOpen || advancedActiveCount > 0
                  ? 'var(--brand-secondary-soft)'
                  : 'var(--surface-subblock)',
              color:
                advancedOpen || advancedActiveCount > 0
                  ? 'var(--brand-secondary)'
                  : 'var(--text-primary)',
              '&:hover': {
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--surface-subblock-hover)',
              },
            }}
          >
            {t('filterAdvanced')}
            {advancedActiveCount > 0 && (
              <Box
                component="span"
                className="tabular-nums"
                sx={{
                  ml: 0.75,
                  px: 0.65,
                  py: 0.08,
                  borderRadius: 'var(--radius-pill)',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  backgroundColor: 'var(--brand-secondary)',
                  color: 'var(--brand-secondary-fg)',
                }}
              >
                {advancedActiveCount}
              </Box>
            )}
          </Button>

          {/* Accessible Sort Select */}
          <Select
            size="small"
            value={filters.sortBy}
            onChange={(e) => onChange({ ...filters, sortBy: e.target.value as SortOption })}
            aria-label={t('filterSortLabel')}
            startAdornment={
              <ArrowUpDown size={14} style={{ marginRight: 7, color: 'var(--text-muted)', flexShrink: 0 }} />
            }
            sx={{
              height: 38,
              flex: { xs: 1, sm: 'none' },
              minWidth: { xs: 0, sm: 180 },
              fontSize: '0.82rem',
              fontWeight: 600,
              backgroundColor: 'var(--surface-subblock)',
              '& .MuiSelect-select': {
                py: 0.7,
                display: 'flex',
                alignItems: 'center',
              },
            }}
          >
            <MenuItem value="favorites">{t('sortFavoritesFirst')}</MenuItem>
            <MenuItem value="recent">{t('sortRecent')}</MenuItem>
            <MenuItem value="progress">{t('sortProgressDesc')}</MenuItem>
            <MenuItem value="rating">{t('sortRatingDesc')}</MenuItem>
            <MenuItem value="title">{t('sortTitleAsc')}</MenuItem>
          </Select>
        </Stack>
      </Stack>

      {/* Row 2: Compact Semantic Status Tabs + Inline Results Count */}
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          mt: 1.15,
          pt: 1.1,
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <Box
          className="no-scrollbar"
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.55,
            overflowX: 'auto',
            flexGrow: 1,
            minWidth: 0,
            py: 0.15,
          }}
        >
          {/* "All" Segment */}
          {(() => {
            const active = filters.status === 'All';
            return (
              <Box
                component="button"
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ ...filters, status: 'All' })}
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.6,
                  px: 1.15,
                  py: 0.48,
                  borderRadius: 'var(--radius-sm)',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                  flexShrink: 0,
                  border: `1px solid ${active ? 'var(--brand-primary-border)' : 'transparent'}`,
                  backgroundColor: active ? 'var(--brand-primary-soft)' : 'transparent',
                  color: active ? 'var(--brand-primary-text)' : 'var(--text-secondary)',
                  transition: 'all var(--duration-fast) var(--ease-standard)',
                  '&:hover': {
                    backgroundColor: active ? 'var(--brand-primary-soft)' : 'var(--surface-subblock)',
                    color: active ? 'var(--brand-primary-text)' : 'var(--text-primary)',
                  },
                }}
              >
                {t('statusAll')}
                <Box
                  component="span"
                  className="tabular-nums"
                  sx={{ fontSize: '0.72rem', fontWeight: 700, opacity: active ? 1 : 0.72 }}
                >
                  {statusCounts.All}
                </Box>
              </Box>
            );
          })()}

          {/* 5 Semantic Status Segments */}
          {USER_STATUS_ORDER.map((st) => {
            const spec = STATUS_STYLES[st];
            const Icon = spec.icon;
            const active = filters.status === st;
            const count = statusCounts[st] ?? 0;

            return (
              <Box
                key={st}
                component="button"
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ ...filters, status: active ? 'All' : st })}
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.55,
                  px: 1.1,
                  py: 0.48,
                  borderRadius: 'var(--radius-sm)',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                  flexShrink: 0,
                  border: `1px solid ${active ? spec.border : 'transparent'}`,
                  backgroundColor: active ? spec.bg : 'transparent',
                  color: active ? spec.fg : 'var(--text-secondary)',
                  opacity: !active && count === 0 ? 0.62 : 1,
                  transition: 'all var(--duration-fast) var(--ease-standard)',
                  '&:hover': {
                    backgroundColor: active ? spec.bg : 'var(--surface-subblock)',
                    color: spec.fg,
                    opacity: 1,
                  },
                }}
              >
                <Icon size={12} strokeWidth={2.2} style={{ color: spec.fg }} />
                {translateStatus(st)}
                <Box
                  component="span"
                  className="tabular-nums"
                  sx={{ fontSize: '0.71rem', fontWeight: 700, opacity: active ? 1 : 0.72 }}
                >
                  {count}
                </Box>
              </Box>
            );
          })}
        </Box>

        {/* Compact inline count on desktop (saves a full permanent row) */}
        <Typography
          variant="caption"
          className="tabular-nums"
          sx={{
            display: { xs: 'none', xl: 'inline-block' },
            color: 'var(--text-muted)',
            fontWeight: 600,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          <Box component="strong" sx={{ color: 'var(--text-primary)' }}>
            {filteredCount}
          </Box>
          {' / '}
          {shows.length}
        </Typography>
      </Stack>

      {/* Collapsible Advanced Filters (Plane 2 Sub-block) */}
      <Collapse in={advancedOpen} timeout={180} unmountOnExit>
        <Box
          className="dual-cue-subblock"
          sx={{
            mt: 1.35,
            p: { xs: 1.5, sm: 1.85 },
            display: 'flex',
            flexDirection: 'column',
            gap: 1.75,
          }}
        >
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
              gap: 1.75,
            }}
          >
            {/* Media Type */}
            <Box>
              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: 'var(--text-muted)',
                  mb: 0.75,
                }}
              >
                {t('filterMediaType')}
              </Typography>
              <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {(
                  [
                    { id: 'all', label: t('mediaAll') },
                    { id: 'tv', label: t('mediaTv') },
                    { id: 'movie', label: t('mediaMovie') },
                  ] as const
                ).map((item) => {
                  const active = filters.mediaType === item.id;
                  return (
                    <Box
                      key={item.id}
                      component="button"
                      type="button"
                      onClick={() => onChange({ ...filters, mediaType: item.id })}
                      sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.55,
                        px: 1.2,
                        py: 0.5,
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        border: `1px solid ${active ? 'var(--brand-secondary-border)' : 'var(--border-structural)'}`,
                        backgroundColor: active ? 'var(--brand-secondary-soft)' : 'var(--surface-card)',
                        color: active ? 'var(--brand-secondary)' : 'var(--text-secondary)',
                      }}
                    >
                      {item.id === 'tv' && <Tv size={12} />}
                      {item.id === 'movie' && <Film size={12} />}
                      {item.label}
                    </Box>
                  );
                })}
              </Stack>
            </Box>

            {/* Show / Release Status */}
            <Box>
              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: 'var(--text-muted)',
                  mb: 0.75,
                }}
              >
                {t('filterShowState')}
              </Typography>
              <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                <Box
                  component="button"
                  type="button"
                  onClick={() => onChange({ ...filters, tmdbStatus: 'all' })}
                  sx={{
                    px: 1.15,
                    py: 0.5,
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: `1px solid ${filters.tmdbStatus === 'all' ? 'var(--brand-secondary-border)' : 'var(--border-structural)'}`,
                    backgroundColor: filters.tmdbStatus === 'all' ? 'var(--brand-secondary-soft)' : 'var(--surface-card)',
                    color: filters.tmdbStatus === 'all' ? 'var(--brand-secondary)' : 'var(--text-secondary)',
                  }}
                >
                  {t('statusAll')}
                </Box>
                {availableTmdbStates.map((st) => {
                  const active = filters.tmdbStatus === st;
                  return (
                    <Box
                      key={st}
                      component="button"
                      type="button"
                      onClick={() => onChange({ ...filters, tmdbStatus: active ? 'all' : st })}
                      sx={{
                        px: 1.15,
                        py: 0.5,
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        border: `1px solid ${active ? 'var(--brand-secondary-border)' : 'var(--border-structural)'}`,
                        backgroundColor: active ? 'var(--brand-secondary-soft)' : 'var(--surface-card)',
                        color: active ? 'var(--brand-secondary)' : 'var(--text-secondary)',
                      }}
                    >
                      {translateTmdbStatus(st)}
                    </Box>
                  );
                })}
              </Stack>
            </Box>

            {/* Quick Toggles */}
            <Box>
              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: 'var(--text-muted)',
                  mb: 0.75,
                }}
              >
                {t('filterCuration')}
              </Typography>
              <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                <Box
                  component="button"
                  type="button"
                  onClick={() => onChange({ ...filters, favoritesOnly: !filters.favoritesOnly })}
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.55,
                    px: 1.2,
                    py: 0.5,
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: `1px solid ${filters.favoritesOnly ? 'var(--accent-rating)' : 'var(--border-structural)'}`,
                    backgroundColor: filters.favoritesOnly ? 'var(--accent-rating-soft)' : 'var(--surface-card)',
                    color: filters.favoritesOnly ? 'var(--accent-rating)' : 'var(--text-secondary)',
                  }}
                >
                  <Star size={12} fill={filters.favoritesOnly ? 'currentColor' : 'none'} />
                  {t('filterFavoritesOnly')}
                </Box>

                <Box
                  component="button"
                  type="button"
                  onClick={() => onChange({ ...filters, ratedOnly: !filters.ratedOnly })}
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.55,
                    px: 1.2,
                    py: 0.5,
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: `1px solid ${filters.ratedOnly ? 'var(--brand-primary-border)' : 'var(--border-structural)'}`,
                    backgroundColor: filters.ratedOnly ? 'var(--brand-primary-soft)' : 'var(--surface-card)',
                    color: filters.ratedOnly ? 'var(--brand-primary-text)' : 'var(--text-secondary)',
                  }}
                >
                  <Sparkles size={12} />
                  {t('filterRatedOnly')}
                </Box>
              </Stack>
            </Box>
          </Box>

          {/* Genres Multi-select */}
          {availableGenres.length > 0 && (
            <Box>
              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: 'var(--text-muted)',
                  mb: 0.75,
                }}
              >
                {t('filterGenres')}
              </Typography>
              <Stack direction="row" spacing={0.65} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {availableGenres.map(([genre, count]) => {
                  const active = filters.genres.includes(genre);
                  return (
                    <Box
                      key={genre}
                      component="button"
                      type="button"
                      onClick={() => toggleGenre(genre)}
                      sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.55,
                        px: 1.1,
                        py: 0.42,
                        borderRadius: 'var(--radius-pill)',
                        fontSize: '0.73rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        border: `1px solid ${active ? 'var(--brand-secondary-border)' : 'var(--border-structural)'}`,
                        backgroundColor: active ? 'var(--brand-secondary-soft)' : 'var(--surface-card)',
                        color: active ? 'var(--brand-secondary)' : 'var(--text-secondary)',
                        '&:hover': { borderColor: 'var(--border-strong)', color: 'var(--text-primary)' },
                      }}
                    >
                      {translateGenre(genre)}
                      <Box component="span" className="tabular-nums" sx={{ opacity: 0.72, fontSize: '0.69rem' }}>
                        {count}
                      </Box>
                    </Box>
                  );
                })}
              </Stack>
            </Box>
          )}
        </Box>
      </Collapse>

      {/* Row 3 (Conditional): Active Removable Filter Chips + Filtered Count */}
      {activeChips.length > 0 && (
        <Stack
          direction="row"
          sx={{
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1,
            mt: 1.15,
            pt: 1.1,
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <Stack direction="row" spacing={0.65} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            {activeChips.map((chip) => (
              <Box
                key={chip.key}
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.5,
                  pl: 1.05,
                  pr: 0.5,
                  py: 0.25,
                  borderRadius: 'var(--radius-pill)',
                  fontSize: '0.73rem',
                  fontWeight: 600,
                  backgroundColor: 'var(--brand-secondary-soft)',
                  border: '1px solid var(--brand-secondary-border)',
                  color: 'var(--brand-secondary)',
                }}
              >
                <span>{chip.label}</span>
                <Box
                  component="button"
                  type="button"
                  onClick={chip.onRemove}
                  aria-label={`Remove ${chip.label}`}
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 18,
                    height: 18,
                    border: 'none',
                    borderRadius: '50%',
                    backgroundColor: 'transparent',
                    color: 'inherit',
                    cursor: 'pointer',
                    p: 0,
                    '&:hover': { backgroundColor: 'rgba(128,128,128,0.22)' },
                  }}
                >
                  <X size={11} />
                </Box>
              </Box>
            ))}

            <Button
              size="small"
              onClick={onClearAll}
              sx={{
                minWidth: 'auto',
                px: 0.9,
                py: 0.2,
                fontSize: '0.73rem',
                fontWeight: 600,
                color: 'var(--brand-primary-text)',
                '&:hover': { backgroundColor: 'var(--brand-primary-soft)' },
              }}
            >
              {t('filterClearAll')}
            </Button>
          </Stack>

          <Typography variant="caption" className="tabular-nums" sx={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
            {t('resultsShowing')}{' '}
            <Box component="strong" sx={{ color: 'var(--text-primary)' }}>
              {filteredCount}
            </Box>{' '}
            {t('resultsOf')}{' '}
            <Box component="strong" sx={{ color: 'var(--text-primary)' }}>
              {shows.length}
            </Box>
          </Typography>
        </Stack>
      )}
    </Box>
  );
}
