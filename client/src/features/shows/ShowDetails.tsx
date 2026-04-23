import { Box, Typography, Grid2 as Grid, Paper, Chip, LinearProgress, Tabs, Tab, IconButton, Stack, Button, Divider, List, ListItem, ListItemButton, ListItemText, Skeleton, Container, Collapse } from "@mui/material";
import { VisibilityOutlined, Visibility, PlayArrow, CheckCircleOutline, InfoOutlined, ExpandMore, KeyboardArrowUp, Close } from "@mui/icons-material";
import { useState, useEffect } from "react";
import { useParams } from "react-router";
import { Shows } from "../../lib/api/agent";
import { toast } from "react-toastify";

const isFutureDate = (dateString?: string) => {
    if (!dateString || dateString === "Unknown") return true; // If no date, consider it unreleased
    const airDate = new Date(dateString);
    airDate.setHours(23, 59, 59, 999); // Allow checking in on the day of release
    return airDate.getTime() > new Date().getTime();
};

export default function ShowDetails() {
    const { id } = useParams();
    
    const [show, setShow] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [selectedSeasonTab, setSelectedSeasonTab] = useState(0);
    const [expandedEp, setExpandedEp] = useState<number | null>(null);
    const [focusedEpisode, setFocusedEpisode] = useState<any | null>(null);

    const loadShow = () => {
        if (!id) return;
        Shows.details(id).then(data => {
            setShow(data);
            
            if (data.watchState?.upNext) {
                const nextSeasonIdx = data.seasons.findIndex((s: any) => s.seasonNumber === data.watchState.upNext.season);
                if (nextSeasonIdx !== -1) setSelectedSeasonTab(nextSeasonIdx);
            } else if (data.seasons?.length > 0) {
                setSelectedSeasonTab(0);
            }
        }).catch(() => {
            toast.error("Failed to load show details");
        }).finally(() => setLoading(false));
    };

    useEffect(() => {
        loadShow();
    }, [id]);

    const handleToggleWatchState = (episodeId: number) => {
        if (!show || !id) return;
        
        // Optimistic UI Update
        const newShow = { ...show };
        let marked = false;

        for (const season of newShow.seasons) {
            const ep = season.episodes.find((e: any) => e.id === episodeId);
            if (ep) {
                ep.watched = !ep.watched;
                newShow.watchState.watchedCount += ep.watched ? 1 : -1;
                marked = true;
                break;
            }
        }
        
        if (marked) setShow(newShow);

        // API Call
        Shows.checkIn(parseInt(id), episodeId).then(() => {
            loadShow(); // Refresh for accurate 'Up Next'
        }).catch(() => {
            toast.error("Failed to sync progress");
            loadShow();
        });
    }

    const handleMarkSeasonWatched = () => {
        if (!show || !id) return;
        
        const currentSeason = show.seasons[selectedSeasonTab];
        if (!currentSeason) return;

        // Optimistic Update
        const newShow = { ...show };
        let newWatches = 0;
        const targetSeason = newShow.seasons[selectedSeasonTab];
        
        targetSeason.episodes.forEach((ep: any) => {
            if (!ep.watched) {
                ep.watched = true;
                newWatches++;
            }
        });

        if (newWatches > 0) {
            newShow.watchState.watchedCount += newWatches;
            setShow(newShow);

            // API Call
            Shows.checkInSeason(parseInt(id), targetSeason.seasonNumber).then(() => {
                toast.success(`Season ${targetSeason.seasonNumber} marked as watched!`);
                loadShow();
            }).catch(() => {
                toast.error("Failed to mark season as watched");
                loadShow();
            });
        } else {
            toast.info("All episodes in this season are already watched.");
        }
    }

    if (loading) {
        return (
            <Box sx={{ minHeight: '100vh', backgroundColor: '#f4f5f7' }}>
                <Skeleton variant="rectangular" width="100%" height={500} />
                <Container maxWidth="xl" sx={{ mt: -10, px: { xs: 2, md: 6 } }}>
                    <Grid container spacing={4}>
                        <Grid size={{ xs: 12, md: 8 }}>
                            <Skeleton variant="rounded" height={600} />
                        </Grid>
                        <Grid size={{ xs: 12, md: 4 }}>
                            <Skeleton variant="rounded" height={300} />
                        </Grid>
                    </Grid>
                </Container>
            </Box>
        );
    }

    if (!show) return <Box sx={{ p: 10, textAlign: 'center' }}><Typography variant="h5">Show not found.</Typography></Box>;

    const progressPct = show.totalEpisodes > 0 ? Math.min(100, Math.round((show.watchState.watchedCount / show.totalEpisodes) * 100)) : 0;
    const bgImage = show.backdropPath ? (show.backdropPath.startsWith('http') ? show.backdropPath : `https://image.tmdb.org/t/p/original${show.backdropPath}`) : '/assets/placeholder.png';
    const posterImage = show.posterPath ? (show.posterPath.startsWith('http') ? show.posterPath : `https://image.tmdb.org/t/p/w500${show.posterPath}`) : '/assets/placeholder.png';

    const currentSeason = show.seasons && show.seasons[selectedSeasonTab];
    const isCurrentSeasonFuture = currentSeason?.episodes.length > 0 && currentSeason.episodes.every((ep: any) => isFutureDate(ep.airDate));
    
    const activeCardEp = focusedEpisode || show.watchState?.upNext;
    const isActiveEpFuture = activeCardEp && isFutureDate(activeCardEp.airDate);

    return (
        <Box sx={{ minHeight: '100vh', backgroundColor: '#f4f5f7', pb: 10 }}>
            {/* 1. HERO BANNER */}
            <Box sx={{
                position: 'relative',
                width: '100%',
                minHeight: { xs: 500, md: 450 },
                display: 'flex',
                alignItems: 'center',
                backgroundImage: `url(${bgImage})`,
                backgroundSize: 'cover',
                backgroundPosition: 'top center'
            }}>
                {/* Gradient Masks for Contrast */}
                <Box sx={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, background: 'linear-gradient(to top, rgba(11,28,52, 1) 0%, rgba(11,28,52, 0.4) 60%, transparent 100%)' }} />
                
                {/* Foreground Container */}
                <Box sx={{ position: 'relative', zIndex: 2, px: { xs: 3, md: 10 }, pt: 8, pb: 6, width: '100%' }}>
                    <Grid container spacing={5} alignItems="flex-end">
                        {/* Poster */}
                        <Grid size={{ xs: 12, sm: 4, md: 3 }} sx={{ display: 'flex', justifyContent: { xs: 'center', sm: 'flex-start' } }}>
                            <Paper elevation={4} sx={{ 
                                width: { xs: 160, md: 240 }, 
                                aspectRatio: '2/3', 
                                borderRadius: 4, 
                                overflow: 'hidden'
                            }}>
                                 <img src={posterImage} alt={show.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            </Paper>
                        </Grid>

                        {/* Meta Data */}
                        <Grid size={{ xs: 12, sm: 8, md: 9 }}>
                            <Typography variant="h2" fontWeight="900" color="white" sx={{ mb: 1, letterSpacing: '-1px' }}>
                                {show.name}
                            </Typography>
                            
                            <Stack direction="row" spacing={1} sx={{ mb: 3, flexWrap: 'wrap', gap: 1 }}>
                                <Chip label={show.status} size="small" sx={{ color: '#0b1c34', backgroundColor: '#4cdbba', fontWeight: 'bold' }} />
                                {show.runTime && show.runTime !== "m" && (
                                    <Chip label={show.runTime} size="small" sx={{ color: 'white', backgroundColor: 'rgba(255,255,255,0.1)', fontWeight: 'bold' }} />
                                )}
                            </Stack>

                            <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.85)', maxWidth: '800px', mb: 4, fontSize: '1.1rem', lineHeight: 1.6 }}>
                                {show.overview}
                            </Typography>

                            {/* Master Progress */}
                            <Box sx={{ maxWidth: 500 }}>
                                <Box display="flex" justifyContent="space-between" mb={1}>
                                    <Typography variant="subtitle2" fontWeight="bold" color="#4cdbba" textTransform="uppercase">
                                        Overall Progress
                                    </Typography>
                                    <Typography variant="subtitle2" fontWeight="bold" color="white">
                                        {show.watchState.watchedCount} / {show.totalEpisodes} ({progressPct}%)
                                    </Typography>
                                </Box>
                                <LinearProgress 
                                    variant="determinate" 
                                    value={progressPct} 
                                    sx={{ 
                                        height: 8, 
                                        borderRadius: 4, 
                                        backgroundColor: 'rgba(255,255,255,0.2)',
                                        '& .MuiLinearProgress-bar': { backgroundColor: '#4cdbba', borderRadius: 4 }
                                    }} 
                                />
                            </Box>
                        </Grid>
                    </Grid>
                </Box>
            </Box>

            {/* 2. DYNAMIC HERO CARD (UP NEXT / FOCUSED EPISODE) */}
            {activeCardEp && (progressPct < 100 || focusedEpisode) && (
                <Box sx={{ px: { xs: 2, md: 10 }, mt: -4, position: 'relative', zIndex: 10 }}>
                    <Paper elevation={2} sx={{ p: 0, borderRadius: 4, display: 'flex', overflow: 'hidden', alignItems: 'center', backgroundColor: 'white', position: 'relative' }}>
                        
                        {focusedEpisode && (
                            <IconButton 
                                size="small"
                                onClick={() => {
                                    setFocusedEpisode(null);
                                    setExpandedEp(null);
                                }}
                                sx={{ position: 'absolute', top: 8, right: 8, color: 'text.secondary', backgroundColor: 'rgba(0,0,0,0.05)', '&:hover': { backgroundColor: 'rgba(0,0,0,0.1)' } }}
                            >
                                <Close fontSize="small" />
                            </IconButton>
                        )}

                        <Box sx={{ backgroundColor: focusedEpisode ? '#4cdbba' : '#0b1c34', p: 3, display: 'flex', flexDirection: 'column', minWidth: 180, justifyContent: 'center', transition: 'background-color 0.3s' }}>
                            <Typography variant="overline" color={focusedEpisode ? '#0b1c34' : '#4cdbba'} fontWeight="900" sx={{ lineHeight: 1, mb: 1 }}>
                                {focusedEpisode ? 'SELECIONADO' : 'UP NEXT'}
                            </Typography>
                            <Typography variant="h6" color={focusedEpisode ? '#0b1c34' : 'white'} fontWeight="900" sx={{ lineHeight: 1.2 }}>
                                S{activeCardEp.season.toString().padStart(2, '0')}E{activeCardEp.episode.toString().padStart(2, '0')}
                            </Typography>
                        </Box>

                        <Box sx={{ p: 3, flexGrow: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                            <Box display="flex" alignItems="center" gap={2}>
                                {activeCardEp.stillPath && activeCardEp.stillPath !== "Unknown" && (
                                    <Box sx={{ 
                                        width: 120, aspectRatio: '16/9', borderRadius: 2, overflow: 'hidden', flexShrink: 0,
                                        boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
                                    }}>
                                        <img src={activeCardEp.stillPath.startsWith('http') ? activeCardEp.stillPath : `https://image.tmdb.org/t/p/w200${activeCardEp.stillPath}`} alt={activeCardEp.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    </Box>
                                )}
                                <Typography variant="h6" fontWeight="800" color="#0b1c34">
                                    {activeCardEp.title || "TBA"}
                                </Typography>
                            </Box>

                            <Button 
                                variant="contained" 
                                disabled={isActiveEpFuture}
                                startIcon={isActiveEpFuture ? null : (focusedEpisode && focusedEpisode.watched ? <CheckCircleOutline /> : <PlayArrow />)}
                                onClick={() => {
                                    if (!isActiveEpFuture) {
                                        handleToggleWatchState(activeCardEp.id);
                                        // Update local focused state if toggled from the card
                                        if (focusedEpisode) {
                                            setFocusedEpisode({ ...focusedEpisode, watched: !focusedEpisode.watched });
                                        }
                                    }
                                }}
                                sx={{ 
                                    backgroundColor: isActiveEpFuture ? '#cbd5e1' : '#4cdbba', 
                                    color: isActiveEpFuture ? '#64748b' : '#0b1c34', 
                                    fontWeight: '900', px: 4, py: 1.5, borderRadius: 8, 
                                    '&:hover': { backgroundColor: isActiveEpFuture ? '#cbd5e1' : '#3ec0a3' } 
                                }}
                            >
                                {isActiveEpFuture 
                                    ? `PREMIERES ON ${activeCardEp.airDate !== "Unknown" ? new Intl.DateTimeFormat('en-US').format(new Date(activeCardEp.airDate)) : "TBA"}` 
                                    : (focusedEpisode && focusedEpisode.watched ? "UNMARK AS WATCHED" : "Mark as Watched")}
                            </Button>
                        </Box>
                    </Paper>
                </Box>
            )}

            {/* 3. TWO-COLUMN CONTENT AREA */}
            <Grid container spacing={4} sx={{ px: { xs: 2, md: 10 }, mt: 5 }}>
                
                {/* Left Column: Episodes Panel */}
                <Grid size={{ xs: 12, md: 8 }}>
                    <Paper elevation={1} sx={{ borderRadius: 4, overflow: 'hidden', backgroundColor: 'white', p: 3 }}>
                        
                        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ borderBottom: 1, borderColor: 'divider', pb: 1, mb: 2, flexWrap: 'wrap', gap: 2 }}>
                            <Tabs 
                                value={selectedSeasonTab} 
                                onChange={(_, newValue) => setSelectedSeasonTab(newValue)} 
                                variant="scrollable"
                                scrollButtons="auto"
                                sx={{ '& .MuiTab-root': { fontWeight: '800', textTransform: 'none', fontSize: '1rem', color: '#7a869a' }, '& .Mui-selected': { color: '#0b1c34' }, '& .MuiTabs-indicator': { backgroundColor: '#0b1c34', height: 3, borderRadius: '3px 3px 0 0' } }}
                            >
                                {show.seasons && show.seasons.map((s: any, idx: number) => (
                                    <Tab key={idx} label={`Season ${s.seasonNumber}`} />
                                ))}
                            </Tabs>

                            {currentSeason && (
                                <Stack direction="row" alignItems="center" spacing={2}>
                                    {isCurrentSeasonFuture && <Chip size="small" label="Unreleased" color="default" />}
                                    <Button 
                                        variant="outlined" 
                                        size="small" 
                                        disabled={isCurrentSeasonFuture}
                                        startIcon={<CheckCircleOutline />}
                                        onClick={handleMarkSeasonWatched}
                                        sx={{ color: isCurrentSeasonFuture ? undefined : '#0b1c34', borderColor: isCurrentSeasonFuture ? undefined : '#0b1c34', borderRadius: 8, fontWeight: 'bold', '&:hover': { backgroundColor: 'rgba(11,28,52,0.05)' } }}
                                    >
                                        Mark Season {currentSeason.seasonNumber} as Watched
                                    </Button>
                                </Stack>
                            )}
                        </Stack>
                        
                        <List disablePadding>
                            {currentSeason?.episodes.map((ep: any, eIdx: number) => {
                                const isFuture = isFutureDate(ep.airDate);
                                const isExpanded = expandedEp === ep.id;
                                return (
                                <Box key={eIdx}>
                                    <ListItem disablePadding>
                                        <ListItemButton 
                                            onClick={() => {
                                                const isNowExpanded = !isExpanded;
                                                setExpandedEp(isNowExpanded ? ep.id : null);
                                                setFocusedEpisode(isNowExpanded ? { ...ep, season: currentSeason.seasonNumber, episode: ep.episodeNumber } : null);
                                            }}
                                            sx={{ 
                                                px: 2, py: 2, 
                                                opacity: ep.watched ? 0.6 : (isFuture ? 0.6 : 1), 
                                                transition: 'all 0.2s',
                                                backgroundColor: isExpanded ? 'rgba(0,0,0,0.02)' : 'transparent',
                                                '&:hover': { backgroundColor: 'rgba(0,0,0,0.04)' }
                                            }}
                                        >
                                            <Typography variant="h6" fontWeight="900" color="text.secondary" sx={{ width: 40, flexShrink: 0 }}>
                                                {ep.episodeNumber}
                                            </Typography>
                                            <ListItemText 
                                                primary={
                                                    <Box component="span" display="flex" alignItems="center" gap={1}>
                                                        {ep.title || `Episode ${ep.episodeNumber}`}
                                                        {isFuture && <Chip component="span" size="small" label="Coming Soon" sx={{ height: 20, fontSize: '0.7rem', backgroundColor: '#e0f2fe', color: '#0284c7', fontWeight: 'bold' }} />}
                                                    </Box>
                                                }
                                                secondary={ep.airDate !== "Unknown" ? ep.airDate : "TBA"}
                                                slotProps={{
                                                    primary: { variant: 'body1', fontWeight: '800', color: '#0b1c34', sx: { textDecoration: ep.watched ? 'line-through' : 'none', mb: 0.5 } },
                                                    secondary: { variant: 'caption', fontWeight: '600', color: 'text.secondary' }
                                                }}
                                                sx={{ pr: 2 }}
                                            />

                                            <Stack direction="row" alignItems="center" spacing={1}>
                                                <IconButton 
                                                    disabled={isFuture}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        if (!isFuture) handleToggleWatchState(ep.id);
                                                    }}
                                                    sx={{ 
                                                        color: ep.watched ? '#4cdbba' : '#cbd5e1', 
                                                        border: '2px solid', 
                                                        borderColor: ep.watched ? '#4cdbba' : '#cbd5e1',
                                                        backgroundColor: ep.watched ? 'rgba(76, 219, 186, 0.1)' : 'transparent',
                                                        '&:hover': { backgroundColor: isFuture ? 'transparent' : 'rgba(76, 219, 186, 0.2)', borderColor: isFuture ? '#cbd5e1' : '#4cdbba', color: isFuture ? '#cbd5e1' : '#4cdbba' }
                                                    }}
                                                >
                                                    {ep.watched ? <Visibility /> : <VisibilityOutlined />}
                                                </IconButton>

                                                {isExpanded ? <KeyboardArrowUp color="action" /> : <ExpandMore color="action" />}
                                            </Stack>
                                        </ListItemButton>
                                    </ListItem>

                                    <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                                        <Box sx={{ p: 3, pl: { xs: 3, sm: 9 }, backgroundColor: 'rgba(0,0,0,0.01)' }}>
                                            <Grid container spacing={3}>
                                                <Grid size={{ xs: 12, sm: 4, md: 3 }}>
                                                    <Box sx={{ 
                                                        width: '100%', 
                                                        aspectRatio: '16/9', 
                                                        backgroundColor: '#e2e8f0', 
                                                        borderRadius: 2, 
                                                        overflow: 'hidden',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
                                                    }}>
                                                        {ep.stillPath && ep.stillPath !== "Unknown" ? (
                                                            <img 
                                                                src={ep.stillPath.startsWith('http') ? ep.stillPath : `https://image.tmdb.org/t/p/w500${ep.stillPath}`} 
                                                                alt={ep.title} 
                                                                style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                                                            />
                                                        ) : (
                                                            <PlayArrow sx={{ color: '#94a3b8', fontSize: 40 }} />
                                                        )}
                                                    </Box>
                                                </Grid>
                                                <Grid size={{ xs: 12, sm: 8, md: 9 }}>
                                                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6, mb: 2 }}>
                                                        {ep.overview && ep.overview !== "Unknown" ? ep.overview : "No overview available for this episode."}
                                                    </Typography>
                                                    
                                                    {ep.runtime > 0 && (
                                                        <Chip 
                                                            size="small" 
                                                            label={`${ep.runtime} min`} 
                                                            sx={{ fontWeight: 'bold', backgroundColor: 'rgba(11,28,52,0.05)' }} 
                                                        />
                                                    )}
                                                </Grid>
                                            </Grid>
                                        </Box>
                                    </Collapse>

                                    {eIdx < currentSeason.episodes.length - 1 && <Divider component="li" />}
                                </Box>
                            )})}
                        </List>
                    </Paper>
                </Grid>

                {/* Right Column: Metadata Sidebar */}
                <Grid size={{ xs: 12, md: 4 }}>
                    <Stack spacing={3}>
                        <Paper elevation={1} sx={{ p: 4, borderRadius: 4 }}>
                            <Typography variant="h6" fontWeight="900" color="#0b1c34" mb={3} display="flex" alignItems="center" gap={1}>
                                <InfoOutlined /> Show Info
                            </Typography>
                            
                            <Stack spacing={3}>
                                <Box>
                                    <Typography variant="caption" fontWeight="bold" color="text.secondary" textTransform="uppercase" display="block" mb={1}>
                                        Networks
                                    </Typography>
                                    <Stack direction="row" flexWrap="wrap" gap={1}>
                                        {show.networks ? show.networks.split(', ').map((net: string, i: number) => (
                                            <Chip key={i} label={net} variant="outlined" size="small" sx={{ fontWeight: 'bold' }} />
                                        )) : <Typography variant="body2" color="text.secondary">Unknown</Typography>}
                                    </Stack>
                                </Box>
                                
                                <Box>
                                    <Typography variant="caption" fontWeight="bold" color="text.secondary" textTransform="uppercase" display="block" mb={1}>
                                        Genres
                                    </Typography>
                                    <Stack direction="row" flexWrap="wrap" gap={1}>
                                        {show.genres ? show.genres.split(', ').map((genre: string, i: number) => (
                                            <Chip key={i} label={genre} size="small" sx={{ backgroundColor: 'rgba(11,28,52,0.06)', color: '#0b1c34', fontWeight: 'bold' }} />
                                        )) : <Typography variant="body2" color="text.secondary">N/A</Typography>}
                                    </Stack>
                                </Box>
                            </Stack>
                        </Paper>
                    </Stack>
                </Grid>

            </Grid>
        </Box>
    );
}
