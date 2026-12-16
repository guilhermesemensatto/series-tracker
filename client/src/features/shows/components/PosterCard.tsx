import { useState } from 'react';
import {
  Box,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Check,
  CheckCircle2,
  Film,
  MoreVertical,
  Star,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import { Link } from 'react-router';
import type { TrackedShow, UserShowStatus } from '../../../lib/types/shows';
import { STATUS_STYLES, USER_STATUS_ORDER, formatEpisodeCode } from '../showStatusConfig';
import { useI18n } from '../../../app/i18n/i18nContext';

interface PosterCardProps {
  show: TrackedShow;
  onToggleFavorite: (show: TrackedShow) => void;
  onChangeStatus: (show: TrackedShow, status: UserShowStatus) => void;
  onChangeRating: (show: TrackedShow, rating: number | null) => void;
  onRemove: (show: TrackedShow) => void;
}

export default function PosterCard({
  show,
  onToggleFavorite,
  onChangeStatus,
  onChangeRating,
  onRemove,
}: PosterCardProps) {
  const { t, translateStatus } = useI18n();
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const menuOpen = Boolean(menuAnchor);

  const statusSpec = STATUS_STYLES[show.userStatus] ?? STATUS_STYLES.PlanToWatch;
  const StatusIcon = statusSpec.icon;

  const progressPct =
    show.totalEpisodes > 0
      ? Math.min(100, Math.round((show.watchedEpisodes / show.totalEpisodes) * 100))
      : show.userStatus === 'Completed'
        ? 100
        : 0;

  const isMovie = show.mediaType === 'movie';

  const handleOpenMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setMenuAnchor(e.currentTarget);
  };

  const handleQuickFav = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleFavorite(show);
  };

  return (
    <>
      <Box
        component={Link}
        to={`/shows/${show.id}`}
        sx={{
          textDecoration: 'none',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 'var(--radius-lg)',
          overflow: 'hidden',
          backgroundColor: 'var(--surface-card)',
          border: '1px solid var(--border-structural)',
          boxShadow: 'var(--shadow-card)',
          transition: 'transform 0.22s var(--ease-standard), border-color 0.22s ease, box-shadow 0.22s ease',
          '&:hover': {
            transform: 'translateY(-3px)',
            borderColor: 'var(--border-strong)',
            boxShadow: 'var(--shadow-card-hover)',
          },
          '&:hover .poster-img': {
            transform: 'scale(1.035)',
          },
          '&:hover .poster-action-bar': {
            opacity: 1,
          },
        }}
      >
        {/* Strict 2:3 Poster Frame */}
        <Box
          sx={{
            position: 'relative',
            width: '100%',
            aspectRatio: '2 / 3',
            overflow: 'hidden',
            backgroundColor: 'var(--surface-subblock)',
          }}
        >
          {show.posterPath ? (
            <Box
              component="img"
              className="poster-img"
              src={`https://image.tmdb.org/t/p/w500${show.posterPath}`}
              alt={show.name}
              loading="lazy"
              sx={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                transition: 'transform 0.38s var(--ease-snappy)',
              }}
            />
          ) : (
            <Box
              sx={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 1,
                color: 'var(--text-muted)',
                p: 2,
              }}
            >
              {isMovie ? <Film size={32} /> : <Tv size={32} />}
              <Typography variant="caption" sx={{ textAlign: "center", fontWeight: 600 }}>
                {show.name}
              </Typography>
            </Box>
          )}

          {/* Top-Left Zone: High-Contrast Status Pill (WCAG AA on ANY poster) */}
          <Box
            sx={{
              position: 'absolute',
              top: 8,
              left: 8,
              zIndex: 3,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.55,
              px: 0.9,
              py: 0.4,
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--scrim-poster-top)',
              backdropFilter: 'blur(8px)',
              border: `1px solid ${statusSpec.border}`,
              maxWidth: 'calc(100% - 78px)',
            }}
          >
            <StatusIcon size={11} strokeWidth={2.4} style={{ color: statusSpec.fg, flexShrink: 0 }} />
            <Typography
              variant="caption"
              noWrap
              sx={{
                fontSize: '0.67rem',
                fontWeight: 700,
                lineHeight: 1,
                color: '#f8fafc',
                letterSpacing: '0.01em',
              }}
            >
              {translateStatus(show.userStatus)}
            </Typography>
          </Box>

          {/* Top-Right Zone: Favorite + Context Menu (Zero Overlap, High Contrast on Bright Posters) */}
          <Stack
            direction="row"
            spacing={0.5}
            className="poster-action-bar"
            sx={{
              position: 'absolute',
              top: 8,
              right: 8,
              zIndex: 4,
              opacity: show.isFavorite || menuOpen ? 1 : 0.88,
              transition: 'opacity 0.18s ease',
            }}
          >
            <Tooltip title={show.isFavorite ? t('actionUnfavorite') : t('actionFavorite')} arrow>
              <IconButton
                size="small"
                onClick={handleQuickFav}
                aria-label={show.isFavorite ? t('actionUnfavorite') : t('actionFavorite')}
                sx={{
                  width: 28,
                  height: 28,
                  backgroundColor: 'var(--scrim-poster-top)',
                  backdropFilter: 'blur(8px)',
                  border: `1px solid ${show.isFavorite ? 'var(--accent-rating)' : 'rgba(255,255,255,0.22)'}`,
                  color: show.isFavorite ? 'var(--accent-rating)' : '#e2e8f0',
                  '&:hover': {
                    backgroundColor: 'rgba(11,16,29,0.95)',
                    color: 'var(--accent-rating)',
                  },
                }}
              >
                <Star size={13} fill={show.isFavorite ? 'currentColor' : 'none'} strokeWidth={2.2} />
              </IconButton>
            </Tooltip>

            <IconButton
              size="small"
              onClick={handleOpenMenu}
              aria-label="Title actions"
              sx={{
                width: 28,
                height: 28,
                backgroundColor: 'var(--scrim-poster-top)',
                backdropFilter: 'blur(8px)',
                border: '1px solid rgba(255,255,255,0.22)',
                color: '#f8fafc',
                '&:hover': {
                  backgroundColor: 'rgba(11,16,29,0.95)',
                  borderColor: 'rgba(255,255,255,0.45)',
                },
              }}
            >
              <MoreVertical size={14} />
            </IconButton>
          </Stack>

          {/* Bottom Scrim: Media Type / User Rating + Seamless Progress Bar */}
          <Box
            sx={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              pt: 4,
              pb: 1.25,
              px: 1.15,
              background: 'var(--scrim-poster-bottom)',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: 1,
              zIndex: 2,
            }}
          >
            <Stack direction="row" spacing={0.6} sx={{ alignItems: "center" }}>
              {isMovie && (
                <Box
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.4,
                    px: 0.75,
                    py: 0.25,
                    borderRadius: 'var(--radius-xs)',
                    backgroundColor: 'rgba(11,16,29,0.82)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    color: '#f8fafc',
                    fontSize: '0.66rem',
                    fontWeight: 700,
                  }}
                >
                  <Film size={10} />
                  {t('badgeMovie')}
                </Box>
              )}

              {show.rating !== null && show.rating > 0 && (
                <Box
                  className="tabular-nums"
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.35,
                    px: 0.75,
                    py: 0.25,
                    borderRadius: 'var(--radius-xs)',
                    backgroundColor: 'rgba(11,16,29,0.86)',
                    border: '1px solid rgba(251, 191, 36, 0.5)',
                    color: 'var(--accent-rating)',
                    fontSize: '0.68rem',
                    fontWeight: 800,
                  }}
                >
                  <Star size={10} fill="currentColor" />
                  {show.rating.toFixed(1)}
                </Box>
              )}
            </Stack>

            {!isMovie && show.totalEpisodes > 0 && (
              <Typography
                variant="caption"
                className="tabular-nums"
                sx={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  color: '#f1f5f9',
                  textShadow: '0 1px 4px rgba(0,0,0,0.85)',
                }}
              >
                {show.watchedEpisodes}/{show.totalEpisodes}
              </Typography>
            )}
          </Box>

          {/* Bottom Progress Track */}
          <Box
            sx={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 4,
              backgroundColor: 'rgba(255,255,255,0.22)',
              zIndex: 3,
            }}
          >
            <Box
              sx={{
                height: '100%',
                width: `${progressPct}%`,
                backgroundColor: progressPct === 100 ? 'var(--status-completed-fg)' : statusSpec.fg,
                transition: 'width 0.35s var(--ease-standard)',
              }}
            />
          </Box>
        </Box>

        {/* Card Footer (Structured Plane 1, Zero Dead Space) */}
        <Box sx={{ p: 1.35, display: 'flex', flexDirection: 'column', gap: 0.45 }}>
          <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", justifyContent: "space-between" }}>
            <Typography
              variant="subtitle2"
              noWrap
              title={show.name}
              sx={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '0.9rem',
                color: 'var(--text-primary)',
                lineHeight: 1.25,
                minWidth: 0,
              }}
            >
              {show.name}
            </Typography>

            <Typography
              variant="caption"
              className="tabular-nums"
              sx={{
                fontWeight: 800,
                fontSize: '0.74rem',
                color: progressPct === 100 ? 'var(--status-completed-fg)' : 'var(--text-secondary)',
                flexShrink: 0,
              }}
            >
              {progressPct}%
            </Typography>
          </Stack>

          <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", justifyContent: "space-between" }}>
            <Typography
              variant="caption"
              noWrap
              className="tabular-nums"
              sx={{
                fontSize: '0.74rem',
                fontWeight: 600,
                color: progressPct === 100 ? 'var(--status-completed-fg)' : 'var(--text-secondary)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.45,
                minWidth: 0,
              }}
            >
              {isMovie ? (
                progressPct === 100 ? (
                  <>
                    <CheckCircle2 size={12} />
                    {t('movieWatched')}
                  </>
                ) : (
                  t('moviePending')
                )
              ) : progressPct === 100 ? (
                <>
                  <CheckCircle2 size={12} />
                  {t('completedLabel')}
                </>
              ) : show.upNext ? (
                <>
                  {t('upNextPrefix')}{' '}
                  <Box component="span" sx={{ color: 'var(--text-primary)', fontWeight: 700 }}>
                    {formatEpisodeCode(show.upNext.seasonNumber, show.upNext.episodeNumber)}
                  </Box>
                </>
              ) : (
                t('allCaughtUp')
              )}
            </Typography>

            {show.firstAirDate && (
              <Typography
                variant="caption"
                className="tabular-nums"
                sx={{ fontSize: '0.7rem', color: 'var(--text-muted)', flexShrink: 0 }}
              >
                {show.firstAirDate.slice(0, 4)}
              </Typography>
            )}
          </Stack>
        </Box>
      </Box>

      {/* Rich Context Menu: Favorite + 5 Statuses + 1–5 Star Rating + Remove */}
      <Menu
        anchorEl={menuAnchor}
        open={menuOpen}
        onClose={() => setMenuAnchor(null)}
        slotProps={{
          paper: {
            sx: {
              minWidth: 230,
              p: 0.75,
            },
          },
        }}
      >
        <MenuItem
          onClick={() => {
            onToggleFavorite(show);
            setMenuAnchor(null);
          }}
          sx={{ borderRadius: 'var(--radius-sm)', py: 0.85 }}
        >
          <ListItemIcon sx={{ minWidth: 30, color: 'var(--accent-rating)' }}>
            <Star size={15} fill={show.isFavorite ? 'currentColor' : 'none'} />
          </ListItemIcon>
          <ListItemText slotProps={{ primary: { variant: 'body2', sx: { fontWeight: 600 } } }}>
            {show.isFavorite ? t('actionUnfavorite') : t('actionFavorite')}
          </ListItemText>
        </MenuItem>

        <Divider sx={{ my: 0.75, borderColor: 'var(--border-subtle)' }} />

        <Typography
          variant="caption"
          sx={{
            px: 1.5,
            py: 0.35,
            display: 'block',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.07em',
            color: 'var(--text-muted)',
          }}
        >
          {t('actionChangeStatus')}
        </Typography>

        {USER_STATUS_ORDER.map((st) => {
          const spec = STATUS_STYLES[st];
          const Icon = spec.icon;
          const active = show.userStatus === st;
          return (
            <MenuItem
              key={st}
              onClick={() => {
                onChangeStatus(show, st);
                setMenuAnchor(null);
              }}
              sx={{
                borderRadius: 'var(--radius-sm)',
                py: 0.7,
                backgroundColor: active ? spec.bg : 'transparent',
              }}
            >
              <ListItemIcon sx={{ minWidth: 30, color: spec.fg }}>
                <Icon size={15} />
              </ListItemIcon>
              <ListItemText
                slotProps={{
                  primary: {
                    variant: 'body2',
                    sx: {
                      fontWeight: active ? 700 : 500,
                      color: active ? spec.fg : 'var(--text-primary)',
                    },
                  },
                }}
              >
                {translateStatus(st)}
              </ListItemText>
              {active && <Check size={14} style={{ color: spec.fg }} />}
            </MenuItem>
          );
        })}

        <Divider sx={{ my: 0.75, borderColor: 'var(--border-subtle)' }} />

        {/* Interactive 1–5 Star Rating Picker */}
        <Box sx={{ px: 1.5, py: 0.6 }}>
          <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 0.6 }}>
            <Typography
              variant="caption"
              sx={{
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: 'var(--text-muted)',
              }}
            >
              {t('actionRate')}
            </Typography>
            {show.rating !== null && (
              <IconButton
                size="small"
                onClick={() => {
                  onChangeRating(show, null);
                  setMenuAnchor(null);
                }}
                title={t('actionClearRating')}
                sx={{ p: 0.25, color: 'var(--text-muted)' }}
              >
                <X size={13} />
              </IconButton>
            )}
          </Stack>
          <Stack direction="row" spacing={0.4}>
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = (show.rating ?? 0) >= star;
              return (
                <IconButton
                  key={star}
                  size="small"
                  onClick={() => {
                    onChangeRating(show, show.rating === star ? null : star);
                    setMenuAnchor(null);
                  }}
                  sx={{
                    p: 0.55,
                    color: filled ? 'var(--accent-rating)' : 'var(--text-muted)',
                    '&:hover': {
                      color: 'var(--accent-rating)',
                      backgroundColor: 'var(--accent-rating-soft)',
                    },
                  }}
                >
                  <Star size={17} fill={filled ? 'currentColor' : 'none'} />
                </IconButton>
              );
            })}
          </Stack>
        </Box>

        <Divider sx={{ my: 0.75, borderColor: 'var(--border-subtle)' }} />

        <MenuItem
          onClick={() => {
            onRemove(show);
            setMenuAnchor(null);
          }}
          sx={{
            borderRadius: 'var(--radius-sm)',
            py: 0.85,
            color: 'var(--status-dropped-fg)',
          }}
        >
          <ListItemIcon sx={{ minWidth: 30, color: 'inherit' }}>
            <Trash2 size={15} />
          </ListItemIcon>
          <ListItemText slotProps={{ primary: { variant: 'body2', sx: { fontWeight: 600 } } }}>
            {t('actionRemove')}
          </ListItemText>
        </MenuItem>
      </Menu>
    </>
  );
}
