import { useState } from 'react';
import { Avatar, Box, Divider, ListItemIcon, ListItemText, Menu, MenuItem, Typography } from '@mui/material';
import { ChevronDown, LogOut, User } from 'lucide-react';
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
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 1,
          pl: 0.6,
          pr: 1.25,
          py: 0.5,
          borderRadius: 'var(--radius-pill)',
          backgroundColor: 'var(--surface-subblock)',
          border: '1px solid var(--border-structural)',
          color: 'var(--text-primary)',
          cursor: 'pointer',
          transition: 'all 0.18s var(--ease-standard)',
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
            fontSize: '0.8rem',
            fontWeight: 700,
            backgroundColor: 'var(--brand-primary)',
            color: 'var(--brand-primary-fg)',
          }}
        >
          {currentUser?.displayName?.charAt(0).toUpperCase()}
        </Avatar>
        <Typography
          variant="body2"
          sx={{ fontWeight: 600,
            display: { xs: 'none', sm: 'block' },
            maxWidth: 120,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            color: 'var(--text-primary)',
          }}
        >
          {currentUser?.displayName}
        </Typography>
        <ChevronDown size={14} style={{ color: 'var(--text-secondary)' }} />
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
              minWidth: 200,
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

        <Divider sx={{ my: 0.5, borderColor: 'var(--border-subtle)' }} />

        <MenuItem
          onClick={() => {
            logoutUser.mutate();
            setAnchorEl(null);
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
