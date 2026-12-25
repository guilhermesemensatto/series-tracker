import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  ArrowRight,
  Check,
  Copy,
  KeyRound,
  Link2,
  Lock,
  LogIn,
  Plus,
  Shield,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { toast } from 'react-toastify';
import { McpApi, type CreatedMcpTokenResponse } from '../../lib/api/agent';
import { useAccount } from '../../lib/hooks/useAccount';
import { useI18n } from '../../app/i18n/i18nContext';
import AiAssistantDemoWidget from '../home/components/AiAssistantDemoWidget';
import { AccentText } from '../home/components/HeroAiStrip';

type AssistantGuideTab = 'antigravity' | 'claude' | 'chatgpt' | 'vibe';
type CatalogFilter = 'read' | 'write' | 'guardrails';

interface McpToolCatalogItem {
  name: string;
  category: 'read' | 'write';
  scope: 'mcp:read' | 'mcp:write';
  annotations: string[];
  descPt: string;
  descEn: string;
}

const MCP_TOOLS_CATALOG: McpToolCatalogItem[] = [
  {
    name: 'get_my_library',
    category: 'read',
    scope: 'mcp:read',
    annotations: ['readOnly', 'idempotent'],
    descPt: 'Lista séries e filmes com filtros por status, tipo, favoritos ou busca por gênero.',
    descEn: 'Lists tracked TV shows and movies filtered by status, media type, favorites, or genre.',
  },
  {
    name: 'get_up_next',
    category: 'read',
    scope: 'mcp:read',
    annotations: ['readOnly', 'idempotent'],
    descPt: 'Retorna o próximo episódio pronto para assistir, estreias da semana e séries em produção.',
    descEn: 'Returns ready-to-watch next episodes, this week’s drops, and returning series.',
  },
  {
    name: 'get_show_progress',
    category: 'read',
    scope: 'mcp:read',
    annotations: ['readOnly', 'idempotent'],
    descPt: 'Inspeciona progresso por temporada e episódios de qualquer título pelo nome ou ID.',
    descEn: 'Inspects season and episode-level progress for any tracked title by name or ID.',
  },
  {
    name: 'get_watch_stats',
    category: 'read',
    scope: 'mcp:read',
    annotations: ['readOnly', 'idempotent'],
    descPt: 'Entrega horas acumuladas, sequência atual, recorde, top gêneros e histórico recente.',
    descEn: 'Returns total watch hours, active/best streak, top genres, ratings, and recent history.',
  },
  {
    name: 'search_catalog',
    category: 'read',
    scope: 'mcp:read',
    annotations: ['readOnly', 'openWorld'],
    descPt: 'Busca séries e filmes no TMDB já sinalizando o que está na sua biblioteca.',
    descEn: 'Queries TMDB for series and movies while flagging items already in your library.',
  },
  {
    name: 'get_trending',
    category: 'read',
    scope: 'mcp:read',
    annotations: ['readOnly', 'openWorld'],
    descPt: 'Traz os títulos em alta do dia ou da semana sincronizados pelo Discover.',
    descEn: 'Fetches daily or weekly trending series and movies synced by Discover.',
  },
  {
    name: 'get_recommendations',
    category: 'read',
    scope: 'mcp:read',
    annotations: ['readOnly', 'openWorld'],
    descPt: 'Sugere títulos novos com base nos seus favoritos, avaliações e gêneros dominantes.',
    descEn: 'Generates personalized suggestions from your favorites, ratings, and dominant genres.',
  },
  {
    name: 'get_show_notes',
    category: 'read',
    scope: 'mcp:read',
    annotations: ['readOnly', 'idempotent'],
    descPt: 'Consulta suas anotações privadas ou notas públicas anônimas por série, temporada ou episódio.',
    descEn: 'Reads your private notes or anonymous community takes at show, season, or episode scope.',
  },
  {
    name: 'add_to_library',
    category: 'write',
    scope: 'mcp:write',
    annotations: ['non-destructive', 'idempotent'],
    descPt: 'Adiciona uma série ou filme do TMDB com status inicial opcional, sem duplicar registros.',
    descEn: 'Adds a TMDB series or movie with an optional initial status without creating duplicates.',
  },
  {
    name: 'mark_episode_watched',
    category: 'write',
    scope: 'mcp:write',
    annotations: ['non-destructive', 'idempotent'],
    descPt: 'Marca ou desmarca um episódio específico (ou o próximo da fila) de forma estritamente idempotente.',
    descEn: 'Idempotently checks or unchecks a specific episode (or the up-next episode) with watch-date modes.',
  },
  {
    name: 'mark_season_watched',
    category: 'write',
    scope: 'mcp:write',
    annotations: ['non-destructive', 'idempotent'],
    descPt: 'Marca todos os episódios já lançados de uma temporada inteira em uma única chamada.',
    descEn: 'Marks every already-aired episode of an entire season in a single call.',
  },
  {
    name: 'mark_episodes_up_to',
    category: 'write',
    scope: 'mcp:write',
    annotations: ['non-destructive', 'idempotent'],
    descPt: 'Sincroniza em lote tudo até SxxEyy (incluindo temporadas anteriores) com suporte a datas passadas.',
    descEn: 'Batch-syncs every episode up to SxxEyy (including prior seasons) with past-date support.',
  },
  {
    name: 'update_show_status',
    category: 'write',
    scope: 'mcp:write',
    annotations: ['non-destructive', 'idempotent'],
    descPt: 'Move o título entre Assistindo, Quero Ver, Concluído, Pausado ou Dropado.',
    descEn: 'Moves any tracked title across Watching, PlanToWatch, Completed, Paused, or Dropped.',
  },
  {
    name: 'rate_or_favorite_show',
    category: 'write',
    scope: 'mcp:write',
    annotations: ['non-destructive', 'idempotent'],
    descPt: 'Define avaliação de 0.5 a 5.0 estrelas e/ou destaca a obra nos favoritos.',
    descEn: 'Sets a 0.5 to 5.0 star rating and/or updates the favorite flag idempotently.',
  },
  {
    name: 'add_show_note',
    category: 'write',
    scope: 'mcp:write',
    annotations: ['non-destructive'],
    descPt: 'Registra uma nova anotação (privada por padrão) ligada à série, temporada ou episódio.',
    descEn: 'Saves a new note (private by default) attached to a show, season, or episode.',
  },
];

