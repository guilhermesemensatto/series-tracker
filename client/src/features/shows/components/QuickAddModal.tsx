import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Check, Film, Plus, Search, Star, Tv, X } from 'lucide-react';
import { Shows } from '../../../lib/api/agent';
import type { MediaType, TmdbSearchItem, TrackedShow } from '../../../lib/types/shows';
import { useI18n } from '../../../app/i18n/i18nContext';
import { toast } from 'react-toastify';

interface QuickAddModalProps {
  open: boolean;
  onClose: () => void;
  trackedShows: TrackedShow[];
  onAdded: () => void;
}

export default function QuickAddModal({ open, onClose, trackedShows, onAdded }: QuickAddModalProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [mediaFilter, setMediaFilter] = useState<'all' | 'tv' | 'movie'>('all');
  const [results, setResults] = useState<TmdbSearchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [addingKey, setAddingKey] = useState<string | null>(null);

  const trackedSet = new Set(trackedShows.map((s) => `${s.mediaType}:${s.tmdbId}`));
  const trimmedQuery = query.trim();
  const visibleResults = trimmedQuery.length < 2 ? [] : results;
  const isSearching = trimmedQuery.length >= 2 && loading;

  const handleClose = () => {
    setQuery('');
    setResults([]);
    setAddingKey(null);
    setLoading(false);
    onClose();
  };

  useEffect(() => {
    if (!open || trimmedQuery.length < 2) return;
    let active = true;

    const timer = setTimeout(() => {
      setLoading(true);
      Shows.search(trimmedQuery, mediaFilter)
        .then((res) => {
          if (active) setResults(res.data || []);
        })
        .catch(() => {
          if (active) setResults([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [trimmedQuery, mediaFilter, open]);

  const handleAdd = async (item: TmdbSearchItem) => {
    const mediaType: MediaType = item.media_type === 'movie' ? 'movie' : 'tv';
    const key = `${mediaType}:${item.id}`;
    setAddingKey(key);
    try {
      await Shows.add(item.id, mediaType);
      toast.success(t('toastAdded'));
      onAdded();
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 400) {
        toast.error(t('toastAlreadyTracked'));
      } else {
        toast.error(t('toastAddError'));
      }
    } finally {
      setAddingKey(null);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      transitionDuration={{ enter: 150, exit: 120 }}
      slotProps={{
        backdrop: {
          sx: {
            backgroundColor: 'var(--surface-overlay)',
            backdropFilter: 'blur(8px)',
          },
        },
        paper: {
          sx: {
            backgroundColor: 'var(--surface-card)',
            backgroundImage: 'none',
            border: '1px solid var(--border-strong)',
            boxShadow: 'var(--shadow-elevated)',
          },
        },
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 2,
          pb: 1.5,
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
            {t('addModalTitle')}
          </Typography>
          <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.25 }}>
            {t('addModalSubtitle')}
          </Typography>
        </Box>
        <IconButton
          size="small"
          onClick={handleClose}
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
      </DialogTitle>

      <DialogContent sx={{ pt: '16px !important', pb: 2.5 }}>
        {/* Search Input */}
        <TextField
          autoFocus
          fullWidth
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('addModalPlaceholder')}
          size="small"
          sx={{ '& .MuiOutlinedInput-root': { height: 42 } }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={18} style={{ color: 'var(--text-secondary)' }} />
                </InputAdornment>
              ),
              endAdornment: query ? (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={() => setQuery('')} sx={{ color: 'var(--text-secondary)' }}>
                    <X size={15} />
                  </IconButton>
                </InputAdornment>
              ) : null,
            },
          }}
        />

        {/* Media Type Pills */}
        <Stack direction="row" spacing={1} sx={{ mt: 1.5, mb: 2 }}>
          {(
            [
              { id: 'all', label: t('mediaAll') },
              { id: 'tv', label: t('mediaTv') },
              { id: 'movie', label: t('mediaMovie') },
            ] as const
          ).map((tab) => {
            const active = mediaFilter === tab.id;
            return (
              <Box
                key={tab.id}
                component="button"
                type="button"
                onClick={() => setMediaFilter(tab.id)}
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.65,
                  px: 1.5,
                  py: 0.65,
                  borderRadius: 'var(--radius-pill)',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: `1px solid ${active ? 'var(--brand-secondary-border)' : 'var(--border-structural)'}`,
                  backgroundColor: active ? 'var(--brand-secondary-soft)' : 'var(--surface-subblock)',
                  color: active ? 'var(--brand-secondary)' : 'var(--text-secondary)',
                  transition: 'all 0.16s ease',
                  '&:hover': {
                    borderColor: 'var(--border-strong)',
                    color: active ? 'var(--brand-secondary)' : 'var(--text-primary)',
                  },
                }}
              >
                {tab.id === 'tv' && <Tv size={13} />}
                {tab.id === 'movie' && <Film size={13} />}
                {tab.label}
              </Box>
            );
          })}
        </Stack>

        {/* Results */}
        <Box sx={{ maxHeight: 400, overflowY: 'auto', pr: 0.5 }}>
          {query.trim().length < 2 ? (
            <Box
              sx={{
                py: 5,
                px: 2,
                textAlign: 'center',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--surface-subblock)',
                border: '1px dashed var(--border-structural)',
              }}
            >
              <Search size={28} style={{ color: 'var(--text-muted)', marginBottom: 8 }} />
              <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                {t('addModalMinChars')}
              </Typography>
            </Box>
          ) : isSearching ? (
            <Stack spacing={1.25}>
              {[1, 2, 3, 4].map((n) => (
                <Box
                  key={n}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.75,
                    p: 1.25,
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--surface-subblock)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <Skeleton variant="rounded" width={46} height={69} />
                  <Box sx={{ flexGrow: 1 }}>
                    <Skeleton width="60%" height={22} />
                    <Skeleton width="35%" height={16} />
                  </Box>
                  <Skeleton variant="rounded" width={84} height={32} />
                </Box>
              ))}
            </Stack>
          ) : visibleResults.length === 0 ? (
            <Box
              sx={{
                py: 5,
                px: 2,
                textAlign: 'center',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--surface-subblock)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                {t('addModalNoResults')}
              </Typography>
            </Box>
          ) : (
            <Stack spacing={1.1}>
              {visibleResults.map((item) => {
                const mediaType: MediaType = item.media_type === 'movie' ? 'movie' : 'tv';
                const itemKey = `${mediaType}:${item.id}`;
                const alreadyAdded = trackedSet.has(itemKey);
                const isAdding = addingKey === itemKey;
                const year = item.first_air_date ? item.first_air_date.slice(0, 4) : t('addModalUnknownYear');

                return (
                  <Box
                    key={itemKey}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.75,
                      p: 1.25,
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--surface-subblock)',
                      border: '1px solid var(--border-subtle)',
                      transition: 'border-color 0.16s ease, background-color 0.16s ease',
                      '&:hover': {
                        borderColor: 'var(--border-strong)',
                        backgroundColor: 'var(--surface-subblock-hover)',
                      },
                    }}
                  >
                    {/* Strict 2:3 Poster */}
                    <Box
                      sx={{
                        width: 48,
                        aspectRatio: '2 / 3',
                        borderRadius: 'var(--radius-xs)',
                        overflow: 'hidden',
                        flexShrink: 0,
                        backgroundColor: 'var(--surface-card)',
                        border: '1px solid var(--border-structural)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {item.poster_path ? (
                        <img
                          src={`https://image.tmdb.org/t/p/w200${item.poster_path}`}
                          alt={item.name}
                          loading="lazy"
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      ) : mediaType === 'movie' ? (
                        <Film size={18} style={{ color: 'var(--text-muted)' }} />
                      ) : (
                        <Tv size={18} style={{ color: 'var(--text-muted)' }} />
                      )}
                    </Box>

                    {/* Title & Meta */}
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Typography
                        variant="body2"
                        noWrap
                        title={item.name}
                        sx={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.92rem' }}
                      >
                        {item.name}
                      </Typography>

                      <Stack direction="row" spacing={1} sx={{ alignItems: "center", mt: 0.4, flexWrap: 'wrap' }}>
                        <Box
                          sx={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 0.4,
                            px: 0.85,
                            py: 0.2,
                            borderRadius: 'var(--radius-xs)',
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            backgroundColor:
                              mediaType === 'movie' ? 'var(--accent-streak-soft)' : 'var(--brand-secondary-soft)',
                            color: mediaType === 'movie' ? 'var(--accent-streak)' : 'var(--brand-secondary)',
                          }}
                        >
                          {mediaType === 'movie' ? <Film size={11} /> : <Tv size={11} />}
                          {mediaType === 'movie' ? t('badgeMovie') : t('badgeSeries')}
                        </Box>

                        <Typography variant="caption" className="tabular-nums" sx={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                          {year}
                        </Typography>

                        {item.vote_average > 0 && (
                          <Stack direction="row" spacing={0.35} sx={{ alignItems: "center" }}>
                            <Star size={11} fill="var(--accent-rating)" color="var(--accent-rating)" />
                            <Typography variant="caption" className="tabular-nums" sx={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                              {item.vote_average.toFixed(1)}
                            </Typography>
                          </Stack>
                        )}
                      </Stack>

                      {item.overview && (
                        <Typography
                          variant="caption"
                          sx={{
                            color: 'var(--text-muted)',
                            display: '-webkit-box',
                            WebkitLineClamp: 1,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            mt: 0.4,
                          }}
                        >
                          {item.overview}
                        </Typography>
                      )}
                    </Box>

                    {/* Action */}
                    {alreadyAdded ? (
                      <Box
                        sx={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 0.5,
                          px: 1.25,
                          py: 0.65,
                          borderRadius: 'var(--radius-pill)',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          backgroundColor: 'var(--status-completed-bg)',
                          color: 'var(--status-completed-fg)',
                          border: '1px solid var(--status-completed-border)',
                          flexShrink: 0,
                        }}
                      >
                        <Check size={13} />
                        {t('addModalAddedBadge')}
                      </Box>
                    ) : (
                      <Button
                        size="small"
                        variant="contained"
                        disabled={isAdding || addingKey !== null}
                        onClick={() => handleAdd(item)}
                        startIcon={isAdding ? <CircularProgress size={13} color="inherit" /> : <Plus size={15} />}
                        sx={{
                          flexShrink: 0,
                          px: 1.6,
                          py: 0.7,
                          fontSize: '0.78rem',
                          backgroundColor: 'var(--brand-primary)',
                          color: 'var(--brand-primary-fg)',
                          '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                        }}
                      >
                        {isAdding ? t('addModalAddingBtn') : t('addModalAddBtn')}
                      </Button>
                    )}
                  </Box>
                );
              })}
            </Stack>
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
}
