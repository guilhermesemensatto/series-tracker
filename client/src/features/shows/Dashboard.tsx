import { Box, Typography, Card, CardContent, CardMedia, Grid2 as Grid, CircularProgress, Chip, Skeleton, Button } from "@mui/material";
import { useEffect, useState } from "react";
import { Shows } from "../../lib/api/agent";
import { toast } from "react-toastify";
import { Link } from "react-router";

export default function Dashboard() {
    const [shows, setShows] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Shows.dashboard().then(response => {
            setShows(response.data);
        }).catch(err => {
            toast.error("Failed to load dashboard");
            console.error(err);
        }).finally(() => setLoading(false));
    }, []);

    return (
        <Box sx={{ p: { xs: 2, md: 6 }, minHeight: '100vh', backgroundColor: '#f8f9fa' }}>
            <Typography variant="h3" sx={{ color: '#112240', mb: 4, fontWeight: '900', letterSpacing: '-0.5px' }}>
                Your Dashboard
            </Typography>

            {loading ? (
                <Grid container spacing={4}>
                    {[1, 2, 3].map(n => (
                        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={n}>
                            <Card sx={{ borderRadius: 4, boxShadow: '0 10px 30px -10px rgba(0,0,0,0.1)' }}>
                                <Skeleton variant="rectangular" sx={{ width: '100%', aspectRatio: '2/3', height: 'auto' }} />
                                <CardContent>
                                    <Skeleton width="80%" height={32} />
                                    <Skeleton width="100%" />
                                    <Skeleton width="60%" />
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            ) : shows.length === 0 ? (
                <Box sx={{ 
                    p: 6, 
                    background: 'white', 
                    boxShadow: '0 10px 30px -10px rgba(0,0,0,0.1)', 
                    borderRadius: 4,
                    textAlign: 'center',
                    maxWidth: 500,
                    margin: '0 auto',
                    mt: 8
                }}>
                    <Typography variant="h5" color="#112240" fontWeight="bold" gutterBottom>
                        Your Tracking List is Empty 🎬
                    </Typography>
                    <Typography variant="body1" color="text.secondary" mb={4}>
                        We can't remind you of new episodes if you don't track any shows! Start by searching your favorite TV series.
                    </Typography>
                    <Button component={Link} to="/search" variant="contained" size="large" sx={{ backgroundColor: '#0a192f', '&:hover': { backgroundColor: '#112240' } }}>
                        Search New Shows
                    </Button>
                </Box>
            ) : (
                <Grid container spacing={4}>
                    {shows.map((show, idx) => (
                        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={idx}>
                            <Card sx={{ 
                                background: 'white', 
                                boxShadow: '0 10px 30px -10px rgba(0,0,0,0.15)',
                                borderRadius: 4,
                                overflow: 'hidden',
                                transition: 'all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)',
                                '&:hover': { 
                                    transform: 'translateY(-10px)',
                                    boxShadow: '0 20px 40px -10px rgba(0,0,0,0.2)'
                                }
                            }}>
                                <CardMedia
                                    component="img"
                                    image={show.poster_path ? `https://image.tmdb.org/t/p/w500${show.poster_path}` : '/assets/placeholder.png'}
                                    alt={show.name}
                                    sx={{ 
                                        aspectRatio: '2/3', 
                                        objectFit: 'cover',
                                        width: '100%',
                                        display: 'block'
                                    }}
                                />
                                <CardContent sx={{ p: 3 }}>
                                    <Typography variant="h6" fontWeight="bold" color="#112240" gutterBottom noWrap title={show.name}>
                                        {show.name}
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: '#666', mb: 2, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                        {show.overview || "No description available."}
                                    </Typography>
                                    <Chip 
                                        label={`First Air: ${show.first_air_date ? new Date(show.first_air_date).getFullYear() : 'N/A'}`} 
                                        size="small"
                                        sx={{ background: '#e6f1ff', color: '#0056b3', fontWeight: 'bold' }} 
                                    />
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            )}
        </Box>
    );
}
