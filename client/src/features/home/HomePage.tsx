import { Box, Typography, Button, Container, Grid2 as Grid, Paper, Stack } from "@mui/material";
import { Link } from "react-router";
import { CheckCircleOutline, SearchOutlined, CalendarMonthOutlined, LiveTvOutlined } from "@mui/icons-material";

export default function HomePage() {
    return (
        <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#f8f9fa' }}>
            {/* Minimalist Top Header just for Landing */}
            <Box sx={{ py: 3, px: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#0a192f' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <LiveTvOutlined sx={{ color: '#64ffda', fontSize: 32 }} />
                    <Typography variant="h6" fontWeight="900" sx={{ color: 'white', letterSpacing: 1.5 }}>SERIES TRACKER</Typography>
                </Box>
                <Stack direction="row" spacing={3}>
                    <Button sx={{ color: 'white' }}>Features</Button>
                    <Button sx={{ color: '#64ffda' }}>Free Forever</Button>
                    <Button component={Link} to="/login" variant="outlined" sx={{ borderColor: '#64ffda', color: '#64ffda' }}>Sign In</Button>
                </Stack>
            </Box>

            {/* Hero Section */}
            <Container maxWidth="lg" sx={{ pt: 12, pb: 8, textAlign: 'center' }}>
                <Typography variant="h2" component="h1" fontWeight="900" color="#112240" gutterBottom sx={{ letterSpacing: '-1px' }}>
                    Never Miss an Episode Again. <br />
                    <span style={{ color: '#0056b3' }}>The Smartest Series Tracker.</span>
                </Typography>
                <Typography variant="h6" color="text.secondary" sx={{ mb: 6, maxWidth: 800, mx: 'auto', lineHeight: 1.6 }}>
                    Centralize your progress, discover new shows, and get personalized countdowns for every return. All in one beautifully designed place.
                </Typography>
                <Button component={Link} to="/register" variant="contained" size="large" sx={{ backgroundColor: '#0056b3', py: 2, px: 6, fontSize: '1.2rem', borderRadius: 8, '&:hover': { backgroundColor: '#003d82' } }}>
                    Get Started Free
                </Button>

                {/* Hero App Mockup */}
                <Box sx={{ mt: 10, position: 'relative', mx: 'auto', maxWidth: 800 }}>
                    <Paper elevation={24} sx={{ borderRadius: 4, overflow: 'hidden', p: 4, backgroundColor: 'white' }}>
                        <Grid container spacing={4} justifyContent="center">
                            <Grid size={{ xs: 6 }}>
                                <Box sx={{ position: 'relative' }}>
                                    <img src="https://image.tmdb.org/t/p/w500/cvhNj9eoRMBlSaG2JQ0xGcsOu08.jpg" alt="Rich and Morty" style={{ width: '100%', aspectRatio: '2/3', objectFit: 'cover', borderRadius: 8, boxShadow: '0 8px 30px rgba(0,0,0,0.15)' }} />
                                    <Paper elevation={8} sx={{ position: 'absolute', bottom: -20, right: -40, p: 2, borderRadius: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <CalendarMonthOutlined sx={{ color: '#e53935' }}/>
                                        <Typography variant="body2" fontWeight="bold">Season 9 Coming May 2026!</Typography>
                                    </Paper>
                                </Box>
                            </Grid>
                            <Grid size={{ xs: 6 }}>
                                <Box sx={{ position: 'relative', pt: 6 }}>
                                    <img src="https://image.tmdb.org/t/p/w500/Awa8K1o8sKiv9O1JbH7e68M9sB4.jpg" alt="Anime" style={{ width: '100%', aspectRatio: '2/3', objectFit: 'cover', borderRadius: 8, boxShadow: '0 8px 30px rgba(0,0,0,0.15)' }} />
                                    <Paper elevation={8} sx={{ position: 'absolute', top: 20, left: -40, p: 2, borderRadius: 3, backgroundColor: '#0a192f', color: 'white' }}>
                                        <Typography variant="body2" fontWeight="bold">Next Episode in 2 days</Typography>
                                    </Paper>
                                </Box>
                            </Grid>
                        </Grid>
                    </Paper>
                </Box>
            </Container>

            {/* Features Section */}
            <Box sx={{ backgroundColor: 'white', py: 12 }}>
                <Container maxWidth="lg">
                    <Grid container spacing={6}>
                        <Grid size={{ xs: 12, md: 4}}>
                            <Box sx={{ textAlign: 'center', p: 4, borderRadius: 4, transition: 'transform 0.3s', '&:hover': { transform: 'translateY(-10px)' }}}>
                                <CheckCircleOutline sx={{ fontSize: 60, color: '#0056b3', mb: 2 }} />
                                <Typography variant="h5" fontWeight="bold" gutterBottom color="#112240">Effortless Tracking</Typography>
                                <Typography color="text.secondary">Say goodbye to notes and memory lapses. Mark shows and episodes with a single click.</Typography>
                            </Box>
                        </Grid>
                        <Grid size={{ xs: 12, md: 4}}>
                            <Box sx={{ textAlign: 'center', p: 4, borderRadius: 4, transition: 'transform 0.3s', '&:hover': { transform: 'translateY(-10px)', boxShadow: '0 20px 40px rgba(0,0,0,0.05)' }}}>
                                <SearchOutlined sx={{ fontSize: 60, color: '#0056b3', mb: 2 }} />
                                <Typography variant="h5" fontWeight="bold" gutterBottom color="#112240">Smart Search</Typography>
                                <Typography color="text.secondary">Start typing and let our dynamic autocomplete fetch high-res posters from our global database instantly.</Typography>
                            </Box>
                        </Grid>
                        <Grid size={{ xs: 12, md: 4}}>
                            <Box sx={{ textAlign: 'center', p: 4, borderRadius: 4, transition: 'transform 0.3s', '&:hover': { transform: 'translateY(-10px)' }}}>
                                <CalendarMonthOutlined sx={{ fontSize: 60, color: '#0056b3', mb: 2 }} />
                                <Typography variant="h5" fontWeight="bold" gutterBottom color="#112240">Personalized Calendar</Typography>
                                <Typography color="text.secondary">Get a timeline of upcoming releases tailored perfectly only for the shows you track.</Typography>
                            </Box>
                        </Grid>
                    </Grid>
                </Container>
            </Box>

            {/* Final CTA & Footer */}
            <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
                <Box sx={{ backgroundColor: '#0a192f', py: 10, textAlign: 'center' }}>
                    <Typography variant="h3" color="white" fontWeight="900" gutterBottom mb={4}>
                        Ready to Master Your TV Schedule?
                    </Typography>
                    <Button component={Link} to="/register" variant="contained" size="large" sx={{ backgroundColor: '#64ffda', color: '#0a192f', fontWeight: 'bold', py: 2, px: 6, borderRadius: 8, '&:hover': { backgroundColor: '#4cdbba' } }}>
                        Sign Up Now for Free
                    </Button>
                </Box>
                <Box sx={{ backgroundColor: '#020c1b', py: 4, textAlign: 'center' }}>
                    <Typography variant="body2" color="rgba(255,255,255,0.5)">
                        © {new Date().getFullYear()} Series Tracker Concept. Designed for showcase. Data sourced from TMDB.
                    </Typography>
                </Box>
            </Box>
        </Box>
    );
}