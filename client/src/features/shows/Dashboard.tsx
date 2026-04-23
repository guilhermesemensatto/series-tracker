import { Box, Typography, Card, CardContent, CardMedia, Grid2 as Grid, CircularProgress, Chip } from "@mui/material";
import { useEffect, useState } from "react";
import { Shows } from "../../lib/api/agent";
import { toast } from "react-toastify";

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

    if (loading) return <CircularProgress sx={{ display: 'block', m: '50px auto' }} />;

    return (
        <Box sx={{ p: 4, minHeight: '100vh', background: 'linear-gradient(to right bottom, #1e1e1e, #121212)' }}>
            <Typography variant="h3" sx={{ color: 'white', mb: 4, fontWeight: 'bold' }}>
                Up Next 📺
            </Typography>

            {shows.length === 0 ? (
                <Box sx={{ p: 4, background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(10px)', borderRadius: 2 }}>
                    <Typography variant="h6" color="white" textAlign="center">
                        Você ainda não segue nenhuma série. Clique em Adicionar Série para começar!
                    </Typography>
                </Box>
            ) : (
                <Grid container spacing={4}>
                    {shows.map((show, idx) => (
                        <Grid size={{ xs: 12, sm: 6, md: 4 }} key={idx}>
                            <Card sx={{ 
                                background: 'rgba(255,255,255,0.08)', 
                                backdropFilter: 'blur(12px)',
                                borderRadius: 3,
                                color: 'white',
                                transition: 'transform 0.2s',
                                '&:hover': { transform: 'translateY(-5px)' }
                            }}>
                                <CardMedia
                                    component="img"
                                    height="300"
                                    image={show.poster_path ? `https://image.tmdb.org/t/p/w500${show.poster_path}` : '/assets/placeholder.png'}
                                    alt={show.name}
                                />
                                <CardContent>
                                    <Typography variant="h5" fontWeight="bold" gutterBottom>{show.name}</Typography>
                                    <Typography variant="body2" sx={{ color: '#ccc', mb: 2, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                        {show.overview}
                                    </Typography>
                                    <Chip label={`First Air: ${show.first_air_date}`} sx={{ background: 'rgba(255,255,255,0.2)', color: 'white' }} />
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            )}
        </Box>
    );
}
