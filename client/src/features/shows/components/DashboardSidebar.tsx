import { useState } from 'react';
import { Box, Button, Skeleton, Stack, Typography } from '@mui/material';
import {
  ArrowRight,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Film,
  Flag,
  Tv,
} from 'lucide-react';
import { Link } from 'react-router';
import type { EndedShow, ReturningShow, TimelineGroup } from '../../../lib/types/shows';
import { formatEpisodeCode } from '../showStatusConfig';
import { useI18n } from '../../../app/i18n/i18nContext';

interface DashboardSidebarProps {
  upcomingTimeline: TimelineGroup[];
  returningShows: ReturningShow[];
  recentlyEnded: EndedShow[];
  loading: boolean;
}

const UPCOMING_COLLAPSED_LIMIT = 3;
const COLLAPSED_LIMIT = 4;

export default function DashboardSidebar({
  upcomingTimeline,
  returningShows,
  recentlyEnded,
  loading,
}: DashboardSidebarProps) {
  const { t, lang, formatMonthDay, formatRelativeCountdown, formatShortDate, translateTmdbStatus } = useI18n();
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);
  const [showAllReturning, setShowAllReturning] = useState(false);
  const [showAllEnded, setShowAllEnded] = useState(false);

  const formatProductionHint = (hint: string | null | undefined, tmdbStatus: string) => {
    const raw = hint?.trim();
    if (!raw) return translateTmdbStatus(tmdbStatus);
    if (raw.endsWith('· TBA')) {
      return lang === 'pt-BR' ? raw.replace('· TBA', '· Sem data') : raw;
    }
    return translateTmdbStatus(raw);
  };

  const totalUpcoming = upcomingTimeline.reduce((acc, g) => acc + g.items.length, 0);
  const visibleUpcomingTimeline: TimelineGroup[] = showAllUpcoming
    ? upcomingTimeline
    : upcomingTimeline.reduce<{ remaining: number; groups: TimelineGroup[] }>(
        (acc, group) => {
          if (acc.remaining <= 0) return acc;
          const sliced = group.items.slice(0, acc.remaining);
          if (sliced.length > 0) {
            acc.groups.push({ ...group, items: sliced });
            acc.remaining -= sliced.length;
          }
          return acc;
        },
        { remaining: UPCOMING_COLLAPSED_LIMIT, groups: [] },
      ).groups;
  const visibleReturning = showAllReturning ? returningShows : returningShows.slice(0, COLLAPSED_LIMIT);
  const visibleEnded = showAllEnded ? recentlyEnded : recentlyEnded.slice(0, COLLAPSED_LIMIT);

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
      {/* Horizon 1: Upcoming Releases (Exact Dates) */}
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
              {visibleUpcomingTimeline.map((group, gIdx) => {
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

              {totalUpcoming > UPCOMING_COLLAPSED_LIMIT && (
                <Button
                  size="small"
                  fullWidth
                  onClick={() => setShowAllUpcoming((prev) => !prev)}
                  endIcon={showAllUpcoming ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  sx={{
                    mt: 0.25,
                    py: 0.55,
                    fontSize: '0.75rem',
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
                  {showAllUpcoming
                    ? t('sidebarShowLess')
                    : `${t('sidebarShowAll')} (+${totalUpcoming - UPCOMING_COLLAPSED_LIMIT})`}
                </Button>
              )}
            </Stack>
          )}
        </Box>
      </Box>

      {/* Horizon 2: Confirmed Returning / In Production (TBA / Awaiting Exact Date) */}
      {(loading || returningShows.length > 0) && (
        <Box className="dual-cue-card" sx={{ overflow: 'hidden' }}>
          <Stack
            direction="row"
            sx={{
              alignItems: 'center',
              justifyContent: 'space-between',
              px: 2,
              py: 1.35,
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center' }}>
                <Clock size={15} strokeWidth={2} style={{ color: 'var(--accent-rating)', flexShrink: 0 }} />
                <Typography
                  variant="subtitle2"
                  noWrap
                  sx={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    color: 'var(--text-primary)',
                  }}
                >
                  {t('sidebarReturningTitle')}
                </Typography>
              </Stack>
              <Typography variant="caption" sx={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.67rem', mt: 0.15 }}>
                {t('sidebarReturningSub')}
              </Typography>
            </Box>

            {!loading && (
              <Box
                className="tabular-nums"
                sx={{
                  px: 0.9,
                  py: 0.2,
                  borderRadius: 'var(--radius-pill)',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  backgroundColor: 'var(--accent-rating-soft)',
                  color: 'var(--accent-rating)',
                  flexShrink: 0,
                }}
              >
                {returningShows.length}
              </Box>
            )}
          </Stack>

          <Box sx={{ px: 1.25, py: 1.15 }}>
            {loading ? (
              <Stack spacing={1} sx={{ px: 0.75, py: 0.5 }}>
                {[1, 2].map((n) => (
                  <Box key={n} sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                    <Skeleton variant="rounded" width={32} height={48} />
                    <Box sx={{ flexGrow: 1 }}>
                      <Skeleton width="65%" height={15} />
                      <Skeleton width="50%" height={12} sx={{ mt: 0.4 }} />
                    </Box>
                  </Box>
                ))}
              </Stack>
            ) : (
              <Stack spacing={0.25}>
                {visibleReturning.map((show, idx) => {
                  const caughtUp = show.totalEpisodes > 0 && show.watchedEpisodes >= show.totalEpisodes;
                  const hintLabel = formatProductionHint(show.productionHint, show.tmdbStatus);

                  return (
                    <Box
                      key={show.id}
                      component={Link}
                      to={`/shows/${show.id}`}
                      sx={{
                        textDecoration: 'none',
                        px: 0.85,
                        py: 0.75,
                        borderRadius: 'var(--radius-md)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.15,
                        borderBottom: idx < visibleReturning.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                        transition: 'background-color var(--duration-fast) var(--ease-standard)',
                        '&:hover': { backgroundColor: 'var(--surface-subblock)' },
                      }}
                    >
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
                          sx={{ fontWeight: 600, fontSize: '0.83rem', color: 'var(--text-primary)', lineHeight: 1.25 }}
                        >
                          {show.title}
                        </Typography>

                        <Stack direction="row" spacing={0.65} sx={{ alignItems: 'center', mt: 0.35, flexWrap: 'wrap', gap: 0.4 }}>
                          <Box
                            className="tabular-nums"
                            sx={{
                              px: 0.65,
                              py: 0.12,
                              borderRadius: 'var(--radius-xs)',
                              fontSize: '0.63rem',
                              fontWeight: 700,
                              backgroundColor: 'var(--accent-rating-soft)',
                              color: 'var(--accent-rating)',
                            }}
                          >
                            {hintLabel}
                          </Box>
                          {caughtUp && (
                            <Typography variant="caption" sx={{ fontSize: '0.66rem', fontWeight: 600, color: 'var(--brand-secondary)' }}>
                              · {t('sidebarUpToDate')}
                            </Typography>
                          )}
                        </Stack>
                      </Box>
                    </Box>
                  );
                })}

                {returningShows.length > COLLAPSED_LIMIT && (
                  <Button
                    size="small"
                    fullWidth
                    onClick={() => setShowAllReturning((prev) => !prev)}
                    endIcon={showAllReturning ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    sx={{
                      mt: 0.75,
                      py: 0.55,
                      fontSize: '0.75rem',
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
                    {showAllReturning
                      ? t('sidebarShowLess')
                      : `${t('sidebarShowAll')} (+${returningShows.length - COLLAPSED_LIMIT})`}
                  </Button>
                )}
              </Stack>
            )}
          </Box>
        </Box>
      )}

      {/* Horizon 3: Ended / Canceled Series */}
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

              {recentlyEnded.length > COLLAPSED_LIMIT && (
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
                    : `${t('sidebarShowAll')} (+${recentlyEnded.length - COLLAPSED_LIMIT})`}
                </Button>
              )}
            </Stack>
          )}
        </Box>
      </Box>

      {/* Compact Shortcut to Explore Hub */}
      <Box
        component={Link}
        to="/explore"
        className="dual-cue-card"
        sx={{
          p: 1.6,
          textDecoration: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.25,
          transition: 'border-color var(--duration-fast) ease, background-color var(--duration-fast) ease',
          '&:hover': {
            borderColor: 'var(--brand-primary-border)',
            backgroundColor: 'var(--surface-card-hover)',
          },
        }}
      >
        <Stack direction="row" spacing={1.1} sx={{ alignItems: 'center', minWidth: 0 }}>
          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--brand-primary-soft)',
              color: 'var(--brand-primary-text)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Compass size={17} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--text-primary)', lineHeight: 1.2 }}>
              {t('navExplore')}
            </Typography>
            <Typography variant="caption" sx={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.7rem', lineHeight: 1.3, mt: 0.2 }}>
              {t('sidebarExploreCta')}
            </Typography>
          </Box>
        </Stack>
        <ArrowRight size={15} style={{ color: 'var(--brand-primary-text)', flexShrink: 0 }} />
      </Box>
    </Box>
  );
}
