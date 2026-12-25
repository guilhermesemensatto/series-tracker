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
  const showUpNextInFooter = !isMovie && show.userStatus === 'Watching' && progressPct < 100 && Boolean(show.upNext);
  const showPartialPct = !isMovie && progressPct > 0 && progressPct < 100;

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
          transition:
            'transform var(--duration-base) var(--ease-standard), border-color var(--duration-fast) ease, box-shadow var(--duration-base) ease',
          '&:hover': {
            transform: 'translateY(-2px)',
            borderColor: 'var(--border-strong)',
            boxShadow: 'var(--shadow-card-hover)',
          },
          '&:hover .poster-img': {
            transform: 'scale(1.028)',
          },
          '&:hover .poster-action-reveal, &:focus-within .poster-action-reveal': {
            opacity: 1,
          },
        }}
      >
        {/* Strict 2:3 Poster Frame — Artwork First */}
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
                transition: 'transform 320ms var(--ease-snappy)',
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
                gap: 0.85,
                color: 'var(--text-muted)',
                p: 2,
              }}
            >
              {isMovie ? <Film size={28} strokeWidth={1.75} /> : <Tv size={28} strokeWidth={1.75} />}
              <Typography variant="caption" sx={{ textAlign: 'center', fontWeight: 600 }}>
                {show.name}
              </Typography>
            </Box>
          )}

          {/* Top-Left Zone: Only differentiate Movies cleanly (keeps series artwork uncluttered) */}
          {isMovie && (
            <Box
              sx={{
                position: 'absolute',
                top: 8,
                left: 8,
                zIndex: 3,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.45,
                px: 0.8,
                py: 0.32,
                borderRadius: 'var(--radius-xs)',
                backgroundColor: 'var(--scrim-poster-top)',
                backdropFilter: 'blur(8px)',
                border: '1px solid rgba(255, 255, 255, 0.18)',
                color: '#f8fafc',
                fontSize: '0.65rem',
                fontWeight: 700,
                letterSpacing: '0.02em',
              }}
            >
              <Film size={10} />
              {t('badgeMovie')}
            </Box>
          )}

          {/* Top-Right Zone: Favorite (pinned only if favorited) + Context Menu (hover/focus/touch) */}
          <Stack
            direction="row"
            spacing={0.5}
            sx={{
              position: 'absolute',
              top: 8,
              right: 8,
              zIndex: 4,
            }}
          >
            <Tooltip title={show.isFavorite ? t('actionUnfavorite') : t('actionFavorite')} arrow>
              <IconButton
                size="small"
                className={show.isFavorite || menuOpen ? undefined : 'poster-action-reveal'}
                onClick={handleQuickFav}
                aria-label={show.isFavorite ? t('actionUnfavorite') : t('actionFavorite')}
                sx={{
                  width: 30,
                  height: 30,
                  opacity: show.isFavorite || menuOpen ? 1 : 0,
                  transition: 'opacity var(--duration-fast) var(--ease-standard), background-color var(--duration-fast) ease',
                  '@media (hover: none)': {
                    opacity: 0.94,
                  },
                  backgroundColor: 'var(--scrim-poster-top)',
                  backdropFilter: 'blur(8px)',
                  border: `1px solid ${show.isFavorite ? 'var(--accent-rating)' : 'rgba(255,255,255,0.22)'}`,
                  color: show.isFavorite ? 'var(--accent-rating)' : '#f4f2ee',
                  '&:hover': {
                    backgroundColor: 'rgba(14,16,22,0.95)',
                    color: 'var(--accent-rating)',
                  },
                }}
              >
                <Star size={13} fill={show.isFavorite ? 'currentColor' : 'none'} strokeWidth={2.2} />
              </IconButton>
            </Tooltip>

            <IconButton
              size="small"
              className={menuOpen ? undefined : 'poster-action-reveal'}
              onClick={handleOpenMenu}
              aria-label={t('actionChangeStatus')}
              sx={{
                width: 30,
                height: 30,
                opacity: menuOpen ? 1 : 0,
                transition: 'opacity var(--duration-fast) var(--ease-standard), background-color var(--duration-fast) ease',
                '@media (hover: none)': {
                  opacity: 0.94,
                },
                backgroundColor: 'var(--scrim-poster-top)',
                backdropFilter: 'blur(8px)',
                border: '1px solid rgba(255,255,255,0.22)',
                color: '#f4f2ee',
                '&:hover': {
                  backgroundColor: 'rgba(14,16,22,0.95)',
                  borderColor: 'rgba(255,255,255,0.42)',
                },
              }}
            >
              <MoreVertical size={14} />
            </IconButton>
          </Stack>

          {/* Bottom Scrim: Rating (if rated) + Tabular Episode Counter */}
          <Box
            sx={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              pt: 4.5,
              pb: 1.1,
              px: 1.1,
              background: 'var(--scrim-poster-bottom)',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: 0.75,
              zIndex: 2,
            }}
          >
            <Box>
              {show.rating !== null && show.rating > 0 && (
                <Box
                  className="tabular-nums"
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.35,
                    px: 0.7,
                    py: 0.2,
                    borderRadius: 'var(--radius-xs)',
                    backgroundColor: 'rgba(14, 16, 22, 0.84)',
                    border: '1px solid rgba(245, 184, 65, 0.45)',
                    color: 'var(--accent-rating)',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                  }}
                >
                  <Star size={10} fill="currentColor" />
                  {show.rating.toFixed(1)}
                </Box>
              )}
            </Box>

            {!isMovie && show.totalEpisodes > 0 && (
              <Typography
                variant="caption"
                className="tabular-nums"
                sx={{
                  fontSize: '0.71rem',
                  fontWeight: 700,
                  color: '#f4f2ee',
                  textShadow: '0 1px 4px rgba(0, 0, 0, 0.9)',
                }}
              >
                {show.watchedEpisodes}/{show.totalEpisodes}
              </Typography>
            )}
          </Box>

          {/* Clean 3px Semantic Progress Track */}
          <Box
            sx={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 3,
              backgroundColor: 'rgba(255, 255, 255, 0.18)',
              zIndex: 3,
            }}
          >
            <Box
              sx={{
                height: '100%',
                width: `${progressPct}%`,
                backgroundColor: progressPct === 100 ? 'var(--status-completed-fg)' : statusSpec.fg,
                transition: 'width 320ms var(--ease-standard)',
              }}
            />
          </Box>
        </Box>

        {/* Clean 2-Line Footer (Zero Duplication) */}
        <Box sx={{ px: 1.2, py: 1.1, display: 'flex', flexDirection: 'column', gap: 0.4 }}>
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Typography
              variant="subtitle2"
              noWrap
              title={show.name}
              sx={{
                fontFamily: 'var(--font-display)',
                fontWeight: 600,
                fontSize: { xs: '0.84rem', sm: '0.88rem' },
                color: 'var(--text-primary)',
                lineHeight: 1.25,
                minWidth: 0,
              }}
            >
              {show.name}
            </Typography>

            {show.firstAirDate && (
              <Typography
                variant="caption"
                className="tabular-nums"
                sx={{ fontSize: '0.69rem', color: 'var(--text-muted)', flexShrink: 0 }}
              >
                {show.firstAirDate.slice(0, 4)}
              </Typography>
            )}
          </Stack>

          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography
              variant="caption"
              noWrap
              className="tabular-nums"
              sx={{
                fontSize: '0.73rem',
                fontWeight: 600,
                color: showUpNextInFooter ? 'var(--text-secondary)' : statusSpec.fg,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.45,
                minWidth: 0,
              }}
            >
              {isMovie ? (
                progressPct === 100 ? (
                  <>
                    <CheckCircle2 size={12} style={{ color: 'var(--status-completed-fg)', flexShrink: 0 }} />
                    <Box component="span" sx={{ color: 'var(--status-completed-fg)' }}>
                      {t('movieWatched')}
                    </Box>
                  </>
                ) : (
                  <>
                    <StatusIcon size={12} style={{ color: statusSpec.fg, flexShrink: 0 }} />
                    {translateStatus(show.userStatus)}
                  </>
                )
              ) : showUpNextInFooter && show.upNext ? (
                <>
                  <StatusIcon size={11} style={{ color: statusSpec.fg, flexShrink: 0 }} />
                  <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t('upNextPrefix')}{' '}
                    <Box component="span" sx={{ color: 'var(--text-primary)', fontWeight: 700 }}>
                      {formatEpisodeCode(show.upNext.seasonNumber, show.upNext.episodeNumber)}
                    </Box>
                  </Box>
                </>
              ) : (
                <>
                  <StatusIcon size={12} style={{ color: statusSpec.fg, flexShrink: 0 }} />
                  <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {translateStatus(show.userStatus)}
                  </Box>
                </>
              )}
            </Typography>

            {showPartialPct && (
              <Typography
                variant="caption"
                className="tabular-nums"
                sx={{
                  fontWeight: 700,
                  fontSize: '0.71rem',
                  color: 'var(--text-muted)',
                  flexShrink: 0,
                }}
              >
                {progressPct}%
              </Typography>
            )}
          </Stack>
        </Box>
      </Box>

      {/* Context Menu: Favorite + 5 Statuses + 1–5 Star Rating + Remove */}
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
          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.6 }}>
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
                aria-label={t('actionClearRating')}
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
                  aria-label={`${star} ${t('actionRate')}`}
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
