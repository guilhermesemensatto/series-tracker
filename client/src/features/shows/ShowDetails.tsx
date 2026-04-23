import { Box, Typography, Grid2 as Grid, Paper, Chip, LinearProgress, Tabs, Tab, IconButton, Stack, Avatar, Button, Divider } from "@mui/material";
import { VisibilityOutlined, VisibilityOffOutlined, PlayArrow, InfoOutlined } from "@mui/icons-material";
import { useState } from "react";
import { useParams } from "react-router";

// --- MOCK DATA ---
const MOCK_SHOW = {
    id: 76479,
    name: "The Boys",
    overview: "A group of vigilantes known informally as \"The Boys\" set out to take down corrupt superheroes with no more than blue-collar grit and a willingness to fight dirty.",
    status: "Returning Series",
    network: "Amazon",
    runtime: "60m",
    genres: ["Sci-Fi & Fantasy", "Action & Adventure"],
    backdrop_path: "https://images.unsplash.com/photo-1549692520-acc6669e2f0c?q=80&w=1920&auto=format&fit=crop", 
    poster_path: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=500&auto=format&fit=crop",
    totalEpisodes: 32,
    watchState: {
        watchedCount: 22,
        upNext: { season: 3, episode: 7, title: "Here Comes a Candle to Light You to Bed" }
    },
    seasons: [
        {
            seasonNumber: 1,
            episodes: [
                { episodeNumber: 1, title: "The Name of the Game", airDate: "2019-07-25", watched: true },
                { episodeNumber: 2, title: "Cherry", airDate: "2019-07-25", watched: true },
                { episodeNumber: 3, title: "Get Some", airDate: "2019-07-25", watched: true },
            ]
        },
        {
            seasonNumber: 2,
            episodes: [
                { episodeNumber: 1, title: "The Big Ride", airDate: "2020-09-04", watched: true },
                { episodeNumber: 2, title: "Proper Preparation and Planning", airDate: "2020-09-04", watched: true },
            ]
        },
        {
            seasonNumber: 3,
            episodes: [
                { episodeNumber: 1, title: "Payback", airDate: "2022-06-02", watched: true },
                { episodeNumber: 2, title: "The Only Man In The Sky", airDate: "2022-06-02", watched: true },
                { episodeNumber: 3, title: "Barbary Coast", airDate: "2022-06-02", watched: true },
                { episodeNumber: 4, title: "Glorious Five Year Plan", airDate: "2022-06-09", watched: true },
                { episodeNumber: 5, title: "The Last Time to Look on This World of Lies", airDate: "2022-06-16", watched: true },
                { episodeNumber: 6, title: "Herogasm", airDate: "2022-06-23", watched: true },
                { episodeNumber: 7, title: "Here Comes a Candle to Light You to Bed", airDate: "2022-06-30", watched: false },
                { episodeNumber: 8, title: "The Instant White-Hot Wild", airDate: "2022-07-07", watched: false },
            ]
        }
    ],
    cast: [
        { name: "Karl Urban", role: "Billy Butcher", img: "https://image.tmdb.org/t/p/w200/nNn10FevqQvK2jWw8BohD3Ztoz.jpg" },
        { name: "Jack Quaid", role: "Hughie Campbell", img: "https://image.tmdb.org/t/p/w200/nNn10FevqQvK2jWw8BohD3Ztoz.jpg" },
        { name: "Antony Starr", role: "Homelander", img: "https://image.tmdb.org/t/p/w200/nNn10FevqQvK2jWw8BohD3Ztoz.jpg" }
    ],
    providers: [
        { name: "Amazon Prime", logo: "https://image.tmdb.org/t/p/w200/ifhbNuuVnlwYy5oXAob0385I0B.jpg" }
    ]
};

