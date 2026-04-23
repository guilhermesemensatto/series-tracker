import { Box, TextField, Button, Typography, Grid2 as Grid, Card, CardContent, CardMedia } from "@mui/material";
import { useState } from "react";
import { Shows } from "../../lib/api/agent";
import { toast } from "react-toastify";

export default function SearchShows() {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const handleSearch = () => {
        if (!query) return;
        setLoading(true);
        Shows.search(query).then(res => {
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
        <Box sx={{ p: 4 }}>
            <Typography variant="h4" sx={{ mb: 2 }}>Search New Shows</Typography>
            <Box sx={{ display: 'flex', gap: 2, mb: 4 }}>
                <TextField 
                    fullWidth 
                    variant="outlined" 
                    placeholder="Rick and Morty..." 
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                />
                <Button variant="contained" color="primary" onClick={handleSearch} disabled={loading}>
                    Search
                </Button>
            </Box>

            <Grid container spacing={3}>
                {results.map((show, idx) => (
                    <Grid size={{ xs: 12, sm: 6, md:3 }} key={idx}>
                        <Card>
                            <CardMedia
                                component="img"
                                height="200"
                                image={show.poster_path ? `https://image.tmdb.org/t/p/w500${show.poster_path}` : '/assets/placeholder.png'}
                                alt={show.name}
                            />
                            <CardContent>
                                <Typography variant="h6" noWrap>{show.name}</Typography>
                                <Button fullWidth variant="outlined" sx={{ mt: 2 }} onClick={() => handleAdd(show.id)}>
                                    Track this Show
                                </Button>
                            </CardContent>
                        </Card>
                    </Grid>
                ))}
            </Grid>
        </Box>
    );
}
