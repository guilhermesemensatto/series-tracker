import { Box, Typography, Card, CardContent, CardMedia, Grid2 as Grid, Chip, Skeleton, Button, LinearProgress, Stack, Paper, Divider } from "@mui/material";
import { useEffect, useState } from "react";
import { Shows } from "../../lib/api/agent";
import { toast } from "react-toastify";
import { Link } from "react-router";
import { CalendarMonthOutlined, WatchLaterOutlined } from "@mui/icons-material";

// Temp function to dynamically enhance TMDB results with simulated mock data 
// so the UI structure makes sense while the Backend gets wired later.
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

    useEffect(() => {
        Shows.dashboard().then(response => {
            // Apply mock augments
            const augmented = response.data.map((s: any, idx: number) => augmentShowData(s, idx));
            setShows(augmented);
        }).catch(err => {
            toast.error("Failed to load dashboard");
            console.error(err);
        }).finally(() => setLoading(false));
    }, []);

    // Mock data for the Agenda/Timeline widget
    const timelineData = [
        { period: "This Week", items: [
            { id: 1, month: "MAY", day: "12", title: "Rick and Morty - S07E01", poster_path: "/WGRQ8FpjkDTzivQJ43t94bOuY0.jpg" }
        ]},
        { period: "Next Week", items: [
            { id: 2, month: "MAY", day: "19", title: "The Boys - S04E01", poster_path: "/assets/placeholder.png" },
            { id: 3, month: "MAY", day: "21", title: "The Bear - S03E01", poster_path: "/assets/placeholder.png" }
        ]}
    ];

    return (
        <Box sx={{ p: { xs: 2, md: 6 }, minHeight: '100vh', backgroundColor: '#f4f5f7' }}>
            <Grid container spacing={5}>
                
                {/* LEFT COLUMN: 70% Width (Tracked Shows) */}
                <Grid size={{ xs: 12, md: 8 }}>
                    <Typography variant="h4" sx={{ color: '#0b1c34', mb: 3, fontWeight: '900', letterSpacing: '-0.5px' }}>
                        Continue Watching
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
                            <Button component={Link} to="/search" variant="contained" sx={{ mt: 2, backgroundColor: '#0b1c34', '&:hover': { backgroundColor: '#132f58' } }}>
                                Find Shows
                            </Button>
                        </Paper>
                    ) : (
                        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 3 }}>
                            {shows.map((show, idx) => {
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
                                        '&:hover .poster-img': { transform: 'scale(1.04)' }
                                    }}
                                >
                                    {/* 2:3 Image Container with Hover and YouTube Progress */}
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
                                                zIndex: 2,
                                                '& .MuiLinearProgress-bar': { backgroundColor: progressPct === 100 ? '#4cdbba' : '#007FFF' }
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
                    <Box sx={{ position: 'sticky', top: 24 }}>
                        <Paper sx={{ p: 0, borderRadius: 4, boxShadow: '0 8px 30px rgba(0,0,0,0.06)', overflow: 'hidden', backgroundColor: '#fff' }}>
                            <Box sx={{ backgroundColor: '#0b1c34', p: 3, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                <CalendarMonthOutlined sx={{ color: '#64ffda', fontSize: 24 }} />
                                <Typography variant="h6" fontWeight="bold" color="white">
                                    Upcoming Schedule
                                </Typography>
                            </Box>

                            <Box sx={{ p: 3 }}>
                                {loading ? (
                                    <Stack spacing={3}>
                                        <Skeleton variant="text" width="60%" />
                                        <Box display="flex" gap={2}>
                                            <Skeleton variant="rounded" width={40} height={50} />
                                            <Skeleton variant="circular" width={40} height={40} />
                                            <Skeleton variant="text" width="100%" />
                                        </Box>
                                    </Stack>
                                ) : (
                                    <Stack spacing={3} divider={<Divider />}>
                                        {timelineData.map((group, gIdx) => (
                                            <Box key={gIdx}>
                                                <Typography variant="overline" fontWeight="900" sx={{ color: '#888', display: 'block', mb: 2 }}>
                                                    {group.period}
                                                </Typography>
                                                <Stack spacing={2}>
                                                    {group.items.map(item => (
                                                        <Box key={item.id} sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                                                            {/* Date Block */}
                                                            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 40, p: 0.5, borderRadius: 1.5, backgroundColor: 'rgba(11,28,52,0.05)' }}>
                                                                <Typography variant="caption" fontWeight="bold" color="error">{item.month}</Typography>
                                                                <Typography variant="subtitle1" fontWeight="900" lineHeight={1}>{item.day}</Typography>
                                                            </Box>

                                                            {/* Thumbnail */}
                                                            <Box sx={{ width: 40, height: 40, borderRadius: '50%', overflow: 'hidden', flexShrink: 0 }}>
                                                                <img 
                                                                    src={item.poster_path.includes('/assets/') ? item.poster_path : `https://image.tmdb.org/t/p/w200${item.poster_path}`} 
                                                                    alt={item.title} 
                                                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                                                                />
                                                            </Box>

                                                            {/* Title */}
                                                            <Typography variant="body2" fontWeight="bold" color="#0b1c34">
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
                    </Box>
                </Grid>
                
            </Grid>
        </Box>
    );
}