export default function AiAssistantsPage() {
  const { t, lang, formatDateTime } = useI18n();
  const { currentUser, loadingUserInfo } = useAccount();
  const queryClient = useQueryClient();
  const isPt = lang === 'pt-BR';

  const [catalogFilter, setCatalogFilter] = useState<CatalogFilter>('read');
  const [guideTab, setGuideTab] = useState<AssistantGuideTab>('antigravity');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [tokenName, setTokenName] = useState('');
  const [tokenScope, setTokenScope] = useState<'mcp:read mcp:write' | 'mcp:read'>('mcp:read mcp:write');
  const [newlyCreatedToken, setNewlyCreatedToken] = useState<CreatedMcpTokenResponse | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['mcp-connections'],
    queryFn: McpApi.getConnections,
    enabled: Boolean(currentUser),
  });

  const revokeGrantMutation = useMutation({
    mutationFn: (grantId: string) => McpApi.revokeGrant(grantId),
    onSuccess: () => {
      toast.success(t('aiGrantRevoked'));
      queryClient.invalidateQueries({ queryKey: ['mcp-connections'] });
    },
    onError: () => toast.error(t('aiActionError')),
  });

  const createTokenMutation = useMutation({
    mutationFn: (payload: { name: string; scope: string }) => McpApi.createToken(payload),
    onSuccess: (created) => {
      setNewlyCreatedToken(created);
      setTokenName('');
      toast.success(t('aiTokenCreated'));
      queryClient.invalidateQueries({ queryKey: ['mcp-connections'] });
    },
    onError: () => toast.error(t('aiActionError')),
  });

  const revokeTokenMutation = useMutation({
    mutationFn: (tokenId: string) => McpApi.revokeToken(tokenId),
    onSuccess: (_, tokenId) => {
      if (newlyCreatedToken?.id === tokenId) {
        setNewlyCreatedToken(null);
      }
      toast.success(t('aiTokenRevoked'));
      queryClient.invalidateQueries({ queryKey: ['mcp-connections'] });
    },
    onError: () => toast.error(t('aiActionError')),
  });

  const mcpUrl = data?.mcpEndpointUrl || `${window.location.origin}/api/mcp`;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(t('aiCopied'));
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2200);
    } catch {
      toast.error(t('aiCopyFailed'));
    }
  };

  const antigravityOAuthSnippet = JSON.stringify(
    {
      mcpServers: {
        seriestracker: {
          serverUrl: mcpUrl,
        },
      },
    },
    null,
    2
  );

  const antigravityPatSnippet = JSON.stringify(
    {
      mcpServers: {
        seriestracker: {
          serverUrl: mcpUrl,
          headers: {
            Authorization: `Bearer ${newlyCreatedToken?.token ?? 'st_mcp_YOUR_TOKEN_HERE'}`,
          },
        },
      },
    },
    null,
    2
  );

  const handleCreateToken = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = tokenName.trim();
    if (!trimmed) return;
    createTokenMutation.mutate({ name: trimmed, scope: tokenScope });
  };

  const filteredTools = MCP_TOOLS_CATALOG.filter((item) => item.category === catalogFilter);

  const guardrails = [
    {
      icon: Lock,
      color: 'var(--status-dropped-fg)',
      title: t('aiGuardrail1Title'),
      body: t('aiGuardrail1Body'),
      tag: 'ZERO-DELETE',
    },
    {
      icon: ShieldCheck,
      color: 'var(--brand-secondary)',
      title: t('aiGuardrail2Title'),
      body: t('aiGuardrail2Body'),
      tag: 'IDEMPOTENT',
    },
    {
      icon: Shield,
      color: 'var(--brand-primary-text)',
      title: t('aiGuardrail3Title'),
      body: t('aiGuardrail3Body'),
      tag: 'OAUTH 2.1 · PKCE',
    },
  ];

  return (
    <Container maxWidth="xl" sx={{ py: { xs: 3, sm: 5 }, px: { xs: 2, sm: 3, lg: 4 } }}>
      <Stack spacing={4}>
        {/* 1. Split Hero — Editorial Pitch + Live Interactive MCP Simulator */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 5fr) minmax(0, 7fr)' },
            gap: { xs: 3, lg: 4.5 },
            alignItems: 'center',
          }}
        >
          <Stack spacing={2.25}>
            <Stack direction="row" spacing={0.85} sx={{ flexWrap: 'wrap', gap: 0.85 }}>
              <Chip
                icon={<Sparkles size={13} />}
                label="Model Context Protocol"
                size="small"
                sx={{
                  fontWeight: 700,
                  fontSize: '0.72rem',
                  backgroundColor: 'var(--brand-secondary-soft)',
                  color: 'var(--brand-secondary)',
                  border: '1px solid var(--brand-secondary-border)',
                  '& .MuiChip-icon': { color: 'inherit' },
                }}
              />
              <Chip
                label="Streamable HTTP · .NET 10"
                size="small"
                sx={{
                  fontWeight: 600,
                  fontSize: '0.7rem',
                  backgroundColor: 'var(--surface-subblock)',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
            </Stack>

            <Box>
              <Typography
                variant="h3"
                component="h1"
                sx={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  fontSize: { xs: '1.9rem', sm: '2.45rem', lg: '2.75rem' },
                  lineHeight: 1.08,
                  letterSpacing: '-0.03em',
                  color: 'var(--text-primary)',
                  textWrap: 'balance',
                }}
              >
                <AccentText text={t('aiPageTitle')} color="var(--brand-primary-text)" />
              </Typography>
              <Typography
                variant="body1"
                sx={{ color: 'var(--text-secondary)', mt: 1.5, lineHeight: 1.65, fontSize: '0.98rem' }}
              >
                {t('aiPageSubtitle')}
              </Typography>
            </Box>

            {/* Open-standard compatibility badges */}
            <Box>
              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  color: 'var(--text-muted)',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  mb: 0.85,
                }}
              >
                {t('aiCompatibleClientsLabel')}
              </Typography>
              <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                {['Antigravity', 'Claude', 'ChatGPT', 'Mistral Vibe', 'Cursor / VS Code'].map((clientName) => (
                  <Box
                    key={clientName}
                    sx={{
                      px: 1.15,
                      py: 0.4,
                      borderRadius: 'var(--radius-xs)',
                      backgroundColor: 'var(--surface-card)',
                      border: '1px solid var(--border-structural)',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                    }}
                  >
                    {clientName}
                  </Box>
                ))}
              </Stack>
            </Box>

            {/* Endpoint bar */}
            <Box
              sx={{
                p: 1.5,
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--surface-card)',
                border: '1px solid var(--border-structural)',
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  color: 'var(--text-muted)',
                  fontWeight: 700,
                  fontSize: '0.67rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  mb: 0.6,
                }}
              >
                {t('aiConnectorUrlLabel')}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography
                  component="code"
                  sx={{
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                    fontSize: '0.82rem',
                    color: 'var(--text-primary)',
                    wordBreak: 'break-all',
                  }}
                >
                  {mcpUrl}
                </Typography>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={copiedKey === 'url' ? <Check size={14} /> : <Copy size={14} />}
                  onClick={() => copyText('url', mcpUrl)}
                  sx={{ flexShrink: 0, borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                >
                  {copiedKey === 'url' ? t('aiCopiedBtn') : t('aiCopyUrl')}
                </Button>
              </Stack>
            </Box>

            {/* Action CTAs */}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.15}>
              {currentUser ? (
                <Button
                  href="#console"
                  variant="contained"
                  endIcon={<ArrowRight size={16} />}
                  sx={{
                    px: 2.75,
                    py: 1.1,
                    backgroundColor: 'var(--brand-primary)',
                    color: 'var(--brand-primary-fg)',
                    '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                  }}
                >
                  {t('aiManageConsoleCta')}
                </Button>
              ) : (
                <>
                  <Button
                    component={Link}
                    to="/register"
                    variant="contained"
                    startIcon={<UserPlus size={16} />}
                    sx={{
                      px: 2.75,
                      py: 1.1,
                      backgroundColor: 'var(--brand-primary)',
                      color: 'var(--brand-primary-fg)',
                      '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                    }}
                  >
                    {t('aiVisitorRegisterCta')}
                  </Button>
                  <Button
                    component={Link}
                    to="/login?returnUrl=%2Fai"
                    variant="outlined"
                    startIcon={<LogIn size={16} />}
                    sx={{
                      px: 2.5,
                      py: 1.1,
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {t('aiVisitorLoginCta')}
                  </Button>
                </>
              )}
            </Stack>
          </Stack>

          {/* Live Interactive Conversation + JSON-RPC Inspector */}
          <AiAssistantDemoWidget showExploreLink={false} />
        </Box>

        {/* 2. Interactive 15-Tool MCP Registry & Security Guardrails (Original Engineering Matrix) */}
        <Box className="dual-cue-card" sx={{ p: { xs: 2.5, sm: 3.5 }, borderRadius: 'var(--radius-xl)' }}>
          <Stack spacing={2.5}>
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={2}
              sx={{ alignItems: { md: 'flex-end' }, justifyContent: 'space-between' }}
            >
              <Box sx={{ maxWidth: 680 }}>
                <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center', mb: 0.6 }}>
                  <Wrench size={16} color="var(--brand-secondary)" />
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 800,
                      letterSpacing: '0.09em',
                      color: 'var(--brand-secondary)',
                      textTransform: 'uppercase',
                    }}
                  >
                    {t('aiRegistryEyebrow')}
                  </Typography>
                </Stack>
                <Typography variant="h5" sx={{ fontFamily: 'var(--font-display)', fontWeight: 800 }}>
                  {t('aiRegistryTitle')}
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.5, lineHeight: 1.6 }}>
                  {t('aiRegistrySubtitle')}
                </Typography>
              </Box>

              {/* Category Filter Pills */}
              <Stack direction="row" spacing={0.85} sx={{ flexWrap: 'wrap', gap: 0.85 }}>
                {(
                  [
                    { id: 'read', label: t('aiRegistryTabRead') },
                    { id: 'write', label: t('aiRegistryTabWrite') },
                    { id: 'guardrails', label: t('aiRegistryTabGuardrails') },
                  ] as const
                ).map((item) => {
                  const active = catalogFilter === item.id;
                  return (
                    <Chip
                      key={item.id}
                      clickable
                      label={item.label}
                      onClick={() => setCatalogFilter(item.id)}
                      sx={{
                        fontWeight: 700,
                        fontSize: '0.76rem',
                        backgroundColor: active ? 'var(--brand-primary-soft)' : 'var(--surface-subblock)',
                        color: active ? 'var(--brand-primary-text)' : 'var(--text-secondary)',
                        border: `1px solid ${active ? 'var(--brand-primary-border)' : 'var(--border-structural)'}`,
                      }}
                    />
                  );
                })}
              </Stack>
            </Stack>

            {catalogFilter !== 'guardrails' ? (
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
                  gap: 1.5,
                }}
              >
                {filteredTools.map((tool) => (
                  <Box
                    key={tool.name}
                    sx={{
                      p: 1.75,
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--surface-subblock)',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 1.25,
                    }}
                  >
                    <Box>
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mb: 0.75 }}>
                        <Terminal size={13} color={tool.category === 'read' ? 'var(--brand-secondary)' : 'var(--brand-primary-text)'} />
                        <Typography
                          component="code"
                          sx={{
                            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            color: 'var(--text-primary)',
                            wordBreak: 'break-word',
                          }}
                        >
                          {tool.name}
                        </Typography>
                      </Stack>
                      <Typography variant="body2" sx={{ color: 'var(--text-secondary)', fontSize: '0.8rem', lineHeight: 1.55 }}>
                        {isPt ? tool.descPt : tool.descEn}
                      </Typography>
                    </Box>

                    <Stack direction="row" spacing={0.6} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                      <Typography
                        component="span"
                        sx={{
                          px: 0.7,
                          py: 0.15,
                          borderRadius: '4px',
                          fontSize: '0.64rem',
                          fontWeight: 700,
                          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                          backgroundColor: 'var(--surface-card)',
                          border: '1px solid var(--border-structural)',
                          color: tool.scope === 'mcp:read' ? 'var(--brand-secondary)' : 'var(--brand-primary-text)',
                        }}
                      >
                        {tool.scope}
                      </Typography>
                      {tool.annotations.map((ann) => (
                        <Typography
                          key={ann}
                          component="span"
                          sx={{
                            px: 0.7,
                            py: 0.15,
                            borderRadius: '4px',
                            fontSize: '0.64rem',
                            fontWeight: 600,
                            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                            backgroundColor: 'var(--surface-card)',
                            color: 'var(--text-muted)',
                          }}
                        >
                          {ann}
                        </Typography>
                      ))}
                    </Stack>
                  </Box>
                ))}
              </Box>
            ) : null}

            {/* Architectural Guardrails Strip (always visible as concise pillars, expanded when Guardrails tab is active) */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
                gap: 1.75,
                pt: catalogFilter !== 'guardrails' ? 0.5 : 0,
              }}
            >
              {guardrails.map((g) => {
                const Icon = g.icon;
                return (
                  <Box
                    key={g.tag}
                    sx={{
                      p: 2,
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--surface-subblock)',
                      border: `1px solid ${catalogFilter === 'guardrails' ? 'var(--border-strong)' : 'var(--border-subtle)'}`,
                    }}
                  >
                    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                      <Stack direction="row" spacing={0.9} sx={{ alignItems: 'center' }}>
                        <Icon size={16} color={g.color} />
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                          {g.title}
                        </Typography>
                      </Stack>
                      <Typography
                        variant="caption"
                        sx={{
                          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                          fontSize: '0.62rem',
                          fontWeight: 700,
                          color: g.color,
                        }}
                      >
                        {g.tag}
                      </Typography>
                    </Stack>
                    <Typography variant="body2" sx={{ color: 'var(--text-secondary)', fontSize: '0.82rem', lineHeight: 1.6 }}>
                      {g.body}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
          </Stack>
        </Box>

        {/* 3. Setup Guides per Client */}
        <Box className="dual-cue-card" sx={{ p: { xs: 2.5, sm: 3.25 }, borderRadius: 'var(--radius-xl)' }}>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Link2 size={18} color="var(--brand-primary-text)" />
              <Typography variant="h6" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                {t('aiHowToConnect')}
              </Typography>
            </Stack>

            <Tabs
              value={guideTab}
              onChange={(_, val: AssistantGuideTab) => setGuideTab(val)}
              variant="scrollable"
              scrollButtons="auto"
              sx={{
                borderBottom: '1px solid var(--border-subtle)',
                '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, minHeight: 42 },
              }}
            >
              <Tab value="antigravity" label="Antigravity" />
              <Tab value="claude" label="Claude" />
              <Tab value="chatgpt" label="ChatGPT" />
              <Tab value="vibe" label="Mistral Vibe" />
            </Tabs>

            {guideTab === 'antigravity' && (
              <Stack spacing={1.5}>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {t('aiGuideAntigravityIntro')}
                </Typography>
                <Box
                  sx={{
                    p: 1.75,
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--surface-subblock)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--text-muted)' }}>
                      mcp_config.json (OAuth 2.1)
                    </Typography>
                    <Button
                      size="small"
                      startIcon={copiedKey === 'agy-oauth' ? <Check size={14} /> : <Copy size={14} />}
                      onClick={() => copyText('agy-oauth', antigravityOAuthSnippet)}
                    >
                      {copiedKey === 'agy-oauth' ? t('aiCopiedBtn') : t('aiCopyConfig')}
                    </Button>
                  </Stack>
                  <Box
                    component="pre"
                    sx={{
                      m: 0,
                      overflowX: 'auto',
                      fontSize: '0.8rem',
                      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {antigravityOAuthSnippet}
                  </Box>
                </Box>
                <Typography variant="caption" sx={{ color: 'var(--text-muted)' }}>
                  {t('aiGuideAntigravityPatHint')}
                </Typography>
              </Stack>
            )}

            {guideTab === 'claude' && (
              <Stack spacing={0.9}>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                  1. {t('aiGuideClaudeStep1')}
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                  2. {t('aiGuideClaudeStep2')} <code>{mcpUrl}</code>
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                  3. {t('aiGuideClaudeStep3')}
                </Typography>
              </Stack>
            )}

            {guideTab === 'chatgpt' && (
              <Stack spacing={0.9}>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                  1. {t('aiGuideChatGptStep1')}
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                  2. {t('aiGuideChatGptStep2')} <code>{mcpUrl}</code>
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                  3. {t('aiGuideChatGptStep3')}
                </Typography>
              </Stack>
            )}

            {guideTab === 'vibe' && (
              <Stack spacing={0.9}>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                  1. {t('aiGuideVibeStep1')}
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                  2. {t('aiGuideVibeStep2')} <code>{mcpUrl}</code>
                </Typography>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                  3. {t('aiGuideVibeStep3')}
                </Typography>
              </Stack>
            )}
          </Stack>
        </Box>

        {/* 4. Account Connection Console (Authenticated) OR Clean Sign-In CTA (Public Visitor) */}
        <Box id="console">
          {loadingUserInfo ? (
            <Box className="dual-cue-card" sx={{ p: 4, display: 'flex', justifyContent: 'center', borderRadius: 'var(--radius-xl)' }}>
              <CircularProgress size={26} sx={{ color: 'var(--brand-primary)' }} />
            </Box>
          ) : !currentUser ? (
            <Box
              className="dual-cue-card"
              sx={{
                p: { xs: 3, sm: 4 },
                borderRadius: 'var(--radius-xl)',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 1.5,
              }}
            >
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--brand-primary-soft)',
                  border: '1px solid var(--brand-primary-border)',
                  color: 'var(--brand-primary-text)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <KeyRound size={20} />
              </Box>
              <Typography variant="h6" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                {t('aiGuestConsoleTitle')}
              </Typography>
              <Typography variant="body2" sx={{ color: 'var(--text-secondary)', maxWidth: 560, lineHeight: 1.6 }}>
                {t('aiGuestConsoleSubtitle')}
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} sx={{ mt: 1 }}>
                <Button
                  component={Link}
                  to="/login?returnUrl=%2Fai"
                  variant="contained"
                  startIcon={<LogIn size={16} />}
                  sx={{
                    px: 3,
                    backgroundColor: 'var(--brand-primary)',
                    color: 'var(--brand-primary-fg)',
                    '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                  }}
                >
                  {t('aiVisitorLoginCta')}
                </Button>
                <Button
                  component={Link}
                  to="/register"
                  variant="outlined"
                  startIcon={<UserPlus size={16} />}
                  sx={{ px: 3, borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                >
                  {t('aiVisitorRegisterCta')}
                </Button>
              </Stack>
            </Box>
          ) : (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' },
                gap: 3,
                alignItems: 'start',
              }}
            >
              {/* Connected OAuth Assistants */}
              <Box className="dual-cue-card" sx={{ p: { xs: 2.5, sm: 3.25 }, borderRadius: 'var(--radius-xl)' }}>
                <Stack spacing={2}>
                  <Box>
                    <Typography variant="h6" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                      {t('aiConnectedTitle')}
                    </Typography>
                    <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.35 }}>
                      {t('aiConnectedSubtitle')}
                    </Typography>
                  </Box>

                  {isLoading ? (
                    <Box sx={{ py: 3, display: 'flex', justifyContent: 'center' }}>
                      <CircularProgress size={24} sx={{ color: 'var(--brand-primary)' }} />
                    </Box>
                  ) : !data?.grants.length ? (
                    <Box
                      sx={{
                        p: 2.5,
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--surface-subblock)',
                        border: '1px dashed var(--border-structural)',
                        textAlign: 'center',
                      }}
                    >
                      <Typography variant="body2" sx={{ color: 'var(--text-muted)' }}>
                        {t('aiConnectedEmpty')}
                      </Typography>
                    </Box>
                  ) : (
                    <Stack spacing={1.25}>
                      {data.grants.map((grant) => (
                        <Stack
                          key={grant.id}
                          direction={{ xs: 'column', sm: 'row' }}
                          spacing={1.5}
                          sx={{
                            p: 1.75,
                            borderRadius: 'var(--radius-md)',
                            backgroundColor: 'var(--surface-subblock)',
                            border: '1px solid var(--border-subtle)',
                            alignItems: { sm: 'center' },
                            justifyContent: 'space-between',
                          }}
                        >
                          <Box>
                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                                {grant.clientName}
                              </Typography>
                              <Chip label={grant.scopes} size="small" sx={{ height: 20, fontSize: '0.7rem' }} />
                            </Stack>
                            <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', mt: 0.35 }}>
                              {t('aiConnectedAt')} {formatDateTime(grant.createdAt)}
                              {grant.lastUsedAt ? ` · ${t('aiLastUsed')} ${formatDateTime(grant.lastUsedAt)}` : ''}
                            </Typography>
                          </Box>
                          <Button
                            size="small"
                            color="error"
                            variant="outlined"
                            startIcon={<Trash2 size={14} />}
                            disabled={revokeGrantMutation.isPending}
                            onClick={() => revokeGrantMutation.mutate(grant.id)}
                          >
                            {t('aiDisconnect')}
                          </Button>
                        </Stack>
                      ))}
                    </Stack>
                  )}
                </Stack>
              </Box>

              {/* Personal Access Tokens (PAT) */}
              <Box className="dual-cue-card" sx={{ p: { xs: 2.5, sm: 3.25 }, borderRadius: 'var(--radius-xl)' }}>
                <Stack spacing={2.25}>
                  <Box>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <KeyRound size={18} color="var(--brand-primary-text)" />
                      <Typography variant="h6" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                        {t('aiTokensTitle')}
                      </Typography>
                    </Stack>
                    <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.35 }}>
                      {t('aiTokensSubtitle')}
                    </Typography>
                  </Box>

                  <Box component="form" onSubmit={handleCreateToken}>
                    <Stack spacing={1.25}>
                      <TextField
                        size="small"
                        fullWidth
                        label={t('aiTokenNameLabel')}
                        placeholder={t('aiTokenNamePlaceholder')}
                        value={tokenName}
                        onChange={(e) => setTokenName(e.target.value)}
                        slotProps={{ htmlInput: { maxLength: 80 } }}
                      />
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
                        <FormControl size="small" fullWidth>
                          <InputLabel>{t('aiTokenScopeLabel')}</InputLabel>
                          <Select
                            label={t('aiTokenScopeLabel')}
                            value={tokenScope}
                            onChange={(e) => setTokenScope(e.target.value as 'mcp:read mcp:write' | 'mcp:read')}
                          >
                            <MenuItem value="mcp:read mcp:write">{t('aiScopeReadWrite')}</MenuItem>
                            <MenuItem value="mcp:read">{t('aiScopeReadOnly')}</MenuItem>
                          </Select>
                        </FormControl>
                        <Button
                          type="submit"
                          variant="contained"
                          startIcon={<Plus size={16} />}
                          disabled={!tokenName.trim() || createTokenMutation.isPending}
                          sx={{
                            flexShrink: 0,
                            px: 2.5,
                            backgroundColor: 'var(--brand-primary)',
                            color: 'var(--brand-primary-fg)',
                            '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                          }}
                        >
                          {t('aiCreateTokenBtn')}
                        </Button>
                      </Stack>
                    </Stack>
                  </Box>

                  {newlyCreatedToken && (
                    <Alert
                      severity="success"
                      sx={{
                        borderRadius: 'var(--radius-md)',
                        '& .MuiAlert-message': { width: '100%' },
                      }}
                    >
                      <Stack spacing={1.25}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                          {t('aiTokenCreatedOnceWarning')}
                        </Typography>
                        <Stack
                          direction={{ xs: 'column', sm: 'row' }}
                          spacing={1}
                          sx={{
                            p: 1.25,
                            borderRadius: 'var(--radius-sm)',
                            backgroundColor: 'rgba(0,0,0,0.2)',
                            alignItems: { sm: 'center' },
                            justifyContent: 'space-between',
                          }}
                        >
                          <Typography
                            component="code"
                            sx={{
                              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                              fontSize: '0.8rem',
                              wordBreak: 'break-all',
                            }}
                          >
                            {newlyCreatedToken.token}
                          </Typography>
                          <Button
                            size="small"
                            variant="contained"
                            startIcon={copiedKey === 'new-token' ? <Check size={14} /> : <Copy size={14} />}
                            onClick={() => copyText('new-token', newlyCreatedToken.token)}
                            sx={{ flexShrink: 0 }}
                          >
                            {copiedKey === 'new-token' ? t('aiCopiedBtn') : t('aiCopyToken')}
                          </Button>
                        </Stack>

                        <Box>
                          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                            <Typography variant="caption" sx={{ fontWeight: 700 }}>
                              mcp_config.json (Antigravity / IDE):
                            </Typography>
                            <Button
                              size="small"
                              startIcon={copiedKey === 'agy-pat' ? <Check size={14} /> : <Copy size={14} />}
                              onClick={() => copyText('agy-pat', antigravityPatSnippet)}
                            >
                              {copiedKey === 'agy-pat' ? t('aiCopiedBtn') : t('aiCopyConfig')}
                            </Button>
                          </Stack>
                          <Box
                            component="pre"
                            sx={{
                              m: 0,
                              p: 1.25,
                              borderRadius: 'var(--radius-sm)',
                              backgroundColor: 'rgba(0,0,0,0.2)',
                              overflowX: 'auto',
                              fontSize: '0.76rem',
                              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                            }}
                          >
                            {antigravityPatSnippet}
                          </Box>
                        </Box>
                      </Stack>
                    </Alert>
                  )}

                  <Divider sx={{ borderColor: 'var(--border-subtle)' }} />

                  {!data?.tokens.length ? (
                    <Typography variant="body2" sx={{ color: 'var(--text-muted)' }}>
                      {t('aiTokensEmpty')}
                    </Typography>
                  ) : (
                    <Stack spacing={1}>
                      {data.tokens.map((tok) => (
                        <Stack
                          key={tok.id}
                          direction="row"
                          spacing={1.5}
                          sx={{
                            p: 1.5,
                            borderRadius: 'var(--radius-md)',
                            backgroundColor: 'var(--surface-subblock)',
                            border: '1px solid var(--border-subtle)',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          <Box sx={{ minWidth: 0 }}>
                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                                {tok.name}
                              </Typography>
                              <Typography
                                component="code"
                                variant="caption"
                                sx={{
                                  px: 0.8,
                                  py: 0.2,
                                  borderRadius: 'var(--radius-sm)',
                                  backgroundColor: 'var(--surface-canvas)',
                                  color: 'var(--text-secondary)',
                                }}
                              >
                                {tok.tokenPrefix}…
                              </Typography>
                              <Chip label={tok.scopes} size="small" sx={{ height: 20, fontSize: '0.7rem' }} />
                            </Stack>
                            <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', mt: 0.35 }}>
                              {t('aiCreatedAt')} {formatDateTime(tok.createdAt)}
                              {tok.lastUsedAt ? ` · ${t('aiLastUsed')} ${formatDateTime(tok.lastUsedAt)}` : ''}
                            </Typography>
                          </Box>
                          <Tooltip title={t('aiRevokeToken')}>
                            <IconButton
                              size="small"
                              color="error"
                              disabled={revokeTokenMutation.isPending}
                              onClick={() => revokeTokenMutation.mutate(tok.id)}
                              aria-label={t('aiRevokeToken')}
                            >
                              <Trash2 size={16} />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      ))}
                    </Stack>
                  )}
                </Stack>
              </Box>
            </Box>
          )}
        </Box>
      </Stack>
    </Container>
  );
}
