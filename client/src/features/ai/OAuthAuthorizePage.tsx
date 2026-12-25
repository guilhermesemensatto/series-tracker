import { useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import { CheckCircle2, Lock, ShieldAlert, ShieldCheck, Sparkles, XCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Link, Navigate, useLocation } from 'react-router';
import { McpApi } from '../../lib/api/agent';
import { useAccount } from '../../lib/hooks/useAccount';
import { useI18n } from '../../app/i18n/i18nContext';
import BrandLogo from '../../app/shared/components/BrandLogo';

export default function OAuthAuthorizePage() {
  const { currentUser, loadingUserInfo } = useAccount();
  const { t } = useI18n();
  const location = useLocation();

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const params = new URLSearchParams(location.search);
  const codeChallenge = params.get('code_challenge') ?? '';
  const codeChallengeMethod = params.get('code_challenge_method') ?? 'S256';

  const {
    data: context,
    isLoading: loadingContext,
    error: contextError,
  } = useQuery({
    queryKey: ['oauth-authorize-context', location.search],
    queryFn: () => McpApi.getAuthorizeContext(location.search),
    enabled: !loadingUserInfo && Boolean(currentUser),
    retry: false,
  });

  if (loadingUserInfo) {
    return (
      <Box sx={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress size={32} sx={{ color: 'var(--brand-primary)' }} />
      </Box>
    );
  }

  if (!currentUser) {
    const returnUrl = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?returnUrl=${returnUrl}`} replace />;
  }

  const contextErrorData = (
    contextError as { response?: { data?: { errorDescription?: string; error?: string } } } | null
  )?.response?.data;
  const loadErrorMessage = contextError
    ? contextErrorData?.errorDescription || contextErrorData?.error || t('aiOAuthInvalidRequest')
    : null;

  const handleDecision = async (approved: boolean) => {
    if (!context) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const { redirectUrl } = await McpApi.approveAuthorization({
        clientId: context.clientId,
        redirectUri: context.redirectUri,
        codeChallenge,
        codeChallengeMethod,
        scope: context.scope,
        state: context.state,
        resource: context.resource,
        approved,
      });
      window.location.assign(redirectUrl);
    } catch (err: unknown) {
      const responseData = (err as { response?: { data?: { errorDescription?: string } } })?.response?.data;
      setSubmitError(responseData?.errorDescription || t('aiOAuthApproveError'));
      setSubmitting(false);
    }
  };

  const hasWriteScope = context?.scopes.includes('mcp:write') ?? true;

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 4, sm: 7 } }}>
      <Box
        className="dual-cue-card"
        sx={{
          p: { xs: 3, sm: 4 },
          borderRadius: 'var(--radius-xl)',
          display: 'flex',
          flexDirection: 'column',
          gap: 2.5,
        }}
      >
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <BrandLogo size="sm" />
          <Chip
            icon={<Sparkles size={14} />}
            label="MCP · OAuth 2.1"
            size="small"
            sx={{
              fontWeight: 700,
              fontSize: '0.72rem',
              backgroundColor: 'var(--surface-subblock)',
              color: 'var(--brand-primary-text)',
              border: '1px solid var(--border-structural)',
            }}
          />
        </Stack>

        {loadingContext ? (
          <Stack spacing={2} sx={{ py: 5, alignItems: 'center' }}>
            <CircularProgress size={28} sx={{ color: 'var(--brand-primary)' }} />
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
              {t('aiOAuthValidating')}
            </Typography>
          </Stack>
        ) : loadErrorMessage && !context ? (
          <Stack spacing={2.5}>
            <Alert severity="error" icon={<ShieldAlert size={18} />}>
              {loadErrorMessage}
            </Alert>
            <Button component={Link} to="/ai" variant="outlined">
              {t('aiOAuthBackToAi')}
            </Button>
          </Stack>
        ) : context ? (
          <>
            <Box>
              <Typography
                variant="h5"
                component="h1"
                sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text-primary)' }}
              >
                {t('aiOAuthTitle').replace('{client}', context.clientName)}
              </Typography>
              <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.75 }}>
                {t('aiOAuthSubtitle')}
              </Typography>
            </Box>

            <Stack
              direction="row"
              spacing={1.5}
              sx={{
                alignItems: 'center',
                p: 1.5,
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--surface-subblock)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <Avatar
                src={currentUser.imageUrl}
                sx={{
                  width: 36,
                  height: 36,
                  backgroundColor: 'var(--brand-primary)',
                  color: 'var(--brand-primary-fg)',
                  fontWeight: 700,
                }}
              >
                {currentUser.displayName?.charAt(0).toUpperCase()}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {currentUser.displayName}
                </Typography>
                <Typography variant="caption" sx={{ color: 'var(--text-muted)' }}>
                  {t('aiOAuthSignedInAs')} @{currentUser.publicHandle || 'viewer'}
                </Typography>
              </Box>
            </Stack>

            <Stack spacing={1.5}>
              <Box
                sx={{
                  p: 1.75,
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--surface-subblock)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
                  <ShieldCheck size={16} color="var(--brand-secondary)" />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                    {t('aiOAuthCanDo')}
                  </Typography>
                </Stack>
                <Stack spacing={0.75}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                    <CheckCircle2 size={15} color="var(--brand-secondary)" style={{ marginTop: 2, flexShrink: 0 }} />
                    <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                      {t('aiOAuthPermRead')}
                    </Typography>
                  </Stack>
                  {hasWriteScope && (
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                      <CheckCircle2 size={15} color="var(--brand-secondary)" style={{ marginTop: 2, flexShrink: 0 }} />
                      <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                        {t('aiOAuthPermWrite')}
                      </Typography>
                    </Stack>
                  )}
                </Stack>
              </Box>

              <Box
                sx={{
                  p: 1.75,
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--surface-subblock)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
                  <Lock size={16} color="var(--status-dropped-fg)" />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                    {t('aiOAuthNeverDo')}
                  </Typography>
                </Stack>
                <Stack spacing={0.6}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                    <XCircle size={15} color="var(--status-dropped-fg)" style={{ marginTop: 2, flexShrink: 0 }} />
                    <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                      {t('aiOAuthNeverDelete')}
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                    <XCircle size={15} color="var(--status-dropped-fg)" style={{ marginTop: 2, flexShrink: 0 }} />
                    <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                      {t('aiOAuthNeverPrivate')}
                    </Typography>
                  </Stack>
                </Stack>
              </Box>
            </Stack>

            {submitError && <Alert severity="error">{submitError}</Alert>}

            <Divider sx={{ borderColor: 'var(--border-subtle)' }} />

            <Stack direction={{ xs: 'column-reverse', sm: 'row' }} spacing={1.25}>
              <Button
                fullWidth
                variant="outlined"
                disabled={submitting}
                onClick={() => handleDecision(false)}
                sx={{
                  py: 1.15,
                  borderColor: 'var(--border-structural)',
                  color: 'var(--text-secondary)',
                }}
              >
                {t('aiOAuthDeny')}
              </Button>
              <Button
                fullWidth
                variant="contained"
                disabled={submitting}
                onClick={() => handleDecision(true)}
                sx={{
                  py: 1.15,
                  backgroundColor: 'var(--brand-primary)',
                  color: 'var(--brand-primary-fg)',
                  '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                }}
              >
                {submitting ? t('aiOAuthAuthorizing') : t('aiOAuthApprove')}
              </Button>
            </Stack>

            <Typography variant="caption" sx={{ color: 'var(--text-muted)', textAlign: 'center' }}>
              {t('aiOAuthRevokeHint')}
            </Typography>
          </>
        ) : null}
      </Box>
    </Container>
  );
}
