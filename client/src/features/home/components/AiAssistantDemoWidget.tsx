import { useState } from 'react';
import { Box, Button, Chip, Collapse, Stack, Typography } from '@mui/material';
import {
  ArrowRight,
  Bot,
  CalendarClock,
  Check,
  CheckCircle2,
  Code2,
  Flame,
  Layers,
  PlusCircle,
  Send,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { Link } from 'react-router';
import { useI18n } from '../../../app/i18n/i18nContext';
import { ANCHOR_SHOWCASE, FALLBACK_DYNAMIC_POOL } from '../data/landingShowcaseData';

type AssistantClientId = 'antigravity' | 'claude' | 'chatgpt' | 'mistral';
type ScenarioId = 'tonight' | 'batchAdd' | 'scheduleStats';

const ASSISTANT_CLIENTS: { id: AssistantClientId; label: string }[] = [
  { id: 'antigravity', label: 'Antigravity' },
  { id: 'claude', label: 'Claude' },
  { id: 'chatgpt', label: 'ChatGPT' },
  { id: 'mistral', label: 'Mistral Vibe' },
];

interface AiAssistantDemoWidgetProps {
  showExploreLink?: boolean;
  compact?: boolean;
}

/**
 * Live interactive MCP conversation simulator for all 3 landing pages and the public /ai showcase.
 * Lets visitors switch clients, try 3 real-world prompts, trigger an interactive AI check-in,
 * and toggle the JSON-RPC MCP tool trace without signing in.
 */
export default function AiAssistantDemoWidget({
  showExploreLink = true,
  compact = false,
}: AiAssistantDemoWidgetProps) {
  const { lang } = useI18n();
  const isPt = lang === 'pt-BR';

  const [client, setClient] = useState<AssistantClientId>('claude');
  const [scenario, setScenario] = useState<ScenarioId>('tonight');
  const [checkedShows, setCheckedShows] = useState<Record<string, boolean>>({});
  const [showJsonTrace, setShowJsonTrace] = useState(false);

  const severance = FALLBACK_DYNAMIC_POOL.find((s) => s.id === 95396)!;
  const theBoys = ANCHOR_SHOWCASE.find((s) => s.id === 76479)!;
  const darkShow = FALLBACK_DYNAMIC_POOL.find((s) => s.id === 70523)!;

  const clientLabel = ASSISTANT_CLIENTS.find((c) => c.id === client)?.label ?? 'Claude';

  const scenarios: { id: ScenarioId; label: string; icon: typeof Sparkles }[] = [
    {
      id: 'tonight',
      label: isPt ? 'O que ver hoje?' : 'Watch tonight',
      icon: Sparkles,
    },
    {
      id: 'batchAdd',
      label: isPt ? 'Adicionar + marcar' : 'Add + sync progress',
      icon: PlusCircle,
    },
    {
      id: 'scheduleStats',
      label: isPt ? 'Agenda & Horas' : 'Schedule & Stats',
      icon: CalendarClock,
    },
  ];

  const tonightSuggestions = [
    {
      key: 'severance',
      title: severance.title,
      poster: severance.poster,
      code: 'S02E09',
      nextCode: 'S02E10',
      episodeTitle: 'The After Hours',
      runtime: '44 min',
      network: 'Apple TV+',
      watchedBase: 17,
      total: 19,
    },
    {
      key: 'theboys',
      title: theBoys.title,
      poster: theBoys.poster,
      code: 'S05E01',
      nextCode: 'S05E02',
      episodeTitle: 'Season Premiere',
      runtime: '58 min',
      network: 'Prime Video',
      watchedBase: 32,
      total: 40,
    },
  ];

  const lastCheckedItem = tonightSuggestions.find((s) => checkedShows[s.key]);

  const activeTrace = (() => {
    if (scenario === 'tonight') {
      if (lastCheckedItem) {
        return {
          badge: `get_up_next → mark_episode_watched`,
          latency: '41ms',
          scope: 'mcp:write · idempotent',
          payload: {
            jsonrpc: '2.0',
            method: 'tools/call',
            params: {
              name: 'mark_episode_watched',
              arguments: {
                showName: lastCheckedItem.title,
                seasonNumber: Number(lastCheckedItem.code.slice(1, 3)),
                episodeNumber: Number(lastCheckedItem.code.slice(4, 6)),
                watched: true,
                dateMode: 'now',
              },
            },
            annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
          },
        };
      }
      return {
        badge: 'get_up_next',
        latency: '36ms',
        scope: 'mcp:read · read-only',
        payload: {
          jsonrpc: '2.0',
          method: 'tools/call',
          params: { name: 'get_up_next', arguments: { includeReturning: true } },
          annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
        },
      };
    }

    if (scenario === 'batchAdd') {
      return {
        badge: 'search_catalog → add_to_library → mark_episodes_up_to',
        latency: '112ms',
        scope: 'mcp:write · batch',
        payload: {
          jsonrpc: '2.0',
          method: 'tools/call',
          params: {
            name: 'mark_episodes_up_to',
            arguments: {
              showId: 70523,
              seasonNumber: 1,
              episodeNumber: 5,
              includePreviousSeasons: true,
              dateMode: 'unknownPast',
            },
          },
          annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
        },
      };
    }

    return {
      badge: 'get_up_next + get_watch_stats',
      latency: '52ms',
      scope: 'mcp:read · read-only',
      payload: {
        jsonrpc: '2.0',
        method: 'tools/call',
        params: { name: 'get_watch_stats', arguments: { includeRecentHistory: true } },
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
      },
    };
  })();

  const toggleSimulatedCheckIn = (key: string) => {
    setCheckedShows((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <Box
      className="dual-cue-card"
      sx={{
        overflow: 'hidden',
        backgroundColor: 'var(--surface-card)',
        width: '100%',
      }}
    >
      {/* Top MCP Agent Bar */}
      <Box
        sx={{
          px: { xs: 1.5, sm: 2 },
          py: 1.15,
          backgroundColor: 'var(--surface-subblock)',
          borderBottom: '1px solid var(--border-structural)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center' }}>
          <Box
            sx={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: 'var(--status-completed-fg)',
              boxShadow: '0 0 0 3px var(--status-completed-bg)',
            }}
          />
          <Typography
            variant="caption"
            sx={{
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: '0.7rem',
              fontWeight: 700,
              color: 'var(--text-primary)',
            }}
          >
            {clientLabel} ↔ SeriesTracker MCP
          </Typography>
        </Stack>

        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          {ASSISTANT_CLIENTS.map((item) => {
            const active = client === item.id;
            return (
              <Box
                key={item.id}
                component="button"
                type="button"
                onClick={() => setClient(item.id)}
                sx={{
                  border: `1px solid ${active ? 'var(--brand-primary-border)' : 'var(--border-subtle)'}`,
                  backgroundColor: active ? 'var(--brand-primary-soft)' : 'transparent',
                  color: active ? 'var(--brand-primary-text)' : 'var(--text-muted)',
                  borderRadius: 'var(--radius-xs)',
                  px: 0.85,
                  py: 0.25,
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 140ms ease',
                  '&:hover': { color: 'var(--text-primary)', borderColor: 'var(--border-structural)' },
                }}
              >
                {item.label}
              </Box>
            );
          })}
        </Stack>
      </Box>

      {/* Interactive Scenario Selector */}
      <Box
        sx={{
          px: { xs: 1.5, sm: 2 },
          py: 1.15,
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.75 }}>
          {scenarios.map((s) => {
            const Icon = s.icon;
            const active = scenario === s.id;
            return (
              <Chip
                key={s.id}
                clickable
                size="small"
                icon={<Icon size={12} />}
                label={s.label}
                onClick={() => setScenario(s.id)}
                sx={{
                  height: 26,
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  backgroundColor: active ? 'var(--brand-secondary-soft)' : 'var(--surface-subblock)',
                  color: active ? 'var(--brand-secondary)' : 'var(--text-secondary)',
                  border: `1px solid ${active ? 'var(--brand-secondary-border)' : 'var(--border-structural)'}`,
                  '& .MuiChip-icon': { color: 'inherit' },
                }}
              />
            );
          })}
        </Stack>

        <Button
          size="small"
          onClick={() => setShowJsonTrace((prev) => !prev)}
          startIcon={<Code2 size={13} />}
          sx={{
            px: 1,
            py: 0.25,
            minHeight: 26,
            fontSize: '0.68rem',
            fontWeight: 700,
            color: showJsonTrace ? 'var(--brand-primary-text)' : 'var(--text-muted)',
            backgroundColor: showJsonTrace ? 'var(--brand-primary-soft)' : 'transparent',
            borderRadius: 'var(--radius-xs)',
          }}
        >
          {isPt ? 'Trace JSON' : 'JSON Trace'}
        </Button>
      </Box>

      {/* Conversation Body */}
      <Stack spacing={1.5} sx={{ p: { xs: 1.5, sm: 2 } }}>
        {/* User Prompt Bubble */}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Box
            sx={{
              maxWidth: '88%',
              px: 1.5,
              py: 1,
              borderRadius: 'var(--radius-md)',
              borderBottomRightRadius: '4px',
              backgroundColor: 'var(--brand-primary)',
              color: 'var(--brand-primary-fg)',
            }}
          >
            <Typography variant="body2" sx={{ fontSize: '0.82rem', fontWeight: 600, lineHeight: 1.45 }}>
              {scenario === 'tonight' &&
                (isPt
                  ? 'Cheguei cansado, o que vale assistir hoje à noite entre o que já comecei?'
                  : 'Long day — what should I pick up tonight from the shows I already started?')}
              {scenario === 'batchAdd' &&
                (isPt
                  ? 'Adiciona Dark na minha lista e já marca até o S01E05 que assisti ano passado.'
                  : 'Add Dark to my library and mark up to S01E05 as watched from last year.')}
              {scenario === 'scheduleStats' &&
                (isPt
                  ? 'Sai algum episódio novo essa semana? E quantas horas já acumulei?'
                  : 'Any new episodes dropping this week? Also how many hours have I logged?')}
            </Typography>
          </Box>
        </Box>

        {/* Live MCP Tool Call Execution Strip */}
        <Box
          sx={{
            px: 1.25,
            py: 0.75,
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--surface-subblock)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 0.75,
          }}
        >
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
            <Terminal size={13} color="var(--brand-secondary)" style={{ flexShrink: 0 }} />
            <Typography
              component="code"
              noWrap
              sx={{
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                fontSize: '0.7rem',
                color: 'var(--text-primary)',
                fontWeight: 600,
              }}
            >
              {activeTrace.badge}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
            <Typography
              variant="caption"
              className="tabular-nums"
              sx={{ fontSize: '0.66rem', fontWeight: 700, color: 'var(--status-completed-fg)' }}
            >
              200 OK · {activeTrace.latency}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                fontSize: '0.64rem',
                px: 0.65,
                py: 0.15,
                borderRadius: '4px',
                backgroundColor: 'var(--surface-card)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-muted)',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              }}
            >
              {activeTrace.scope}
            </Typography>
          </Stack>
        </Box>

        {/* Collapsible JSON-RPC MCP Inspector */}
        <Collapse in={showJsonTrace}>
          <Box
            component="pre"
            sx={{
              m: 0,
              p: 1.35,
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--surface-canvas)',
              border: '1px solid var(--border-structural)',
              overflowX: 'auto',
              fontSize: '0.69rem',
              lineHeight: 1.5,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              color: 'var(--text-secondary)',
            }}
          >
            {JSON.stringify(activeTrace.payload, null, 2)}
          </Box>
        </Collapse>

        {/* Assistant Response Bubble */}
        <Stack direction="row" spacing={1.1} sx={{ alignItems: 'flex-start' }}>
          <Box
            sx={{
              width: 28,
              height: 28,
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--brand-secondary-soft)',
              border: '1px solid var(--brand-secondary-border)',
              color: 'var(--brand-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              mt: 0.15,
            }}
          >
            <Bot size={15} />
          </Box>

          <Box sx={{ flex: 1, minWidth: 0 }}>
            {/* Scenario 1: What to watch tonight + clickable AI Check-in */}
            {scenario === 'tonight' && (
              <Stack spacing={1.1}>
                <Typography variant="body2" sx={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {isPt
                    ? 'Li sua lista ativa no SeriesTracker. Para hoje sem começar nada do zero, suas duas melhores retomadas são:'
                    : 'Checked your active SeriesTracker queue. For tonight without starting from scratch, your two cleanest picks are:'}
                </Typography>

                <Stack spacing={0.9}>
                  {tonightSuggestions.map((item) => {
                    const isChecked = Boolean(checkedShows[item.key]);
                    const watchedNow = isChecked ? item.watchedBase + 1 : item.watchedBase;
                    return (
                      <Box
                        key={item.key}
                        sx={{
                          p: 1.05,
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--surface-subblock)',
                          border: `1px solid ${isChecked ? 'var(--status-completed-fg)' : 'var(--border-structural)'}`,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1.2,
                          transition: 'border-color 180ms ease',
                        }}
                      >
                        <Box
                          component="img"
                          src={item.poster}
                          alt={item.title}
                          loading="lazy"
                          sx={{
                            width: 34,
                            height: 50,
                            borderRadius: '5px',
                            objectFit: 'cover',
                            flexShrink: 0,
                          }}
                        />
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                            <Typography variant="body2" noWrap sx={{ fontWeight: 700, fontSize: '0.82rem' }}>
                              {item.title}
                            </Typography>
                            <Typography
                              variant="caption"
                              className="tabular-nums"
                              sx={{
                                fontSize: '0.67rem',
                                fontWeight: 700,
                                color: isChecked ? 'var(--status-completed-fg)' : 'var(--brand-secondary)',
                              }}
                            >
                              {isChecked ? `${item.nextCode} ↑` : item.code}
                            </Typography>
                          </Stack>
                          <Typography
                            variant="caption"
                            noWrap
                            className="tabular-nums"
                            sx={{ display: 'block', color: 'var(--text-muted)', fontSize: '0.71rem' }}
                          >
                            {item.episodeTitle} · {item.runtime} · {watchedNow}/{item.total} eps
                          </Typography>
                        </Box>

                        <Button
                          size="small"
                          variant={isChecked ? 'contained' : 'outlined'}
                          onClick={() => toggleSimulatedCheckIn(item.key)}
                          startIcon={isChecked ? <Check size={12} /> : <Send size={11} />}
                          sx={{
                            flexShrink: 0,
                            px: 1.1,
                            py: 0.35,
                            minHeight: 28,
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            borderRadius: 'var(--radius-xs)',
                            ...(isChecked
                              ? {
                                  backgroundColor: 'var(--status-completed-bg)',
                                  color: 'var(--status-completed-fg)',
                                  border: '1px solid var(--status-completed-fg)',
                                  boxShadow: 'none',
                                  '&:hover': { backgroundColor: 'var(--status-completed-bg)' },
                                }
                              : {
                                  borderColor: 'var(--border-strong)',
                                  color: 'var(--text-primary)',
                                }),
                          }}
                        >
                          {isChecked
                            ? isPt
                              ? 'Marcado'
                              : 'Logged'
                            : isPt
                              ? 'Marcar via IA'
                              : 'Log via AI'}
                        </Button>
                      </Box>
                    );
                  })}
                </Stack>

                {lastCheckedItem && (
                  <Box
                    sx={{
                      px: 1.25,
                      py: 0.85,
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--status-completed-bg)',
                      border: '1px solid var(--status-completed-fg)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.85,
                    }}
                  >
                    <CheckCircle2 size={14} color="var(--status-completed-fg)" style={{ flexShrink: 0 }} />
                    <Typography variant="caption" sx={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {isPt
                        ? `${lastCheckedItem.title} ${lastCheckedItem.code} salvo como assistido (idempotente). Próximo na fila: ${lastCheckedItem.nextCode}.`
                        : `${lastCheckedItem.title} ${lastCheckedItem.code} logged idempotently. Next up: ${lastCheckedItem.nextCode}.`}
                    </Typography>
                  </Box>
                )}
              </Stack>
            )}

            {/* Scenario 2: Add + Batch Check-in Up To S01E05 */}
            {scenario === 'batchAdd' && (
              <Stack spacing={1.1}>
                <Typography variant="body2" sx={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {isPt
                    ? 'Encontrei Dark (2017) no TMDB, adicionei à sua biblioteca e marquei S01E01 até S01E05 em lote como passado — sem distorcer sua sequência de hoje:'
                    : 'Found Dark (2017) on TMDB, added it to your library, and batch-logged S01E01–S01E05 as past viewing — keeping today’s streak clean:'}
                </Typography>

                <Box
                  sx={{
                    p: 1.15,
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--surface-subblock)',
                    border: '1px solid var(--brand-secondary-border)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.25,
                  }}
                >
                  <Box
                    component="img"
                    src={darkShow.poster}
                    alt={darkShow.title}
                    loading="lazy"
                    sx={{ width: 38, height: 56, borderRadius: '5px', objectFit: 'cover', flexShrink: 0 }}
                  />
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack direction="row" spacing={0.8} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                      <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
                        {darkShow.title}
                      </Typography>
                      <Chip
                        size="small"
                        label={isPt ? 'Assistindo · 5/26 eps' : 'Watching · 5/26 eps'}
                        className="tabular-nums"
                        sx={{
                          height: 20,
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          backgroundColor: 'var(--brand-secondary-soft)',
                          color: 'var(--brand-secondary)',
                        }}
                      />
                    </Stack>
                    <Typography variant="caption" sx={{ display: 'block', color: 'var(--text-secondary)', mt: 0.3, fontSize: '0.72rem' }}>
                      {isPt
                        ? 'Próximo episódio: S01E06 · Sic Mundus Creatus Est'
                        : 'Next episode: S01E06 · Sic Mundus Creatus Est'}
                    </Typography>
                    <Typography variant="caption" sx={{ display: 'block', color: 'var(--status-completed-fg)', fontSize: '0.68rem', fontWeight: 600 }}>
                      {isPt
                        ? 'dateMode: unknownPast · fora do gráfico diário'
                        : 'dateMode: unknownPast · excluded from daily spike'}
                    </Typography>
                  </Box>
                </Box>
              </Stack>
            )}

            {/* Scenario 3: Weekly Schedule + Viewing Stats */}
            {scenario === 'scheduleStats' && (
              <Stack spacing={1.1}>
                <Typography variant="body2" sx={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {isPt
                    ? 'Você tem 2 lançamentos confirmados nos próximos 7 dias e um total acumulado de 512 horas assistidas:'
                    : 'You have 2 confirmed drops in the next 7 days and 512 total watch hours logged:'}
                </Typography>

                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                    gap: 0.85,
                  }}
                >
                  {[
                    {
                      icon: Layers,
                      label: isPt ? 'Horas totais' : 'Watch time',
                      value: '512h',
                      color: 'var(--brand-secondary)',
                    },
                    {
                      icon: Flame,
                      label: isPt ? 'Sequência' : 'Streak',
                      value: isPt ? '9 dias' : '9 days',
                      color: 'var(--brand-primary-text)',
                    },
                    {
                      icon: Sparkles,
                      label: isPt ? 'Top gênero' : 'Top genre',
                      value: 'Sci-Fi',
                      color: 'var(--accent-rating)',
                    },
                  ].map((m) => {
                    const Icon = m.icon;
                    return (
                      <Box
                        key={m.label}
                        sx={{
                          p: 1,
                          borderRadius: 'var(--radius-sm)',
                          backgroundColor: 'var(--surface-subblock)',
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', mb: 0.35 }}>
                          <Icon size={12} color={m.color} />
                          <Typography variant="caption" sx={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                            {m.label}
                          </Typography>
                        </Stack>
                        <Typography variant="subtitle2" className="tabular-nums" sx={{ fontWeight: 800, fontSize: '0.88rem' }}>
                          {m.value}
                        </Typography>
                      </Box>
                    );
                  })}
                </Box>

                {!compact && (
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={0.85}>
                    <Box
                      sx={{
                        flex: 1,
                        px: 1.15,
                        py: 0.75,
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--surface-subblock)',
                        border: '1px solid var(--brand-secondary-border)',
                      }}
                    >
                      <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.72rem', display: 'block' }}>
                        Severance · S02E09
                      </Typography>
                      <Typography variant="caption" sx={{ fontSize: '0.67rem', color: 'var(--brand-secondary)' }}>
                        {isPt ? 'Estreia amanhã' : 'Airs tomorrow'}
                      </Typography>
                    </Box>
                    <Box
                      sx={{
                        flex: 1,
                        px: 1.15,
                        py: 0.75,
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--surface-subblock)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.72rem', display: 'block' }}>
                        The Boys · S05E01
                      </Typography>
                      <Typography variant="caption" sx={{ fontSize: '0.67rem', color: 'var(--text-muted)' }}>
                        {isPt ? 'Em 4 dias' : 'In 4 days'}
                      </Typography>
                    </Box>
                  </Stack>
                )}
              </Stack>
            )}
          </Box>
        </Stack>
      </Stack>

      {/* Footer Strip */}
      {showExploreLink && (
        <Box
          sx={{
            px: { xs: 1.5, sm: 2 },
            py: 1,
            backgroundColor: 'var(--surface-subblock)',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1,
          }}
        >
          <Typography variant="caption" className="tabular-nums" sx={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>
            {isPt
              ? '15 tools MCP · OAuth 2.1 + PKCE · sem acesso de exclusão'
              : '15 MCP tools · OAuth 2.1 + PKCE · zero delete access'}
          </Typography>
          <Button
            component={Link}
            to="/ai"
            size="small"
            endIcon={<ArrowRight size={13} />}
            sx={{
              px: 1.1,
              py: 0.25,
              fontSize: '0.73rem',
              fontWeight: 700,
              color: 'var(--brand-primary-text)',
            }}
          >
            {isPt ? 'Explorar integração MCP' : 'Explore MCP integration'}
          </Button>
        </Box>
      )}
    </Box>
  );
}
