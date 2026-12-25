import { Navigate, Outlet, useLocation } from 'react-router';
import { Box, CircularProgress } from '@mui/material';
import { useIsMutating } from '@tanstack/react-query';
import { useAccount } from '../../lib/hooks/useAccount';

export default function RequireAuth() {
  const { currentUser, loadingUserInfo } = useAccount();
  const isLoggingOut = useIsMutating({ mutationKey: ['logout'] }) > 0;
  const location = useLocation();

  if (loadingUserInfo || isLoggingOut) {
    return (
      <Box
        sx={{
          minHeight: 'calc(100vh - var(--navbar-height))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CircularProgress size={32} sx={{ color: 'var(--brand-secondary)' }} />
      </Box>
    );
  }

  if (!currentUser) return <Navigate to="/login" state={{ from: location }} />;

  return <Outlet />;
}
