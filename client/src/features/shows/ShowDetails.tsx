import { Box, Typography, Grid2 as Grid, Paper, Chip, LinearProgress, Tabs, Tab, IconButton, Stack, Button, Divider } from "@mui/material";
import { VisibilityOutlined, VisibilityOffOutlined, PlayArrow, InfoOutlined } from "@mui/icons-material";
import { useState, useEffect } from "react";
import { useParams } from "react-router";
import { Shows } from "../../lib/api/agent";
import { toast } from "react-toastify";

export default function ShowDetails() {
    const { id } = useParams();
    
    const [show, setShow] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [selectedSeasonTab, setSelectedSeasonTab] = useState(0);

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

    const toggleWatchState = (episodeId: number) => {
        if (!show || !id) return;
        
        // Optimistically update UI
        const newShow = { ...show };
        
        for (const season of newShow.seasons) {
            const ep = season.episodes.find((e: any) => e.id === episodeId);
            if (ep) {
                ep.watched = !ep.watched;
                newShow.watchState.watchedCount += ep.watched ? 1 : -1;
                break;
            }
        }
        setShow(newShow);

        // Background sync
        Shows.checkIn(parseInt(id), episodeId).then(() => {
            loadShow(); // Refresh correct Up Next logic
        }).catch(() => {
            toast.error("Failed to sync progress");
            loadShow(); // Revert on failure
        });
    }

    if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#f4f5f7' }}><LinearProgress sx={{ width: '50%' }} /></Box>;
    if (!show) return <Box sx={{ p: 10, textAlign: 'center' }}><Typography variant="h5">Show not found.</Typography></Box>;

    const progressPct = show.totalEpisodes > 0 ? Math.min(100, Math.round((show.watchState.watchedCount / show.totalEpisodes) * 100)) : 0;

    return (
        <Box sx={{ minHeight: '100vh', backgroundColor: '#f4f5f7', pb: 10 }}>
            {/* 1. HERO BANNER */}
            <Box sx={{
                position: 'relative',
                width: '100%',
                minHeight: { xs: 500, md: 400 },
                display: 'flex',
                alignItems: 'center',
                backgroundImage: `url(${show.backdropPath ? (show.backdropPath.startsWith('http') ? show.backdropPath : `https://image.tmdb.org/t/p/original${show.backdropPath}`) : '/assets/placeholder.png'})`,
                backgroundSize: 'cover',
                backgroundPosition: 'top center'
            }}>
                {/* Gradient Masks */}
                <Box sx={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, background: 'linear-gradient(to right, rgba(11,28,52, 1) 15%, rgba(11,28,52, 0.6) 50%, rgba(11,28,52, 0) 100%)' }} />
                <Box sx={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, background: 'linear-gradient(to top, #0b1c34 0%, transparent 100%)' }} />
                
                {/* Foreground Container */}
                <Grid container spacing={4} sx={{ position: 'relative', zIndex: 2, px: { xs: 3, md: 10 }, pt: 6, pb: 4, width: '100%', alignItems: 'flex-end' }}>
                    {/* Poster */}
                    <Grid size={{ xs: 12, sm: 4, md: 3 }} sx={{ display: 'flex', justifyContent: { xs: 'center', sm: 'flex-start' } }}>
                        <Box sx={{ 
                            width: { xs: 160, md: 220 }, 
                            aspectRatio: '2/3', 
                            borderRadius: 4, 
                            boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
                            overflow: 'hidden'
                        }}>
                             <img src={show.posterPath ? (show.posterPath.startsWith('http') ? show.posterPath : `https://image.tmdb.org/t/p/w500${show.posterPath}`) : '/assets/placeholder.png'} alt={show.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        </Box>
                    </Grid>

                    {/* Meta Data */}
                    <Grid size={{ xs: 12, sm: 8, md: 9 }}>
                        <Typography variant="h2" fontWeight="900" color="white" sx={{ mb: 1, letterSpacing: '-1px', display: 'flex', alignItems: 'center', gap: 2 }}>
                            {show.name}
                        </Typography>
                        
                        <Stack direction="row" spacing={1} sx={{ mb: 3, flexWrap: 'wrap', gap: 1 }}>
                            <Chip label="2019" size="small" sx={{ color: 'white', backgroundColor: 'rgba(255,255,255,0.1)', fontWeight: 'bold' }} />
                            <Chip label={show.status} size="small" sx={{ color: '#0b1c34', backgroundColor: '#4cdbba', fontWeight: 'bold' }} />
                            <Chip label="TV-MA" size="small" sx={{ color: 'white', border: '1px solid rgba(255,255,255,0.4)', backgroundColor: 'transparent', fontWeight: 'bold' }} />
                            <Chip label={show.runtime} size="small" sx={{ color: 'white', backgroundColor: 'rgba(255,255,255,0.1)', fontWeight: 'bold' }} />
                        </Stack>

                        <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.7)', maxWidth: '800px', mb: 4, fontSize: '1.1rem', lineHeight: 1.6 }}>
                            {show.overview}
                        </Typography>

                        {/* Master Progress */}
                        <Box sx={{ maxWidth: 400 }}>
                            <Box display="flex" justifyContent="space-between" mb={1}>
                                <Typography variant="subtitle2" fontWeight="bold" color="#4cdbba">
                                    Overall Progress
                                </Typography>
                                <Typography variant="subtitle2" fontWeight="bold" color="white">
                                    {show.watchState.watchedCount} of {show.totalEpisodes} ({progressPct}%)
                                </Typography>
                            </Box>
                            <LinearProgress 
                                variant="determinate" 
                                value={progressPct} 
                                sx={{ 
                                    height: 10, 
                                    borderRadius: 5, 
                                    backgroundColor: 'rgba(255,255,255,0.1)',
                                    '& .MuiLinearProgress-bar': { backgroundColor: progressPct === 100 ? '#4cdbba' : '#4cdbba', borderRadius: 5 }
                                }} 
                            />
                        </Box>
                    </Grid>
                </Grid>
            </Box>

            {/* QUICK ACTION BANNER */}
            {show.watchState.upNext && (
                <Box sx={{ px: { xs: 2, md: 10 }, mt: -3, position: 'relative', zIndex: 10 }}>
                    <Paper sx={{ p: 0, borderRadius: 4, boxShadow: '0 10px 40px rgba(0,0,0,0.1)', display: 'flex', overflow: 'hidden', alignItems: 'center' }}>
                        <Box sx={{ backgroundColor: '#0b1c34', p: 3, display: 'flex', flexDirection: 'column', minWidth: 200, justifyContent: 'center' }}>
                            <Typography variant="overline" color="#4cdbba" fontWeight="900" sx={{ lineHeight: 1, mb: 1 }}>Up Next</Typography>
                            <Typography variant="h6" color="white" fontWeight="900" sx={{ lineHeight: 1.2 }}>
                                S{show.watchState.upNext.season.toString().padStart(2, '0')}E{show.watchState.upNext.episode.toString().padStart(2, '0')}
                            </Typography>
                        </Box>
                        <Box sx={{ p: 3, flexGrow: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                            <Typography variant="h6" fontWeight="800" color="#0b1c34">
                                {show.watchState.upNext.title}
                            </Typography>
                            <Button 
                                variant="contained" 
                                startIcon={<PlayArrow />}
                                onClick={() => toggleWatchState(show.watchState.upNext.id)}
                                sx={{ backgroundColor: '#4cdbba', color: '#0b1c34', fontWeight: '900', px: 4, py: 1.5, borderRadius: 8, '&:hover': { backgroundColor: '#3ec0a3' } }}
                            >
                                Mark as Watched
                            </Button>
                        </Box>
                    </Paper>
                </Box>
            )}

            {/* 2. TWO-COLUMN LAYOUT */}
            <Grid container spacing={5} sx={{ px: { xs: 2, md: 10 }, mt: 5 }}>
                
                {/* Left Column: Episodes */}
                <Grid size={{ xs: 12, md: 8 }}>
                    <Paper sx={{ borderRadius: 4, boxShadow: '0 4px 20px rgba(0,0,0,0.03)', overflow: 'hidden', backgroundColor: 'white' }}>
                        <Box sx={{ borderBottom: 1, borderColor: 'divider', px: 2, pt: 2 }}>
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
                        </Box>
                        
                        <Stack divider={<Divider />} sx={{ p: 0 }}>
                            {show.seasons && show.seasons[selectedSeasonTab]?.episodes.map((ep: any, eIdx: number) => (
                                <Box 
                                    key={eIdx} 
                                    sx={{ 
                                        display: 'flex', alignItems: 'center', p: 3, 
                                        opacity: ep.watched ? 0.6 : 1, transition: 'opacity 0.2s, background-color 0.2s',
                                        '&:hover': { backgroundColor: 'rgba(0,0,0,0.02)' }
                                    }}
                                >
                                    <Typography variant="h5" fontWeight="900" color="#e0e0e0" sx={{ width: 40, flexShrink: 0 }}>
                                        {ep.episodeNumber}
                                    </Typography>
                                    
                                    <Box sx={{ flexGrow: 1, pr: 2 }}>
                                        <Typography variant="body1" fontWeight="800" color="#0b1c34" sx={{ textDecoration: ep.watched ? 'line-through' : 'none' }}>
                                            {ep.title}
                                        </Typography>
                                        <Typography variant="caption" fontWeight="600" color="text.secondary">
                                            {ep.airDate}
                                        </Typography>
                                    </Box>

                                    <IconButton 
                                        onClick={() => toggleWatchState(ep.id)}
                                        sx={{ 
                                            color: ep.watched ? '#4cdbba' : '#cbd5e1', 
                                            border: '2px solid', 
                                            borderColor: ep.watched ? '#4cdbba' : '#cbd5e1',
                                            backgroundColor: ep.watched ? 'rgba(76, 219, 186, 0.1)' : 'transparent',
                                            '&:hover': { backgroundColor: 'rgba(76, 219, 186, 0.2)', borderColor: '#4cdbba', color: '#4cdbba' }
                                        }}
                                    >
                                        {ep.watched ? <VisibilityOutlined /> : <VisibilityOffOutlined />}
                                    </IconButton>
                                </Box>
                            ))}
                        </Stack>
                    </Paper>
                </Grid>

                {/* Right Column: Sidebar */}
                <Grid size={{ xs: 12, md: 4 }}>
                    <Stack spacing={4}>
                        {/* Info Section */}
                        <Paper sx={{ p: 4, borderRadius: 4, boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
                            <Typography variant="h6" fontWeight="900" color="#0b1c34" mb={3} display="flex" alignItems="center" gap={1}>
                                <InfoOutlined /> Show Info
                            </Typography>
                            
                            <Stack spacing={2}>
                                <Box>
                                    <Typography variant="caption" fontWeight="bold" color="text.secondary" textTransform="uppercase">Networks</Typography>
                                    <Typography variant="body1" fontWeight="800" color="#0b1c34">{show.networks || "Unknown"}</Typography>
                                </Box>
                                <Box>
                                    <Typography variant="caption" fontWeight="bold" color="text.secondary" textTransform="uppercase">Genres</Typography>
                                    <Typography variant="body1" fontWeight="800" color="#0b1c34">{show.genres || "N/A"}</Typography>
                                </Box>
                            </Stack>
                        </Paper>

                        {/* Providers and Cast hidden dynamically to preserve structural integrity for future syncing */}
                    </Stack>
                </Grid>

            </Grid>
        </Box>
    );
}
