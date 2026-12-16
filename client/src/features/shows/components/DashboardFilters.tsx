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
  tmdbStatus: string; // 'all' | 'Returning Series' | 'Ended' | 'Canceled' | 'Released'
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

  // Live counts per user status (respecting search & advanced filters except status itself)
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

  // Unique TMDB states present in library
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

  // Build removable active filter chips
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
    <Box className="dual-cue-card" sx={{ p: { xs: 1.75, sm: 2.25 }, mb: 3 }}>
      {/* Row 1: Search + Advanced Filters Toggle + Sort */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.25} sx={{ alignItems: { xs: 'stretch', sm: 'center' } }}
      >
        <TextField
          size="small"
          fullWidth
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          placeholder={t('filterSearchPlaceholder')}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={16} style={{ color: 'var(--text-muted)' }} />
                </InputAdornment>
              ),
              endAdornment: filters.search ? (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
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
          {/* Collapsible Advanced Filters Trigger (Progressive Disclosure) */}
          <Button
            variant="outlined"
            size="small"
            onClick={() => setAdvancedOpen((prev) => !prev)}
            startIcon={<SlidersHorizontal size={15} />}
            sx={{
              height: 40,
              px: 1.75,
              whiteSpace: 'nowrap',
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
                  ml: 0.85,
                  px: 0.75,
                  py: 0.1,
                  borderRadius: 'var(--radius-pill)',
                  fontSize: '0.72rem',
                  fontWeight: 800,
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
              <ArrowUpDown size={14} style={{ marginRight: 8, color: 'var(--text-muted)', flexShrink: 0 }} />
            }
            sx={{
              height: 40,
              minWidth: { xs: 150, sm: 185 },
              fontSize: '0.84rem',
              fontWeight: 600,
              backgroundColor: 'var(--surface-subblock)',
              '& .MuiSelect-select': {
                py: 0.8,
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

      {/* Row 2: Instant Primary Status Filter Pills with Live Counts */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.85,
          mt: 1.5,
          overflowX: 'auto',
          pb: 0.4,
          '&::-webkit-scrollbar': { height: 4 },
        }}
      >
        {/* "All" Pill */}
        {(() => {
          const active = filters.status === 'All';
          return (
            <Box
              component="button"
              type="button"
              onClick={() => onChange({ ...filters, status: 'All' })}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.75,
                px: 1.4,
                py: 0.65,
                borderRadius: 'var(--radius-pill)',
                fontFamily: 'var(--font-sans)',
                fontSize: '0.8rem',
                fontWeight: 600,
                whiteSpace: 'nowrap',
                cursor: 'pointer',
                border: `1px solid ${active ? 'var(--brand-primary-border)' : 'var(--border-structural)'}`,
                backgroundColor: active ? 'var(--brand-primary-soft)' : 'var(--surface-subblock)',
                color: active ? 'var(--brand-primary-text)' : 'var(--text-secondary)',
                transition: 'all 0.16s ease',
                '&:hover': {
                  borderColor: 'var(--border-strong)',
                  color: active ? 'var(--brand-primary-text)' : 'var(--text-primary)',
                },
              }}
            >
              {t('statusAll')}
              <Box
                component="span"
                className="tabular-nums"
                sx={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  opacity: 0.85,
                }}
              >
                {statusCounts.All}
              </Box>
            </Box>
          );
        })()}

        {/* 5 Semantic Status Pills */}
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
              onClick={() => onChange({ ...filters, status: active ? 'All' : st })}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.7,
                px: 1.35,
                py: 0.65,
                borderRadius: 'var(--radius-pill)',
                fontFamily: 'var(--font-sans)',
                fontSize: '0.8rem',
                fontWeight: 600,
                whiteSpace: 'nowrap',
                cursor: 'pointer',
                border: `1px solid ${active ? spec.border : 'var(--border-structural)'}`,
                backgroundColor: active ? spec.bg : 'var(--surface-subblock)',
                color: active ? spec.fg : 'var(--text-secondary)',
                opacity: !active && count === 0 ? 0.78 : 1,
                transition: 'all 0.16s ease',
                '&:hover': {
                  borderColor: spec.border,
                  color: spec.fg,
                },
              }}
            >
              <Icon size={13} strokeWidth={2.2} style={{ color: spec.fg }} />
              {translateStatus(st)}
              <Box
                component="span"
                className="tabular-nums"
                sx={{ fontSize: '0.72rem', fontWeight: 700, opacity: 0.85 }}
              >
                {count}
              </Box>
            </Box>
          );
        })}
      </Box>

      {/* Collapsible Advanced Filters (Plane 2 Sub-block) */}
      <Collapse in={advancedOpen} timeout={200} unmountOnExit>
        <Box
          className="dual-cue-subblock"
          sx={{
            mt: 1.75,
            p: 2,
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
              gap: 2,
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
                  mb: 0.85,
                }}
              >
                {t('filterMediaType')}
              </Typography>
              <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap" }}>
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
                        px: 1.25,
                        py: 0.55,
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
                  mb: 0.85,
                }}
              >
                {t('filterShowState')}
              </Typography>
              <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap" }}>
                <Box
                  component="button"
                  type="button"
                  onClick={() => onChange({ ...filters, tmdbStatus: 'all' })}
                  sx={{
                    px: 1.2,
                    py: 0.55,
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
                        px: 1.2,
                        py: 0.55,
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
                  mb: 0.85,
                }}
              >
                {t('filterCuration')}
              </Typography>
              <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap" }}>
                <Box
                  component="button"
                  type="button"
                  onClick={() => onChange({ ...filters, favoritesOnly: !filters.favoritesOnly })}
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.6,
                    px: 1.25,
                    py: 0.55,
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
                    gap: 0.6,
                    px: 1.25,
                    py: 0.55,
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
                  mb: 0.85,
                }}
              >
                {t('filterGenres')}
              </Typography>
              <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap" }}>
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
                        gap: 0.6,
                        px: 1.15,
                        py: 0.45,
                        borderRadius: 'var(--radius-pill)',
                        fontSize: '0.74rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        border: `1px solid ${active ? 'var(--brand-secondary-border)' : 'var(--border-structural)'}`,
                        backgroundColor: active ? 'var(--brand-secondary-soft)' : 'var(--surface-card)',
                        color: active ? 'var(--brand-secondary)' : 'var(--text-secondary)',
                        '&:hover': { borderColor: 'var(--border-strong)', color: 'var(--text-primary)' },
                      }}
                    >
                      {translateGenre(genre)}
                      <Box component="span" className="tabular-nums" sx={{ opacity: 0.72, fontSize: '0.7rem' }}>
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

      {/* Row 3: Results Count + Removable Active Filter Chips */}
      <Stack
        direction="row"
        sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1, mt: 1.5, pt: 1.25, borderTop: '1px solid var(--border-subtle)' }}
      >
        <Typography variant="caption" className="tabular-nums" sx={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
          {t('resultsShowing')}{' '}
          <Box component="strong" sx={{ color: 'var(--text-primary)' }}>
            {filteredCount}
          </Box>{' '}
          {t('resultsOf')}{' '}
          <Box component="strong" sx={{ color: 'var(--text-primary)' }}>
            {shows.length}
          </Box>{' '}
          {t('resultsTitles')}
        </Typography>

        {activeChips.length > 0 && (
          <Stack direction="row" spacing={0.75} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
            {activeChips.map((chip) => (
              <Box
                key={chip.key}
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.55,
                  pl: 1.1,
                  pr: 0.6,
                  py: 0.3,
                  borderRadius: 'var(--radius-pill)',
                  fontSize: '0.74rem',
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
                  <X size={12} />
                </Box>
              </Box>
            ))}

            <Button
              size="small"
              onClick={onClearAll}
              sx={{
                minWidth: 'auto',
                px: 1,
                py: 0.25,
                fontSize: '0.74rem',
                fontWeight: 700,
                color: 'var(--brand-primary-text)',
                '&:hover': { backgroundColor: 'var(--brand-primary-soft)' },
              }}
            >
              {t('filterClearAll')}
            </Button>
          </Stack>
        )}
      </Stack>
    </Box>
  );
}
