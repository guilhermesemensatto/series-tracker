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
  Bot,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Link2,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { McpApi, type CreatedMcpTokenResponse } from '../../lib/api/agent';
import { useI18n } from '../../app/i18n/i18nContext';

type AssistantGuideTab = 'antigravity' | 'claude' | 'chatgpt' | 'vibe';

export default function AiAssistantsPage() {
  const { t, formatDateTime } = useI18n();
  const queryClient = useQueryClient();

  const [guideTab, setGuideTab] = useState<AssistantGuideTab>('antigravity');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [tokenName, setTokenName] = useState('');
  const [tokenScope, setTokenScope] = useState<'mcp:read mcp:write' | 'mcp:read'>('mcp:read mcp:write');
  const [newlyCreatedToken, setNewlyCreatedToken] = useState<CreatedMcpTokenResponse | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['mcp-connections'],
    queryFn: McpApi.getConnections,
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

  const examplePrompts = [
    t('aiExample1'),
    t('aiExample2'),
    t('aiExample3'),
    t('aiExample4'),
    t('aiExample5'),
  ];

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, sm: 4.5 } }}>
      <Stack spacing={3.5}>
        {/* Header Hero */}
        <Box
          className="dual-cue-card"
          sx={{
            p: { xs: 2.75, sm: 4 },
            borderRadius: 'var(--radius-xl)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <Stack spacing={2}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Chip
                icon={<Sparkles size={14} />}
                label="Model Context Protocol (MCP)"
                size="small"
                sx={{
                  fontWeight: 700,
                  backgroundColor: 'var(--surface-subblock)',
                  color: 'var(--brand-primary-text)',
                  border: '1px solid var(--border-structural)',
                }}
              />
              <Chip
                label="Streamable HTTP · OAuth 2.1"
                size="small"
                sx={{
                  fontWeight: 600,
                  backgroundColor: 'var(--surface-subblock)',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-subtle)',
                }}
              />
            </Stack>

            <Box>
              <Typography
                variant="h4"
                component="h1"
                sx={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  letterSpacing: '-0.02em',
                }}
              >
                {t('aiPageTitle')}
              </Typography>
              <Typography variant="body1" sx={{ color: 'var(--text-secondary)', mt: 0.75, maxWidth: 740 }}>
                {t('aiPageSubtitle')}
              </Typography>
            </Box>

            {/* Connector URL bar */}
            <Box
              sx={{
                mt: 0.5,
                p: 1.75,
                borderRadius: 'var(--radius-lg)',
                backgroundColor: 'var(--surface-subblock)',
                border: '1px solid var(--border-structural)',
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  color: 'var(--text-muted)',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  mb: 0.75,
                }}
              >
                {t('aiConnectorUrlLabel')}
              </Typography>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.25}
                sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
              >
                <Typography
                  component="code"
                  sx={{
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                    fontSize: { xs: '0.84rem', sm: '0.94rem' },
                    color: 'var(--text-primary)',
                    wordBreak: 'break-all',
                  }}
                >
                  {mcpUrl}
                </Typography>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={copiedKey === 'url' ? <Check size={15} /> : <Copy size={15} />}
                  onClick={() => copyText('url', mcpUrl)}
                  sx={{
                    flexShrink: 0,
                    backgroundColor: 'var(--brand-primary)',
                    color: 'var(--brand-primary-fg)',
                    '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                  }}
                >
                  {copiedKey === 'url' ? t('aiCopiedBtn') : t('aiCopyUrl')}
                </Button>
              </Stack>
            </Box>

            {/* Example Prompts */}
            <Box>
              <Typography variant="caption" sx={{ color: 'var(--text-muted)', fontWeight: 700 }}>
                {t('aiExamplesTitle')}
              </Typography>
              <Stack direction="row" spacing={0.85} sx={{ mt: 0.85, flexWrap: 'wrap', gap: 0.85 }}>
                {examplePrompts.map((prompt) => (
                  <Chip
                    key={prompt}
                    label={`“${prompt}”`}
                    size="small"
                    onClick={() => copyText(`prompt-${prompt}`, prompt)}
                    sx={{
                      backgroundColor: 'var(--surface-subblock)',
                      color: 'var(--text-secondary)',
                      border: '1px solid var(--border-subtle)',
                      '&:hover': {
                        borderColor: 'var(--border-strong)',
                        color: 'var(--text-primary)',
                      },
                    }}
                  />
                ))}
              </Stack>
            </Box>
          </Stack>
        </Box>

        {/* Setup Guides per AI Assistant */}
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
              <Stack spacing={1.75}>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                  {t('aiGuideAntigravityIntro')}
                </Typography>
                <Box
                  sx={{
                    p: 1.75,
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--surface-subblock)',
                    border: '1px solid var(--border-subtle)',
                    position: 'relative',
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
              <Stack spacing={1}>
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
              <Stack spacing={1}>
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
              <Stack spacing={1}>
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

        {/* Capabilities & Privacy Boundaries */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
            gap: 2,
          }}
        >
          <Box className="dual-cue-card" sx={{ p: 2.5, borderRadius: 'var(--radius-lg)' }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.25 }}>
              <ShieldCheck size={17} color="var(--brand-secondary)" />
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                {t('aiCapReadTitle')}
              </Typography>
            </Stack>
            <Stack spacing={0.8}>
              {[t('aiCapRead1'), t('aiCapRead2'), t('aiCapRead3'), t('aiCapRead4')].map((item) => (
                <Stack key={item} direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                  <CheckCircle2 size={14} color="var(--brand-secondary)" style={{ marginTop: 3, flexShrink: 0 }} />
                  <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                    {item}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Box>

          <Box className="dual-cue-card" sx={{ p: 2.5, borderRadius: 'var(--radius-lg)' }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.25 }}>
              <Bot size={17} color="var(--brand-primary-text)" />
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                {t('aiCapWriteTitle')}
              </Typography>
            </Stack>
            <Stack spacing={0.8}>
              {[t('aiCapWrite1'), t('aiCapWrite2'), t('aiCapWrite3'), t('aiCapWrite4')].map((item) => (
                <Stack key={item} direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                  <CheckCircle2 size={14} color="var(--brand-primary-text)" style={{ marginTop: 3, flexShrink: 0 }} />
                  <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                    {item}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Box>

          <Box className="dual-cue-card" sx={{ p: 2.5, borderRadius: 'var(--radius-lg)' }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.25 }}>
              <Lock size={17} color="var(--status-dropped-fg)" />
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                {t('aiCapNeverTitle')}
              </Typography>
            </Stack>
            <Stack spacing={0.8}>
              {[t('aiCapNever1'), t('aiCapNever2'), t('aiCapNever3')].map((item) => (
                <Stack key={item} direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                  <XCircle size={14} color="var(--status-dropped-fg)" style={{ marginTop: 3, flexShrink: 0 }} />
                  <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                    {item}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Box>
        </Box>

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

        {/* Personal Access Tokens (PAT) for IDEs & Local Testing */}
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
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} sx={{ alignItems: { sm: 'stretch' } }}>
                <TextField
                  size="small"
                  fullWidth
                  label={t('aiTokenNameLabel')}
                  placeholder={t('aiTokenNamePlaceholder')}
                  value={tokenName}
                  onChange={(e) => setTokenName(e.target.value)}
                  slotProps={{ htmlInput: { maxLength: 80 } }}
                />
                <FormControl size="small" sx={{ minWidth: 200 }}>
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
                    px: 2.25,
                    backgroundColor: 'var(--brand-primary)',
                    color: 'var(--brand-primary-fg)',
                    '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                  }}
                >
                  {t('aiCreateTokenBtn')}
                </Button>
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
                        fontSize: '0.82rem',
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
                        Antigravity / IDE `mcp_config.json`:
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
                        fontSize: '0.78rem',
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
                            backgroundColor: 'var(--surface-page)',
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
      </Stack>
    </Container>
  );
}