export default function ShowDetails() {
    const { id } = useParams();
    // Simulate finding the show. In a real app we'll fetch from API via ID.
    const show = MOCK_SHOW; 
    
    // Internal Mock State to allow UI toggle
    const [seasons, setSeasons] = useState(show.seasons);
    const [selectedSeasonTab, setSelectedSeasonTab] = useState(2); // Defaulting to season 3 (idx 2)
    const [watchedCount, setWatchedCount] = useState(show.watchState.watchedCount);

    const toggleWatchState = (sIdx: number, eIdx: number) => {
        const newSeasons = [...seasons];
        const isWatched = newSeasons[sIdx].episodes[eIdx].watched;
        newSeasons[sIdx].episodes[eIdx].watched = !isWatched;
        setSeasons(newSeasons);
        setWatchedCount(prev => isWatched ? prev - 1 : prev + 1);
    }

    const progressPct = Math.min(100, Math.round((watchedCount / show.totalEpisodes) * 100));

    return (
        <Box sx={{ minHeight: '100vh', backgroundColor: '#f4f5f7', pb: 10 }}>
            {/* 1. HERO BANNER */}
            <Box sx={{
                position: 'relative',
                width: '100%',
                minHeight: { xs: 500, md: 400 },
                display: 'flex',
                alignItems: 'center',
                backgroundImage: `url(${show.backdrop_path.startsWith('http') ? show.backdrop_path : `https://image.tmdb.org/t/p/original${show.backdrop_path}`})`,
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
                             <img src={show.poster_path.startsWith('http') ? show.poster_path : `https://image.tmdb.org/t/p/w500${show.poster_path}`} alt={show.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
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
                                    {watchedCount} of {show.totalEpisodes} ({progressPct}%)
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
            <Box sx={{ px: { xs: 2, md: 10 }, mt: -3, position: 'relative', zIndex: 10 }}>
                <Paper sx={{ p: 0, borderRadius: 4, boxShadow: '0 10px 40px rgba(0,0,0,0.1)', display: 'flex', overflow: 'hidden', alignItems: 'center' }}>
                    <Box sx={{ backgroundColor: '#0b1c34', p: 3, display: 'flex', flexDirection: 'column', minWidth: 200, justifyContent: 'center' }}>
                        <Typography variant="overline" color="#4cdbba" fontWeight="900" sx={{ lineHeight: 1, mb: 1 }}>Up Next</Typography>
                        <Typography variant="h6" color="white" fontWeight="900" sx={{ lineHeight: 1.2 }}>
                            S0{show.watchState.upNext.season}E0{show.watchState.upNext.episode}
                        </Typography>
                    </Box>
                    <Box sx={{ p: 3, flexGrow: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                        <Typography variant="h6" fontWeight="800" color="#0b1c34">
                            {show.watchState.upNext.title}
                        </Typography>
                        <Button 
                            variant="contained" 
                            startIcon={<PlayArrow />}
                            sx={{ backgroundColor: '#4cdbba', color: '#0b1c34', fontWeight: '900', px: 4, py: 1.5, borderRadius: 8, '&:hover': { backgroundColor: '#3ec0a3' } }}
                        >
                            Mark as Watched
                        </Button>
                    </Box>
                </Paper>
            </Box>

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
                                {seasons.map((s, idx) => (
                                    <Tab key={idx} label={`Season ${s.seasonNumber}`} />
                                ))}
                            </Tabs>
                        </Box>
                        
                        <Stack divider={<Divider />} sx={{ p: 0 }}>
                            {seasons[selectedSeasonTab].episodes.map((ep, eIdx) => (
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
                                        onClick={() => toggleWatchState(selectedSeasonTab, eIdx)}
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
                                    <Typography variant="caption" fontWeight="bold" color="text.secondary" textTransform="uppercase">Network</Typography>
                                    <Typography variant="body1" fontWeight="800" color="#0b1c34">{show.network}</Typography>
                                </Box>
                                <Box>
                                    <Typography variant="caption" fontWeight="bold" color="text.secondary" textTransform="uppercase">Genres</Typography>
                                    <Typography variant="body1" fontWeight="800" color="#0b1c34">{show.genres.join(', ')}</Typography>
                                </Box>
                            </Stack>
                        </Paper>

                        {/* Where to Watch */}
                        <Paper sx={{ p: 4, borderRadius: 4, boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
                            <Typography variant="h6" fontWeight="900" color="#0b1c34" mb={3}>
                                Where to Watch
                            </Typography>
                            <Box display="flex" gap={2}>
                                {show.providers.map((p, idx) => (
                                    <Box key={idx} sx={{ width: 56, height: 56, borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }}>
                                        <img src={p.logo} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    </Box>
                                ))}
                            </Box>
                        </Paper>

                        {/* Cast */}
                        <Paper sx={{ p: 4, borderRadius: 4, boxShadow: '0 4px 20px rgba(0,0,0,0.03)' }}>
                            <Typography variant="h6" fontWeight="900" color="#0b1c34" mb={3}>
                                Top Cast
                            </Typography>
                            <Stack spacing={3}>
                                {show.cast.map((c, idx) => (
                                    <Box key={idx} display="flex" alignItems="center" gap={2}>
                                        <Avatar src={'/assets/placeholder.png'} sx={{ width: 48, height: 48 }} />
                                        <Box>
                                            <Typography variant="body2" fontWeight="800" color="#0b1c34">{c.name}</Typography>
                                            <Typography variant="caption" fontWeight="600" color="text.secondary">{c.role}</Typography>
                                        </Box>
                                    </Box>
                                ))}
                            </Stack>
                        </Paper>

                    </Stack>
                </Grid>

            </Grid>
        </Box>
    );
}
