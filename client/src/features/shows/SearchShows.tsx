import { Box, TextField, Button, Typography, Grid2 as Grid, Card, CardContent, CardMedia, Autocomplete, Skeleton } from "@mui/material";
import { useState, useEffect } from "react";
import { Shows } from "../../lib/api/agent";
import { toast } from "react-toastify";
import { Search as SearchIcon } from "@mui/icons-material";

export default function SearchShows() {
    const [query, setQuery] = useState("");
    const [inputValue, setInputValue] = useState("");
    const [options, setOptions] = useState<any[]>([]);
    
    const [results, setResults] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);

    // Dynamic Autocomplete logic (debounced)
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (inputValue.length > 2) {
                Shows.search(inputValue).then(res => {
                    // Limit to top 5 for dropdown
                    setOptions(res.data.slice(0, 5));
                }).catch(err => console.error(err));
            } else {
                setOptions([]);
            }
        }, 500); // 500ms debounce
        return () => clearTimeout(timeoutId);
    }, [inputValue]);

    const handleSearchClick = () => {
        if (!query && !inputValue) return;
        const searchTerm = query || inputValue;
        
        setLoading(true);
        setHasSearched(true);
        Shows.search(searchTerm).then(res => {
            setResults(res.data);
        }).catch(err => {
            toast.error("Failed to search.");
            console.error(err);
        }).finally(() => setLoading(false));
    };

    const handleAdd = (id: number) => {
        Shows.add(id).then(() => {
            toast.success("Show added to your tracking!");
        }).catch(err => {
            if(err.response?.status === 400) {
               toast.error("You are already tracking this show");
            } else {
               toast.error("Error adding show");
            }
        });
    };

    return (
        <Box sx={{ p: { xs: 2, md: 6 }, backgroundColor: '#f8f9fa', minHeight: '100vh' }}>
            <Box sx={{ maxWidth: 900, mx: 'auto', mb: 6, textAlign: 'center' }}>
                <Typography variant="h3" sx={{ color: '#112240', mb: 2, fontWeight: '900', letterSpacing: '-0.5px' }}>
                    Discover Next Obsession
                </Typography>
                <Typography variant="body1" color="text.secondary" mb={4}>
                    Instantly search millions of shows. Start typing to see suggestions or hit search to view all results.
                </Typography>

                <Box sx={{ display: 'flex', gap: 2, mb: 4, height: 56 }}>
                    <Autocomplete
                        freeSolo
                        fullWidth
                        options={options}
                        getOptionLabel={(option) => typeof option === 'string' ? option : option.name}
                        onInputChange={(_, newInputValue) => setInputValue(newInputValue)}
                        onChange={(_, newValue) => {
                            if (typeof newValue !== 'string' && newValue != null) {
                                setQuery(newValue.name);
                                handleAdd(newValue.id); // Fast tracking option!
                            }
                        }}
                        renderOption={(props, option) => (
                            <Box component="li" {...props} sx={{ display: 'flex', gap: 2, alignItems: 'center', p: 1 }}>
                                <img
                                    loading="lazy"
                                    width="40"
                                    style={{ aspectRatio: '2/3', objectFit: 'cover', borderRadius: '4px' }}
                                    src={option.poster_path ? `https://image.tmdb.org/t/p/w200${option.poster_path}` : '/assets/placeholder.png'}
                                    alt={option.name}
                                />
                                <Box>
                                    <Typography variant="body1" fontWeight="bold">{option.name}</Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        {option.first_air_date ? new Date(option.first_air_date).getFullYear() : 'Unknown'}
                                    </Typography>
                                </Box>
                            </Box>
                        )}
                        renderInput={(params) => (
                            <TextField 
                                {...params} 
                                placeholder="Type a show name (e.g. Breaking Bad)" 
                                sx={{ 
                                    backgroundColor: 'white', 
                                    borderRadius: 1,
                                    '& fieldset': { borderRadius: 1 } 
                                }} 
                            />
                        )}
                    />
                    <Button 
                        variant="contained" 
                        color="primary" 
                        onClick={handleSearchClick} 
                        disabled={loading}
                        sx={{ px: 4, backgroundColor: '#0a192f', '&:hover': { backgroundColor: '#112240' } }}
                        startIcon={<SearchIcon />}
                    >
                        Search
                    </Button>
                </Box>
            </Box>

            {loading ? (
                <Grid container spacing={3}>
                    {[1, 2, 3, 4].map(n => (
                        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={n}>
                            <Card sx={{ borderRadius: 4 }}>
                                <Skeleton variant="rectangular" sx={{ width: '100%', aspectRatio: '2/3', height: 'auto' }} />
                                <CardContent>
                                    <Skeleton width="70%" height={24} sx={{ mb: 1 }} />
                                    <Skeleton width="100%" height={40} />
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            ) : hasSearched && results.length === 0 ? (
                <Box textAlign="center" mt={8}>
                    <Typography variant="h5" color="#112240" fontWeight="bold">Oops, nothing found! 🧐</Typography>
                    <Typography color="text.secondary">Try adjusting your search terms or verify the spelling.</Typography>
                </Box>
            ) : (
                <Grid container spacing={3}>
                    {results.map((show, idx) => (
                        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={idx}>
                            <Card sx={{ 
                                borderRadius: 4, 
                                display: 'flex', 
                                flexDirection: 'column', 
                                height: '100%',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                                '&:hover': { boxShadow: '0 8px 24px rgba(0,0,0,0.1)' }
                            }}>
                                <CardMedia
                                    component="img"
                                    image={show.poster_path ? `https://image.tmdb.org/t/p/w500${show.poster_path}` : '/assets/placeholder.png'}
                                    alt={show.name}
                                    sx={{ aspectRatio: '2/3', objectFit: 'cover', width: '100%' }}
                                />
                                <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                    <Box>
                                        <Typography variant="h6" fontWeight="bold" noWrap title={show.name} gutterBottom>
                                            {show.name}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary" display="block" mb={2}>
                                            Year: {show.first_air_date ? new Date(show.first_air_date).getFullYear() : 'N/A'}
                                        </Typography>
                                    </Box>
                                    <Button 
                                        fullWidth 
                                        variant="outlined" 
                                        onClick={() => handleAdd(show.id)}
                                        sx={{ 
                                            borderRadius: 2, 
                                            borderColor: '#0a192f', 
                                            color: '#0a192f',
                                            '&:hover': { background: '#0a192f', color: 'white' }
                                        }}
                                    >
                                        Track Series
                                    </Button>
                                </CardContent>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            )}
        </Box>
    );
}
