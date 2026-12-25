import { useState } from 'react';
import { Box, Button, Skeleton, Stack, Typography } from '@mui/material';
import { CalendarClock, ChevronDown, ChevronUp, Film, Flag, Tv } from 'lucide-react';
import { Link } from 'react-router';
import type { EndedShow, TimelineGroup } from '../../../lib/types/shows';
import { formatEpisodeCode } from '../showStatusConfig';
import { useI18n } from '../../../app/i18n/i18nContext';

interface DashboardSidebarProps {
  upcomingTimeline: TimelineGroup[];
  recentlyEnded: EndedShow[];
  loading: boolean;
}

const ENDED_COLLAPSED_LIMIT = 4;

export default function DashboardSidebar({
  upcomingTimeline,
  recentlyEnded,
  loading,
}: DashboardSidebarProps) {
  const { t, formatMonthDay, formatRelativeCountdown, formatShortDate, translateTmdbStatus } = useI18n();
  const [showAllEnded, setShowAllEnded] = useState(false);

  const totalUpcoming = upcomingTimeline.reduce((acc, g) => acc + g.items.length, 0);
  const visibleEnded = showAllEnded ? recentlyEnded : recentlyEnded.slice(0, ENDED_COLLAPSED_LIMIT);

  return (
    <Box
      sx={{
        position: { lg: 'sticky' },
        top: { lg: 'calc(var(--navbar-height) + 18px)' },
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      {/* Widget 1: Upcoming Releases */}
      <Box className="dual-cue-card" sx={{ overflow: 'hidden' }}>
        <Stack
          direction="row"
          sx={{
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 2,
            py: 1.4,
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <CalendarClock size={16} strokeWidth={2} style={{ color: 'var(--brand-secondary)' }} />
            <Typography
              variant="subtitle2"
              sx={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '0.92rem',
                color: 'var(--text-primary)',
              }}
            >
              {t('sidebarUpcomingTitle')}
            </Typography>
          </Stack>

          {!loading && (
            <Box
              className="tabular-nums"
              sx={{
                px: 0.9,
                py: 0.2,
                borderRadius: 'var(--radius-pill)',
                fontSize: '0.7rem',
                fontWeight: 700,
                backgroundColor: 'var(--surface-subblock)',
                color: 'var(--text-secondary)',
              }}
            >
              {totalUpcoming}
            </Box>
          )}
        </Stack>

        <Box sx={{ px: 1.25, py: 1.25 }}>
          {loading ? (
            <Stack spacing={1.25} sx={{ px: 0.75, py: 0.5 }}>
              {[1, 2].map((n) => (
                <Box key={n} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                  <Skeleton variant="rounded" width={42} height={46} />
                  <Skeleton variant="rounded" width={32} height={48} />
                  <Box sx={{ flexGrow: 1 }}>
                    <Skeleton width="72%" height={16} />
                    <Skeleton width="45%" height={13} sx={{ mt: 0.4 }} />
                  </Box>
                </Box>
              ))}
            </Stack>
          ) : upcomingTimeline.length === 0 ? (
            <Box
              sx={{
                p: 2,
                textAlign: 'center',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--surface-subblock)',
              }}
            >
              <Typography variant="caption" sx={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                {t('sidebarNoUpcoming')}
              </Typography>
            </Box>
          ) : (
            <Stack spacing={1.5}>
              {upcomingTimeline.map((group, gIdx) => {
                const groupLabel =
                  group.period === 'THIS_WEEK' ? t('sidebarThisWeek') : t('sidebarLater');

                return (
                  <Box key={gIdx}>
                    <Typography
                      variant="caption"
                      sx={{
                        display: 'block',
                        px: 0.75,
                        fontWeight: 700,
                        fontSize: '0.66rem',
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        color: 'var(--text-muted)',
                        mb: 0.65,
                      }}
                    >
                      {groupLabel}
                    </Typography>

                    <Stack spacing={0.35}>
                      {group.items.map((item) => {
                        const { month, day } = formatMonthDay(item.airDate);
                        const rel = formatRelativeCountdown(item.airDate);

                        return (
                          <Box
                            key={item.id}
                            component={Link}
                            to={`/shows/${item.showId}`}
                            sx={{
                              textDecoration: 'none',
                              px: 0.85,
                              py: 0.85,
                              borderRadius: 'var(--radius-md)',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 1.15,
                              transition: 'background-color var(--duration-fast) var(--ease-standard)',
                              '&:hover': {
                                backgroundColor: 'var(--surface-subblock)',
                              },
                            }}
                          >
                            {/* Compact Tabular Date Block */}
                            <Box
                              className="tabular-nums"
                              sx={{
                                width: 42,
                                height: 46,
                                borderRadius: 'var(--radius-sm)',
                                backgroundColor: 'var(--surface-subblock)',
                                border: '1px solid var(--border-subtle)',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              <Typography
                                variant="caption"
                                sx={{
                                  fontSize: '0.58rem',
                                  fontWeight: 700,
                                  lineHeight: 1,
                                  color: 'var(--brand-primary-text)',
                                  letterSpacing: '0.05em',
                                }}
                              >
                                {month}
                              </Typography>
                              <Typography
                                variant="subtitle2"
                                sx={{
                                  fontFamily: 'var(--font-display)',
                                  fontWeight: 700,
                                  fontSize: '1rem',
                                  lineHeight: 1.15,
                                  color: 'var(--text-primary)',
                                }}
                              >
                                {day}
                              </Typography>
                            </Box>

                            {/* Strict 2:3 Mini-Poster */}
                            <Box
                              sx={{
                                width: 32,
                                aspectRatio: '2 / 3',
                                borderRadius: 'var(--radius-xs)',
                                overflow: 'hidden',
                                flexShrink: 0,
                                backgroundColor: 'var(--surface-subblock)',
                                border: '1px solid var(--border-subtle)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                            >
                              {item.posterPath ? (
                                <img
                                  src={`https://image.tmdb.org/t/p/w200${item.posterPath}`}
                                  alt={item.showName}
                                  loading="lazy"
                                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                />
                              ) : item.mediaType === 'movie' ? (
                                <Film size={13} style={{ color: 'var(--text-muted)' }} />
                              ) : (
                                <Tv size={13} style={{ color: 'var(--text-muted)' }} />
                              )}
                            </Box>

                            {/* Clean 2-Line Details */}
                            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                              <Typography
                                variant="body2"
                                noWrap
                                title={item.showName}
                                sx={{ fontWeight: 600, fontSize: '0.84rem', color: 'var(--text-primary)', lineHeight: 1.25 }}
                              >
                                {item.showName}
                              </Typography>

                              <Stack direction="row" spacing={0.65} sx={{ alignItems: 'center', mt: 0.3 }}>
                                {item.mediaType !== 'movie' && (
                                  <Typography
                                    variant="caption"
                                    className="tabular-nums"
                                    sx={{
                                      fontWeight: 700,
                                      fontSize: '0.71rem',
                                      color: 'var(--brand-secondary)',
                                    }}
                                  >
                                    {formatEpisodeCode(item.seasonNumber, item.episodeNumber)}
                                  </Typography>
                                )}
                                {rel && (
                                  <Typography
                                    variant="caption"
                                    className="tabular-nums"
                                    sx={{
                                      fontSize: '0.7rem',
                                      fontWeight: 500,
                                      color: 'var(--text-muted)',
                                    }}
                                  >
                                    · {rel}
                                  </Typography>
                                )}
                              </Stack>
                            </Box>
                          </Box>
                        );
                      })}
                    </Stack>
                  </Box>
                );
              })}
            </Stack>
          )}
        </Box>
      </Box>

      {/* Widget 2: Ended Series */}
      <Box className="dual-cue-card" sx={{ overflow: 'hidden' }}>
        <Stack
          direction="row"
          sx={{
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 2,
            py: 1.4,
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Flag size={15} strokeWidth={2} style={{ color: 'var(--status-completed-fg)' }} />
            <Typography
              variant="subtitle2"
              sx={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '0.92rem',
                color: 'var(--text-primary)',
              }}
            >
              {t('sidebarEndedTitle')}
            </Typography>
          </Stack>

          {!loading && (
            <Box
              className="tabular-nums"
              sx={{
                px: 0.9,
                py: 0.2,
                borderRadius: 'var(--radius-pill)',
                fontSize: '0.7rem',
                fontWeight: 700,
                backgroundColor: 'var(--surface-subblock)',
                color: 'var(--text-secondary)',
              }}
            >
              {recentlyEnded.length}
            </Box>
          )}
        </Stack>

        <Box sx={{ px: 1.25, py: 1.25 }}>
          {loading ? (
            <Stack spacing={1.1} sx={{ px: 0.75, py: 0.5 }}>
              {[1, 2, 3].map((n) => (
                <Box key={n} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                  <Skeleton variant="rounded" width={32} height={48} />
                  <Box sx={{ flexGrow: 1 }}>
                    <Skeleton width="68%" height={16} />
                    <Skeleton width="48%" height={13} sx={{ mt: 0.4 }} />
                  </Box>
                </Box>
              ))}
            </Stack>
          ) : recentlyEnded.length === 0 ? (
            <Box
              sx={{
                p: 2,
                textAlign: 'center',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--surface-subblock)',
              }}
            >
              <Typography variant="caption" sx={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                {t('sidebarNoEnded')}
              </Typography>
            </Box>
          ) : (
            <Stack spacing={0.25}>
              {visibleEnded.map((show, idx) => {
                const isCanceled = show.status === 'Canceled';
                return (
                  <Box
                    key={show.id}
                    component={Link}
                    to={`/shows/${show.id}`}
                    sx={{
                      textDecoration: 'none',
                      px: 0.85,
                      py: 0.8,
                      borderRadius: 'var(--radius-md)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.15,
                      borderBottom:
                        idx < visibleEnded.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                      transition: 'background-color var(--duration-fast) var(--ease-standard)',
                      '&:hover': {
                        backgroundColor: 'var(--surface-subblock)',
                      },
                    }}
                  >
                    {/* Strict 2:3 Mini-Poster */}
                    <Box
                      sx={{
                        width: 32,
                        aspectRatio: '2 / 3',
                        borderRadius: 'var(--radius-xs)',
                        overflow: 'hidden',
                        flexShrink: 0,
                        backgroundColor: 'var(--surface-subblock)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      {show.cover ? (
                        <img
                          src={`https://image.tmdb.org/t/p/w200${show.cover}`}
                          alt={show.title}
                          loading="lazy"
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      ) : null}
                    </Box>

                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Typography
                        variant="body2"
                        noWrap
                        title={show.title}
                        sx={{ fontWeight: 600, fontSize: '0.84rem', color: 'var(--text-primary)', lineHeight: 1.25 }}
                      >
                        {show.title}
                      </Typography>

                      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mt: 0.3, flexWrap: 'wrap' }}>
                        <Typography
                          variant="caption"
                          className="tabular-nums"
                          sx={{ color: 'var(--text-muted)', fontSize: '0.7rem', fontWeight: 500 }}
                        >
                          {formatShortDate(show.endDate)}
                        </Typography>
                        <Box
                          sx={{
                            px: 0.65,
                            py: 0.1,
                            borderRadius: 'var(--radius-xs)',
                            fontSize: '0.63rem',
                            fontWeight: 700,
                            backgroundColor: isCanceled
                              ? 'var(--status-dropped-bg)'
                              : 'var(--status-completed-bg)',
                            color: isCanceled
                              ? 'var(--status-dropped-fg)'
                              : 'var(--status-completed-fg)',
                          }}
                        >
                          {translateTmdbStatus(show.status)}
                        </Box>
                      </Stack>
                    </Box>
                  </Box>
                );
              })}

              {recentlyEnded.length > ENDED_COLLAPSED_LIMIT && (
                <Button
                  size="small"
                  fullWidth
                  onClick={() => setShowAllEnded((prev) => !prev)}
                  endIcon={showAllEnded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  sx={{
                    mt: 0.75,
                    py: 0.6,
                    fontSize: '0.76rem',
                    color: 'var(--text-secondary)',
                    backgroundColor: 'var(--surface-subblock)',
                    border: '1px solid var(--border-subtle)',
                    '&:hover': {
                      color: 'var(--text-primary)',
                      borderColor: 'var(--border-structural)',
                      backgroundColor: 'var(--surface-subblock-hover)',
                    },
                  }}
                >
                  {showAllEnded
                    ? t('sidebarShowLess')
                    : `${t('sidebarShowAll')} (+${recentlyEnded.length - ENDED_COLLAPSED_LIMIT})`}
                </Button>
              )}
            </Stack>
          )}
        </Box>
      </Box>
    </Box>
  );
}
