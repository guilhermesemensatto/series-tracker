import { Box, Typography, CardMedia, Grid2 as Grid, Skeleton, Button, LinearProgress, Stack, Paper, Divider, TextField, Autocomplete, InputAdornment, IconButton, Menu, MenuItem, ListItemIcon, ListItemText, Avatar, Chip } from "@mui/material";
import { useEffect, useState } from "react";
import { Shows } from "../../lib/api/agent";
import { toast } from "react-toastify";
import { Link } from "react-router";
import { CalendarMonthOutlined, SearchOutlined, AddCircleOutline, MoreVert, Star, StarBorder, DeleteOutline } from "@mui/icons-material";

const augmentShowData = (show: any, idx: number) => {
    const isMockReturning = idx % 2 === 0;
    return {
        ...show,
        status: isMockReturning ? "Returning Series" : "Ended",
        totalEpisodes: 30 + idx * 12,
        watchedEpisodes: 10 + idx * 8,
        nextEpisodeCountdown: isMockReturning ? `Next: S0${(idx % 10) + 1}E01 airs in 14 days (May 12, 2026)` : null
    }
};

export default function Dashboard() {
    const [shows, setShows] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const [inputValue, setInputValue] = useState("");
    const [value, setValue] = useState<any>(null);
    const [searchOptions, setSearchOptions] = useState<any[]>([]);
    const [searchLoading, setSearchLoading] = useState(false);

    const loadDashboard = () => {
        Shows.dashboard().then(response => {
            const augmented = response.data.map((s: any, idx: number) => augmentShowData(s, idx));
            setShows(augmented);
        }).catch(err => {
            toast.error("Failed to load dashboard");
            console.error(err);
        }).finally(() => setLoading(false));
    }

    useEffect(() => {
        loadDashboard();
    }, []);

    // Quick Add Debounce Logic
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (inputValue.length > 2) {
                setSearchLoading(true);
                Shows.search(inputValue).then(res => {
                    const trackedIds = new Set(shows.map(s => s.id));
                    const filtered = res.data.filter((opt: any) => !trackedIds.has(opt.id));
                    setSearchOptions(filtered.slice(0, 5));
                }).catch(err => console.error(err)).finally(() => setSearchLoading(false));
            } else {
                setSearchOptions([]);
            }
        }, 400); 
        return () => clearTimeout(timeoutId);
    }, [inputValue, shows]);

    const handleQuickAdd = (tmdbId: number) => {
        Shows.add(tmdbId).then(() => {
            toast.success("Show added to your Tracking Board!");
            setInputValue("");
            setValue(null);
            setSearchOptions([]);
            loadDashboard(); // Refetch board gracefully
        }).catch(err => {
            if(err.response?.status === 400) {
               toast.error("You are already tracking this show");
            } else {
               toast.error("Error adding show");
            }
        });
    };

    const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
    const [selectedShow, setSelectedShow] = useState<any>(null);

    const handleMenuOpen = (event: React.MouseEvent<HTMLButtonElement>, show: any) => {
        event.preventDefault();
        event.stopPropagation();
        setAnchorEl(event.currentTarget);
        setSelectedShow(show);
    };

    const handleMenuClose = (event?: React.MouseEvent) => {
        if(event) { event.preventDefault(); event.stopPropagation(); }
        setAnchorEl(null);
        setTimeout(() => setSelectedShow(null), 200); 
    };

    const handleToggleFavorite = () => {
        if(!selectedShow) return;
        Shows.toggleFavorite(selectedShow.id).then(() => {
            loadDashboard(); 
        });
        handleMenuClose();
    }

    const handleRemoveShow = () => {
         if(!selectedShow) return;
         Shows.remove(selectedShow.id).then(() => {
             toast.success("Show removed!");
             loadDashboard();
         });
         handleMenuClose();
    }

    const timelineData = [
        { period: "THIS WEEK", items: [
            { id: 1, month: "MAY", day: "12", title: "Rick and Morty - S07E01", poster_path: "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&q=80&w=100" }
        ]},
        { period: "NEXT WEEK", items: [
            { id: 2, month: "MAY", day: "19", title: "The Boys - S04E01", poster_path: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&q=80&w=100" },
            { id: 3, month: "MAY", day: "21", title: "The Bear - S03E01", poster_path: "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&q=80&w=100" }
        ]}
    ];

    const endedShowsData = [
        { id: 1, title: 'Succession', cover: 'https://images.unsplash.com/photo-1550596334-7bb40a71b6bc?auto=format&fit=crop&q=80&w=200', endDate: 'May 28, 2023', status: 'Concluded' },
        { id: 2, title: 'Better Call Saul', cover: 'https://images.unsplash.com/photo-1601639018440-1d8bd78d5236?auto=format&fit=crop&q=80&w=200', endDate: 'Aug 15, 2022', status: 'Concluded' },
        { id: 3, title: 'Mindhunter', cover: 'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?auto=format&fit=crop&q=80&w=200', endDate: 'Aug 16, 2019', status: 'Canceled' }
    ];

    return (
        <Box sx={{ p: { xs: 2, md: 6 }, minHeight: '100vh', backgroundColor: '#f4f5f7' }}>
            <Grid container spacing={5}>
                
                {/* LEFT COLUMN: 70% Width (Search & Tracked Shows) */}
                <Grid size={{ xs: 12, md: 8 }}>
                    
                    {/* Floating Quick Add Search Bar */}
                    <Box sx={{ position: 'relative', mb: 5, zIndex: 10 }}>
                        <Autocomplete
                            freeSolo
                            options={searchOptions}
                            getOptionLabel={(option) => typeof option === 'string' ? option : option.name}
                            value={value}
                            onChange={(_, newValue) => {
                                setValue(newValue);
                                if (newValue && typeof newValue !== 'string') {
                                    handleQuickAdd(newValue.id);
                                }
                            }}
                            onInputChange={(_, newInputValue) => setInputValue(newInputValue)}
                            inputValue={inputValue}
                            loading={searchLoading}
                            clearOnBlur={false}
                            renderOption={(props, option) => {
                                // Extract key from props to avoid React spread warnings, and use custom unique ID
                                const { key, ...otherProps } = props as any;
                                return (
                                    <Box component="li" key={option.id} {...otherProps} sx={{ display: 'flex', gap: 2, alignItems: 'center', p: 1.5, borderBottom: '1px solid #f0f0f0', cursor: 'pointer', '&:hover': { backgroundColor: 'rgba(0,0,0,0.02)' } }}>
                                        <img
                                            loading="lazy"
                                            width="44"
                                            style={{ aspectRatio: '2/3', objectFit: 'cover', borderRadius: '4px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}
                                            src={option.poster_path ? `https://image.tmdb.org/t/p/w200${option.poster_path}` : '/assets/placeholder.png'}
                                            alt={option.name}
                                        />
                                        <Box sx={{ flexGrow: 1 }}>
                                            <Typography variant="body1" fontWeight="800" color="#0b1c34">{option.name}</Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {option.first_air_date ? new Date(option.first_air_date).getFullYear() : 'Unknown Year'}
                                            </Typography>
                                        </Box>
                                        <IconButton 
                                            color="primary" 
                                            onClick={(e) => { e.stopPropagation(); handleQuickAdd(option.id); }}
                                            sx={{ backgroundColor: 'rgba(11,28,52,0.05)', '&:hover': { backgroundColor: '#0b1c34', color: 'white' } }}
                                        >
                                            <AddCircleOutline />
                                        </IconButton>
                                    </Box>
                                );
                            }}
                            renderInput={(params) => (
                                <TextField 
                                    {...params} 
                                    placeholder="Quickly add a new show..." 
                                    variant="outlined"
                                    slotProps={{
                                      input: {
                                        ...params.InputProps,
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <SearchOutlined sx={{ color: '#0b1c34', ml: 1, fontSize: 28 }} />
                                            </InputAdornment>
                                        ),
                                        sx: {
                                            backgroundColor: 'white', 
                                            borderRadius: 8,
                                            boxShadow: '0 8px 30px rgba(0,0,0,0.05)',
                                            py: 0.5,
                                            px: 2,
                                            '& fieldset': { border: '1px solid rgba(0,0,0,0.05)' } 
                                        }
                                      }
                                    }}
                                />
                            )}
                        />
                    </Box>

                    <Typography variant="h4" sx={{ color: '#0b1c34', mb: 4, fontWeight: '900', letterSpacing: '-0.5px' }}>
                        Your Dashboard
                    </Typography>

                    {loading ? (
                        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 3 }}>
                            {[1, 2, 3, 4, 5, 6].map(n => (
                                <Box key={n} sx={{ display: 'flex', flexDirection: 'column' }}>
                                    <Skeleton variant="rectangular" sx={{ width: '100%', aspectRatio: '2/3', borderRadius: 2, mb: 1.5 }} />
                                    <Skeleton width="80%" height={24} />
                                    <Skeleton width="50%" height={16} />
                                </Box>
                            ))}
                        </Box>
                    ) : shows.length === 0 ? (
                        <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 4, boxShadow: '0 10px 30px -10px rgba(0,0,0,0.05)' }}>
                            <Typography variant="h6" color="#0b1c34" fontWeight="bold" gutterBottom>
                                No Shows Tracked Yet
                            </Typography>
                            <Typography color="text.secondary">Use the search bar above to quick-add your first obsession.</Typography>
                        </Paper>
                    ) : (
                        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 3 }}>
                            {[...shows].sort((a, b) => (b.isFavorite ? 1 : 0) - (a.isFavorite ? 1 : 0)).map((show, idx) => {
                                const progressPct = Math.min(100, Math.round((show.watchedEpisodes / show.totalEpisodes) * 100));
                                
                                return (
                                <Box 
                                    component={Link} 
                                    to={`/shows/${show.id}`} 
                                    key={idx} 
                                    sx={{ 
                                        textDecoration: 'none',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        '&:hover .poster-overlay': { opacity: 1 },
                                        '&:hover .poster-dots': { opacity: 1 },
                                        '&:hover .poster-img': { transform: 'scale(1.04)' }
                                    }}
                                >
                                    {/* 2:3 Image Container with Hover and dual Progress Option A + B */}
                                    <Box sx={{ 
                                        width: '100%', 
                                        aspectRatio: '2/3', 
                                        borderRadius: 3, 
                                        overflow: 'hidden', 
                                        position: 'relative',
                                        boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
                                        mb: 1.5
                                    }}>
                                        <CardMedia
                                            className="poster-img"
                                            component="img"
                                            image={show.poster_path ? `https://image.tmdb.org/t/p/w500${show.poster_path}` : '/assets/placeholder.png'}
                                            alt={show.name}
                                            sx={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)' }}
                                        />

                                        {/* 3 Dots Context Menu */}
                                        <IconButton 
                                            className="poster-dots"
                                            onClick={(e) => handleMenuOpen(e, show)}
                                            sx={{ 
                                                position: 'absolute', top: 4, left: 4, zIndex: 5, 
                                                color: 'white', backgroundColor: 'rgba(0,0,0,0.3)', 
                                                opacity: show.isFavorite ? 1 : 0, transition: 'opacity 0.2s',
                                                '&:hover': { backgroundColor: 'rgba(0,0,0,0.8)' },
                                                width: 32, height: 32
                                            }}
                                        >
                                            <MoreVert fontSize="small" />
                                        </IconButton>

                                        {/* Favorite Star Badge */}
                                        {show.isFavorite && (
                                            <Star sx={{ position: 'absolute', top: 8, right: 46, color: '#fbc02d', zIndex: 4, fontSize: 24, filter: 'drop-shadow(0px 2px 4px rgba(0,0,0,0.5))' }} />
                                        )}
                                        
                                        {/* Option B: Floating Percentage Badge */}
                                        <Box sx={{
                                            position: 'absolute',
                                            top: 8, right: 8,
                                            backgroundColor: 'rgba(11,28,52,0.7)',
                                            backdropFilter: 'blur(10px)',
                                            borderRadius: 2,
                                            px: 1, py: 0.5,
                                            zIndex: 2,
                                            boxShadow: '0 2px 10px rgba(0,0,0,0.2)'
                                        }}>
                                            <Typography variant="body2" fontWeight="900" color="white" lineHeight={1}>
                                                {progressPct}%
                                            </Typography>
                                        </Box>

                                        {/* Hover Overlay with Icon */}
                                        <Box 
                                            className="poster-overlay"
                                            sx={{
                                                position: 'absolute',
                                                top: 0, left: 0, right: 0, bottom: 0,
                                                backgroundColor: 'rgba(11,28,52,0.4)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                opacity: 0,
                                                transition: 'opacity 0.3s ease-in-out',
                                                zIndex: 1
                                            }}
                                        >
                                            <Box 
                                                component="span"
                                                sx={{ 
                                                    width: 48, height: 48, borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(4px)',
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                    border: '1px solid rgba(255,255,255,0.4)', color: 'white'
                                                }}
                                            >
                                                ▶
                                            </Box>
                                        </Box>

                                        {/* Seamless Bottom Progress Bar (Option A) */}
                                        <LinearProgress 
                                            variant="determinate" 
                                            value={progressPct} 
                                            sx={{ 
                                                position: 'absolute',
                                                bottom: 0, left: 0, right: 0,
                                                height: 4, 
                                                backgroundColor: 'rgba(255,255,255,0.3)',
                                                zIndex: 3,
                                                '& .MuiLinearProgress-bar': { backgroundColor: progressPct === 100 ? '#4cdbba' : '#4cdbba' }
                                            }} 
                                        />
                                    </Box>

                                    {/* Sub-text Block */}
                                    <Box sx={{ px: 0.5 }}>
                                        <Typography variant="subtitle1" fontWeight="800" color="#0b1c34" noWrap title={show.name} sx={{ lineHeight: 1.2, mb: 0.5 }}>
                                            {show.name}
                                        </Typography>
                                        
                                        <Typography variant="caption" sx={{ color: '#7a869a', fontWeight: '600', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                            {show.watchedEpisodes === show.totalEpisodes ? (
                                                <span style={{ color: '#4cdbba' }}>Up to date</span>
                                            ) : (
                                                <>Up next: S0{Math.ceil((show.watchedEpisodes + 1)/10)}E0{(show.watchedEpisodes + 1)%10 || 10}</>
                                            )}
                                        </Typography>
                                    </Box>
                                </Box>
                            )})}
                        </Box>
                    )}
                </Grid>

                {/* RIGHT COLUMN: 30% Width (Sticky Mini Calendar Timeline) */}
                <Grid size={{ xs: 12, md: 4 }}>
                    <Box sx={{ position: 'sticky', top: 24, zIndex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {/* Upcoming Schedule Widget */}
                        <Paper sx={{ p: 0, borderRadius: 4, boxShadow: '0 8px 30px rgba(0,0,0,0.06)', overflow: 'hidden', backgroundColor: '#fff' }}>
                            <Box sx={{ backgroundColor: '#0b1c34', p: 3, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                <CalendarMonthOutlined sx={{ color: '#64ffda', fontSize: 24 }} />
                                <Typography variant="h6" fontWeight="900" color="white" sx={{ textTransform: 'uppercase', letterSpacing: 1 }}>
                                    Upcoming
                                </Typography>
                            </Box>

                            <Box sx={{ p: 4 }}>
                                {loading ? (
                                    <Stack spacing={4}>
                                        <Skeleton variant="text" width="60%" />
                                        <Box display="flex" gap={2}>
                                            <Skeleton variant="rounded" width={56} height={56} />
                                            <Skeleton variant="circular" width={40} height={40} />
                                            <Skeleton variant="text" width="100%" />
                                        </Box>
                                    </Stack>
                                ) : (
                                    <Stack spacing={4} divider={<Divider />}>
                                        {timelineData.map((group, gIdx) => (
                                            <Box key={gIdx}>
                                                <Typography variant="overline" fontWeight="900" sx={{ color: '#0b1c34', display: 'block', mb: 2, letterSpacing: 1.5 }}>
                                                    {group.period}
                                                </Typography>
                                                <Stack spacing={3}>
                                                    {group.items.map(item => (
                                                        <Box key={item.id} sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
                                                            {/* Dark High-Contrast Date Marker */}
                                                            <Box sx={{ 
                                                                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                                                width: 56, height: 56, borderRadius: 3, backgroundColor: '#0b1c34', color: 'white',
                                                                boxShadow: '0 4px 10px rgba(11,28,52,0.3)' 
                                                            }}>
                                                                <Typography variant="caption" fontWeight="900" sx={{ color: '#4cdbba', lineHeight: 1 }}>{item.month}</Typography>
                                                                <Typography variant="h6" fontWeight="900" lineHeight={1.2}>{item.day}</Typography>
                                                            </Box>

                                                            {/* Circular Thumbnail with Fallback */}
                                                            <Avatar 
                                                                src={item.poster_path.startsWith('http') ? item.poster_path : `https://image.tmdb.org/t/p/w200${item.poster_path}`} 
                                                                alt={item.title}
                                                                sx={{ width: 44, height: 44, flexShrink: 0, border: '2px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}
                                                            >
                                                                {item.title.charAt(0)}
                                                            </Avatar>

                                                            {/* Title */}
                                                            <Typography variant="body1" fontWeight="800" color="#0b1c34" sx={{ lineHeight: 1.2, flexGrow: 1 }}>
                                                                {item.title}
                                                            </Typography>
                                                        </Box>
                                                    ))}
                                                </Stack>
                                            </Box>
                                        ))}
                                    </Stack>
                                )}
                            </Box>
                        </Paper>

                        {/* Ended Shows Widget */}
                        <Paper sx={{ p: 0, borderRadius: 4, boxShadow: '0 8px 30px rgba(0,0,0,0.06)', overflow: 'hidden', backgroundColor: '#fff' }}>
                            <Box sx={{ backgroundColor: '#0b1c34', p: 3, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                <Typography variant="h6" fontWeight="900" color="white" sx={{ textTransform: 'uppercase', letterSpacing: 1 }}>
                                    Recently Ended
                                </Typography>
                            </Box>

                            <Box sx={{ p: 4 }}>
                                <Stack spacing={4} divider={<Divider />}>
                                    {endedShowsData.map(show => (
                                        <Box key={show.id} sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
                                            {/* Rounded Square Thumbnail with Fallback */}
                                            <Avatar 
                                                variant="rounded"
                                                src={show.cover} 
                                                alt={show.title}
                                                sx={{ width: 48, height: 48, flexShrink: 0, borderRadius: 2, border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}
                                            >
                                                {show.title.charAt(0)}
                                            </Avatar>

                                            <Box sx={{ display: 'flex', flexDirection: 'column', flexGrow: 1, minWidth: 0 }}>
                                                <Typography variant="body1" fontWeight="800" color="#0b1c34" sx={{ lineHeight: 1.2, mb: 0.5 }} noWrap>
                                                    {show.title}
                                                </Typography>
                                                <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                                                    <Typography variant="caption" color="text.secondary" fontWeight="700">
                                                        Ended on {show.endDate}
                                                    </Typography>
                                                    <Chip 
                                                        label={show.status} 
                                                        size="small" 
                                                        sx={{ 
                                                            height: 18, fontSize: '0.65rem', fontWeight: '900', textTransform: 'uppercase',
                                                            backgroundColor: show.status === 'Concluded' ? 'rgba(76,219,186,0.1)' : 'rgba(239,68,68,0.1)',
                                                            color: show.status === 'Concluded' ? '#0b1c34' : 'error.main'
                                                        }} 
                                                    />
                                                </Box>
                                            </Box>
                                        </Box>
                                    ))}
                                </Stack>
                            </Box>
                        </Paper>
                    </Box>
                </Grid>
                
            </Grid>

            {/* Context Menu for Cards */}
            <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleMenuClose}
                onClick={handleMenuClose} 
                sx={{ '& .MuiPaper-root': { borderRadius: 3, minWidth: 160, boxShadow: '0 8px 30px rgba(0,0,0,0.1)' }, zIndex: 9999 }}
            >
                <MenuItem onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleToggleFavorite(); }}>
                    <ListItemIcon>
                        {selectedShow?.isFavorite ? <StarBorder fontSize="small" /> : <Star fontSize="small" color="warning" />}
                    </ListItemIcon>
                    <ListItemText>{selectedShow?.isFavorite ? "Unfavorite" : "Favorite"}</ListItemText>
                </MenuItem>
                <MenuItem onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleRemoveShow(); }} sx={{ color: 'error.main' }}>
                    <ListItemIcon>
                        <DeleteOutline fontSize="small" color="error" />
                    </ListItemIcon>
                    <ListItemText>Remove</ListItemText>
                </MenuItem>
            </Menu>
        </Box>
    );
}
