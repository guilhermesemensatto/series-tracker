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
        position: { md: 'sticky' },
        top: { md: 'calc(var(--navbar-height) + 20px)' },
        display: 'flex',
        flexDirection: 'column',
        gap: 2.5,
      }}
    >
      {/* Widget 1: Upcoming Releases */}
      <Box className="dual-cue-card" sx={{ overflow: 'hidden' }}>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{
            px: 2.25,
            py: 1.75,
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1.1}>
            <Box
              sx={{
                width: 30,
                height: 30,
                borderRadius: 'var(--radius-sm)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'var(--brand-secondary-soft)',
                color: 'var(--brand-secondary)',
                border: '1px solid var(--brand-secondary-border)',
              }}
            >
              <CalendarClock size={16} />
            </Box>
            <Typography
              variant="subtitle1"
              sx={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '0.96rem',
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
                px: 1,
                py: 0.25,
                borderRadius: 'var(--radius-pill)',
                fontSize: '0.72rem',
                fontWeight: 700,
                backgroundColor: 'var(--surface-subblock)',
                border: '1px solid var(--border-structural)',
                color: 'var(--text-secondary)',
              }}
            >
              {totalUpcoming}
            </Box>
          )}
        </Stack>

        <Box sx={{ p: 2 }}>
          {loading ? (
            <Stack spacing={1.5}>
              {[1, 2].map((n) => (
                <Box key={n} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Skeleton variant="rounded" width={46} height={52} />
                  <Skeleton variant="rounded" width={36} height={54} />
                  <Box sx={{ flexGrow: 1 }}>
                    <Skeleton width="75%" height={18} />
                    <Skeleton width="45%" height={14} sx={{ mt: 0.5 }} />
                  </Box>
                </Box>
              ))}
            </Stack>
          ) : upcomingTimeline.length === 0 ? (
            <Box
              sx={{
                p: 2.5,
                textAlign: 'center',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--surface-subblock)',
                border: '1px dashed var(--border-structural)',
              }}
            >
              <Typography variant="body2" sx={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                {t('sidebarNoUpcoming')}
              </Typography>
            </Box>
          ) : (
            <Stack spacing={2}>
              {upcomingTimeline.map((group, gIdx) => {
                const groupLabel =
                  group.period === 'THIS_WEEK' ? t('sidebarThisWeek') : t('sidebarLater');

                return (
                  <Box key={gIdx}>
                    <Typography
                      variant="caption"
                      sx={{
                        display: 'block',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        color: 'var(--text-muted)',
                        mb: 1,
                      }}
                    >
                      {groupLabel}
                    </Typography>

                    <Stack spacing={1}>
                      {group.items.map((item) => {
                        const { month, day } = formatMonthDay(item.airDate);
                        const rel = formatRelativeCountdown(item.airDate);

                        return (
                          <Box
                            key={item.id}
                            component={Link}
                            to={`/shows/${item.showId}`}
                            className="dual-cue-subblock"
                            sx={{
                              textDecoration: 'none',
                              p: 1.15,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 1.35,
                              transition: 'border-color 0.16s ease, background-color 0.16s ease',
                              '&:hover': {
                                borderColor: 'var(--border-strong)',
                                backgroundColor: 'var(--surface-subblock-hover)',
                              },
                            }}
                          >
                            {/* Tabular Date Pill */}
                            <Box
                              className="tabular-nums"
                              sx={{
                                width: 46,
                                height: 52,
                                borderRadius: 'var(--radius-sm)',
                                backgroundColor: 'var(--surface-card)',
                                border: '1px solid var(--border-structural)',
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
                                  fontSize: '0.62rem',
                                  fontWeight: 800,
                                  lineHeight: 1,
                                  color: 'var(--brand-secondary)',
                                  letterSpacing: '0.05em',
                                }}
                              >
                                {month}
                              </Typography>
                              <Typography
                                variant="subtitle1"
                                sx={{
                                  fontFamily: 'var(--font-display)',
                                  fontWeight: 800,
                                  fontSize: '1.08rem',
                                  lineHeight: 1.15,
                                  color: 'var(--text-primary)',
                                }}
                              >
                                {day}
                              </Typography>
                            </Box>

                            {/* Strict 2:3 Mini-Poster (Never Cropped into a Circle!) */}
                            <Box
                              sx={{
                                width: 36,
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
                              {item.posterPath ? (
                                <img
                                  src={`https://image.tmdb.org/t/p/w200${item.posterPath}`}
                                  alt={item.showName}
                                  loading="lazy"
                                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                />
                              ) : item.mediaType === 'movie' ? (
                                <Film size={14} style={{ color: 'var(--text-muted)' }} />
                              ) : (
                                <Tv size={14} style={{ color: 'var(--text-muted)' }} />
                              )}
                            </Box>

                            {/* Clean 2-Line Details */}
                            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                              <Typography
                                variant="body2"
                                fontWeight={700}
                                noWrap
                                title={item.showName}
                                sx={{ color: 'var(--text-primary)', lineHeight: 1.25 }}
                              >
                                {item.showName}
                              </Typography>

                              <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.4 }}>
                                {item.mediaType !== 'movie' && (
                                  <Typography
                                    variant="caption"
                                    className="tabular-nums"
                                    sx={{
                                      fontWeight: 700,
                                      fontSize: '0.72rem',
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
                                      fontWeight: 600,
                                      color: 'var(--text-muted)',
                                    }}
                                  >
                                    {rel}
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
          alignItems="center"
          justifyContent="space-between"
          sx={{
            px: 2.25,
            py: 1.75,
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1.1}>
            <Box
              sx={{
                width: 30,
                height: 30,
                borderRadius: 'var(--radius-sm)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'var(--status-completed-bg)',
                color: 'var(--status-completed-fg)',
                border: '1px solid var(--status-completed-border)',
              }}
            >
              <Flag size={15} />
            </Box>
            <Typography
              variant="subtitle1"
              sx={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '0.96rem',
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
                px: 1,
                py: 0.25,
                borderRadius: 'var(--radius-pill)',
                fontSize: '0.72rem',
                fontWeight: 700,
                backgroundColor: 'var(--surface-subblock)',
                border: '1px solid var(--border-structural)',
                color: 'var(--text-secondary)',
              }}
            >
              {recentlyEnded.length}
            </Box>
          )}
        </Stack>

        <Box sx={{ p: 2 }}>
          {loading ? (
            <Stack spacing={1.25}>
              {[1, 2, 3].map((n) => (
                <Box key={n} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Skeleton variant="rounded" width={36} height={54} />
                  <Box sx={{ flexGrow: 1 }}>
                    <Skeleton width="70%" height={18} />
                    <Skeleton width="50%" height={14} sx={{ mt: 0.5 }} />
                  </Box>
                </Box>
              ))}
            </Stack>
          ) : recentlyEnded.length === 0 ? (
            <Box
              sx={{
                p: 2.5,
                textAlign: 'center',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--surface-subblock)',
                border: '1px dashed var(--border-structural)',
              }}
            >
              <Typography variant="body2" sx={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                {t('sidebarNoEnded')}
              </Typography>
            </Box>
          ) : (
            <Stack spacing={1}>
              {visibleEnded.map((show) => {
                const isCanceled = show.status === 'Canceled';
                return (
                  <Box
                    key={show.id}
                    component={Link}
                    to={`/shows/${show.id}`}
                    className="dual-cue-subblock"
                    sx={{
                      textDecoration: 'none',
                      p: 1.1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.35,
                      transition: 'border-color 0.16s ease, background-color 0.16s ease',
                      '&:hover': {
                        borderColor: 'var(--border-strong)',
                        backgroundColor: 'var(--surface-subblock-hover)',
                      },
                    }}
                  >
                    {/* Strict 2:3 Mini-Poster */}
                    <Box
                      sx={{
                        width: 34,
                        aspectRatio: '2 / 3',
                        borderRadius: 'var(--radius-xs)',
                        overflow: 'hidden',
                        flexShrink: 0,
                        backgroundColor: 'var(--surface-card)',
                        border: '1px solid var(--border-structural)',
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
                        fontWeight={700}
                        noWrap
                        title={show.title}
                        sx={{ color: 'var(--text-primary)', lineHeight: 1.25 }}
                      >
                        {show.title}
                      </Typography>

                      <Stack direction="row" alignItems="center" spacing={0.85} sx={{ mt: 0.4, flexWrap: 'wrap' }}>
                        <Typography
                          variant="caption"
                          className="tabular-nums"
                          sx={{ color: 'var(--text-muted)', fontSize: '0.71rem', fontWeight: 600 }}
                        >
                          {formatShortDate(show.endDate)}
                        </Typography>
                        <Box
                          sx={{
                            px: 0.75,
                            py: 0.15,
                            borderRadius: 'var(--radius-xs)',
                            fontSize: '0.64rem',
                            fontWeight: 700,
                            backgroundColor: isCanceled
                              ? 'var(--status-dropped-bg)'
                              : 'var(--status-completed-bg)',
                            color: isCanceled
                              ? 'var(--status-dropped-fg)'
                              : 'var(--status-completed-fg)',
                            border: `1px solid ${isCanceled ? 'var(--status-dropped-border)' : 'var(--status-completed-border)'}`,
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
                  endIcon={showAllEnded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  sx={{
                    mt: 0.5,
                    color: 'var(--text-secondary)',
                    backgroundColor: 'var(--surface-subblock)',
                    border: '1px solid var(--border-structural)',
                    '&:hover': {
                      color: 'var(--text-primary)',
                      borderColor: 'var(--border-strong)',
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
