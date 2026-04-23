import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { Container, LinearProgress, MenuItem } from '@mui/material';
import { LiveTvOutlined } from '@mui/icons-material';
import { NavLink } from 'react-router';
import MenuItemLink from '../shared/components/MenuItemLink';
import { useStore } from '../../lib/hooks/useStore';
import { Observer } from 'mobx-react-lite';
import { useAccount } from '../../lib/hooks/useAccount';
import UserMenu from './UserMenu';

export default function NavBar() {
    const { uiStore } = useStore();
    const { currentUser } = useAccount();

    return (
        <Box sx={{ flexGrow: 1 }}>
            <AppBar position="static"
                elevation={0}
                sx={{
                    backgroundColor: '#0a192f',
                    borderBottom: '1px solid rgba(255,255,255,0.1)',
                    position: 'relative'
                }}>
                <Container maxWidth='xl'>
                    <Toolbar sx={{ display: 'flex', justifyContent: 'space-between', height: 80 }}>
                        <Box>
                            <MenuItem component={NavLink} to='/dashboard' sx={{ display: 'flex', gap: 2, '&:hover': { background: 'transparent' } }}>
                                <LiveTvOutlined fontSize='large' sx={{ color: '#64ffda' }}/>
                                <Typography variant="h5" fontWeight='900' sx={{ letterSpacing: 1.5, color: 'white' }}>
                                    Series Tracker
                                </Typography>
                            </MenuItem>
                        </Box>
                        <Box sx={{ display: 'flex', gap: 4 }}>
                            <MenuItemLink to='/dashboard'>
                                Meu Painel
                            </MenuItemLink>
                            <MenuItemLink to='/search'>
                                Buscar Séries
                            </MenuItemLink>
                        </Box>
                        <Box display={'flex'} alignItems={'center'}>
                            {currentUser ? (
                                <UserMenu />
                            ) : (
                                <>
                                    <MenuItemLink to='/login'>Login</MenuItemLink>
                                    <MenuItemLink to='/register'>Register</MenuItemLink>
                                </>
                            )}
                        </Box>
                    </Toolbar>
                </Container>
                <Observer>
                    {() => uiStore.isLoading ? (
                        <LinearProgress
                            color="secondary"
                            sx={{
                                position: 'absolute',
                                bottom: 0,
                                left: 0,
                                right: 0,
                                height: 4,
                            }}
                        />
                    ) : null}
                </Observer>
            </AppBar>
        </Box>
    )
}
