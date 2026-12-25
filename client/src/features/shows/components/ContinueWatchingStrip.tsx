import { useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { CheckCircle2, Play } from 'lucide-react';
import { Link } from 'react-router';
import type { ContinueWatchingItem } from '../../../lib/types/shows';
import { formatEpisodeCode } from '../showStatusConfig';
import { useI18n } from '../../../app/i18n/i18nContext';

interface ContinueWatchingStripProps {
  items: ContinueWatchingItem[];
  onQuickCheckIn: (item: ContinueWatchingItem) => Promise<void>;
}

export default function ContinueWatchingStrip({
  items,
  onQuickCheckIn,
}: ContinueWatchingStripProps) {
  const { t } = useI18n();
  const [busyEpisodeId, setBusyEpisodeId] = useState<number | null>(null);

  if (items.length === 0) return null;

  const handleCheckIn = async (item: ContinueWatchingItem) => {
    setBusyEpisodeId(item.episodeId);
    try {
      await onQuickCheckIn(item);
    } finally {
      setBusyEpisodeId(null);
    }
  };

  return (
    <Box sx={{ mb: 2.25 }}>
      <Stack
        direction="row"
        sx={{ alignItems: 'baseline', justifyContent: 'space-between', mb: 1.1, gap: 1 }}
      >
        <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center' }}>
          <Play size={15} fill="currentColor" style={{ color: 'var(--brand-primary-text)' }} />
          <Typography
            variant="subtitle2"
            sx={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: '0.95rem',
              color: 'var(--text-primary)',
            }}
          >
            {t('continueWatchingTitle')}
          </Typography>
        </Stack>
        <Typography
          variant="caption"
          sx={{ color: 'var(--text-muted)', fontSize: '0.75rem', display: { xs: 'none', sm: 'block' } }}
        >
          {t('continueWatchingSub')}
        </Typography>
      </Stack>

      <Box
        className="no-scrollbar"
        sx={{
          display: 'grid',
          gridAutoFlow: 'column',
          gridAutoColumns: { xs: 'minmax(255px, 82%)', sm: 'minmax(270px, 285px)' },
          gap: 1.5,
          overflowX: 'auto',
          pb: 0.5,
        }}
      >
        {items.map((item) => {
          const code = formatEpisodeCode(item.seasonNumber, item.episodeNumber);
          const pct = item.totalEpisodes > 0 ? Math.round((item.watchedEpisodes / item.totalEpisodes) * 100) : 0;
          const imgPath = item.stillPath || item.backdropPath || item.posterPath;
          const isBusy = busyEpisodeId === item.episodeId;

          return (
            <Box
              key={`${item.showId}-${item.episodeId}`}
              className="dual-cue-card"
              sx={{
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                transition: 'border-color var(--duration-fast) ease, transform var(--duration-fast) ease',
                '&:hover': {
                  borderColor: 'var(--border-strong)',
                  transform: 'translateY(-1px)',
                },
              }}
            >
              {/* 16:9 Episode Still Preview */}
              <Box
                component={Link}
                to={`/shows/${item.showId}`}
                sx={{
                  position: 'relative',
                  display: 'block',
                  width: '100%',
                  aspectRatio: '16 / 9',
                  backgroundColor: 'var(--surface-subblock)',
                  overflow: 'hidden',
                  textDecoration: 'none',
                }}
              >
                {imgPath && (
                  <img
                    src={`https://image.tmdb.org/t/p/w500${imgPath}`}
                    alt={item.showName}
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                )}
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(180deg, rgba(10,12,17,0.08) 0%, rgba(10,12,17,0.88) 100%)',
                    p: 1.15,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                  }}
                >
                  <Typography
                    variant="caption"
                    className="tabular-nums"
                    sx={{
                      color: '#2ec4b6',
                      fontWeight: 800,
                      fontSize: '0.68rem',
                      letterSpacing: '0.06em',
                    }}
                  >
                    {code}
                  </Typography>
                  <Typography
                    variant="body2"
                    noWrap
                    sx={{
                      fontFamily: 'var(--font-display)',
                      fontWeight: 700,
                      fontSize: '0.86rem',
                      color: '#f4f2ee',
                      lineHeight: 1.2,
                    }}
                  >
                    {item.showName}
                  </Typography>
                </Box>

                {/* Progress Bar */}
                <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: 'rgba(255,255,255,0.2)' }}>
                  <Box sx={{ height: '100%', width: `${pct}%`, backgroundColor: 'var(--brand-secondary)' }} />
                </Box>
              </Box>

              {/* Footer: Episode Title + 1-Click Check-In */}
              <Stack
                direction="row"
                spacing={1}
                sx={{
                  px: 1.25,
                  py: 1,
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography variant="caption" noWrap sx={{ display: 'block', color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.75rem' }}>
                    {item.episodeTitle || code}
                  </Typography>
                  <Typography variant="caption" className="tabular-nums" sx={{ color: 'var(--text-muted)', fontSize: '0.68rem' }}>
                    {item.watchedEpisodes}/{item.totalEpisodes} {t('episodesShort')}
                  </Typography>
                </Box>

                <Button
                  size="small"
                  variant="contained"
                  disabled={isBusy}
                  onClick={() => handleCheckIn(item)}
                  startIcon={<CheckCircle2 size={13} />}
                  sx={{
                    px: 1.25,
                    py: 0.45,
                    minWidth: 'auto',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--brand-primary)',
                    color: 'var(--brand-primary-fg)',
                    '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                  }}
                >
                  {t('continueWatchingMark')}
                </Button>
              </Stack>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
