import { useState } from 'react';
import { Avatar, Box, Divider, ListItemIcon, ListItemText, Menu, MenuItem, Typography } from '@mui/material';
import { ChevronDown, LogOut, Sparkles, User } from 'lucide-react';
import { Link } from 'react-router';
import { useAccount } from '../../lib/hooks/useAccount';
import { useI18n } from '../i18n/i18nContext';

export default function UserMenu() {
  const { currentUser, logoutUser } = useAccount();
  const { t } = useI18n();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const open = Boolean(anchorEl);

  return (
    <>
      <Box
        component="button"
        type="button"
        onClick={(e) => setAnchorEl(e.currentTarget)}
        aria-label={currentUser?.displayName || t('navProfile')}
        aria-expanded={open}
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: { xs: 0, sm: 0.9 },
          pl: { xs: '3px', sm: 0.55 },
          pr: { xs: '3px', sm: 1.15 },
          py: '3px',
          minWidth: 36,
          minHeight: 36,
          borderRadius: 'var(--radius-pill)',
          backgroundColor: 'var(--surface-subblock)',
          border: '1px solid var(--border-structural)',
          color: 'var(--text-primary)',
          cursor: 'pointer',
          transition: 'all var(--duration-fast) var(--ease-standard)',
          '&:hover': {
            backgroundColor: 'var(--surface-subblock-hover)',
            borderColor: 'var(--border-strong)',
          },
        }}
      >
        <Avatar
          src={currentUser?.imageUrl}
          alt={currentUser?.displayName || 'User'}
          sx={{
            width: 28,
            height: 28,
            fontSize: '0.78rem',
            fontWeight: 700,
            backgroundColor: 'var(--brand-primary)',
            color: 'var(--brand-primary-fg)',
          }}
        >
          {currentUser?.displayName?.charAt(0).toUpperCase()}
        </Avatar>
        <Typography
          variant="body2"
          sx={{
            fontWeight: 600,
            fontSize: '0.84rem',
            display: { xs: 'none', sm: 'block' },
            maxWidth: 112,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            color: 'var(--text-primary)',
          }}
        >
          {currentUser?.displayName}
        </Typography>
        <Box component="span" sx={{ display: { xs: 'none', sm: 'inline-flex' }, color: 'var(--text-muted)' }}>
          <ChevronDown size={14} />
        </Box>
      </Box>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              mt: 1,
              minWidth: 204,
              p: 0.5,
            },
          },
        }}
      >
        <MenuItem
          onClick={() => setAnchorEl(null)}
          component={Link}
          to={`/profiles/${currentUser?.id}`}
          sx={{ borderRadius: 'var(--radius-sm)', py: 1 }}
        >
          <ListItemIcon sx={{ minWidth: 32, color: 'var(--text-secondary)' }}>
            <User size={16} />
          </ListItemIcon>
          <ListItemText slotProps={{ primary: { variant: 'body2', sx: { fontWeight: 600 } } }}>
            {t('navProfile')}
          </ListItemText>
        </MenuItem>

        <MenuItem
          onClick={() => setAnchorEl(null)}
          component={Link}
          to="/ai"
          sx={{ borderRadius: 'var(--radius-sm)', py: 1 }}
        >
          <ListItemIcon sx={{ minWidth: 32, color: 'var(--brand-primary-text)' }}>
            <Sparkles size={16} />
          </ListItemIcon>
          <ListItemText slotProps={{ primary: { variant: 'body2', sx: { fontWeight: 600 } } }}>
            {t('navAi')}
          </ListItemText>
        </MenuItem>

        <Divider sx={{ my: 0.5, borderColor: 'var(--border-subtle)' }} />

        <MenuItem
          disabled={logoutUser.isPending}
          onClick={() => {
            setAnchorEl(null);
            logoutUser.mutate();
          }}
          sx={{
            borderRadius: 'var(--radius-sm)',
            py: 1,
            color: 'var(--status-dropped-fg)',
          }}
        >
          <ListItemIcon sx={{ minWidth: 32, color: 'inherit' }}>
            <LogOut size={16} />
          </ListItemIcon>
          <ListItemText slotProps={{ primary: { variant: 'body2', sx: { fontWeight: 600 } } }}>
            {t('navLogout')}
          </ListItemText>
        </MenuItem>
      </Menu>
    </>
  );
}
