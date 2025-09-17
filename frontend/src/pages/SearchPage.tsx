import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, Filter } from 'lucide-react';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { netflixApiService, Movie, Series } from '@/lib/netflixApiService';
import { useToast } from '@/hooks/use-toast';

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [localQuery, setLocalQuery] = useState(searchParams.get('q') || '');
  const [filters, setFilters] = useState({
    type: searchParams.get('type') || '',
    genre: searchParams.get('genre') || '',
    year: searchParams.get('year') || '',
    rating: searchParams.get('rating') || '',
  });

  const query = searchParams.get('q') || '';
  
  // State management
  const [searchResults, setSearchResults] = useState<(Movie | Series)[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Search function
  const performSearch = async (searchQuery: string, searchFilters = filters) => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const searchParams = {
        limit: 20,
        ...(searchFilters.genre && { genre: searchFilters.genre }),
        ...(searchFilters.year && { year: parseInt(searchFilters.year) }),
        ...(searchFilters.rating && { ageRating: searchFilters.rating }),
      };

      let results: (Movie | Series)[] = [];

      if (searchFilters.type === 'MOVIE' || searchFilters.type === '') {
        try {
          const movieResponse = await netflixApiService.movies.search(searchQuery, searchParams);
          if (movieResponse.data?.success) {
            results = [...results, ...movieResponse.data.data];
          }
        } catch (err) {
          console.error('Movie search error:', err);
        }
      }

      if (searchFilters.type === 'TV_SHOW' || searchFilters.type === '') {
        try {
          const seriesResponse = await netflixApiService.series.search(searchQuery, searchParams);
          if (seriesResponse.data?.success) {
            results = [...results, ...seriesResponse.data.data];
          }
        } catch (err) {
          console.error('Series search error:', err);
        }
      }

      setSearchResults(results);
    } catch (err: any) {
      console.error('Search error:', err);
      setError('Failed to search content');
      toast({
        title: "Search Error",
        description: "Failed to search content. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setLocalQuery(query);
    if (query) {
      performSearch(query, filters);
    } else {
      setSearchResults([]);
    }
  }, [query]);

  const handleSearch = () => {
    if (localQuery.trim()) {
      const newParams = new URLSearchParams();
      newParams.set('q', localQuery);
      
      Object.entries(filters).forEach(([key, value]) => {
        if (value) {
          newParams.set(key, value);
        }
      });
      
      setSearchParams(newParams);
    }
  };

  const handleFilterChange = (key: string, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    
    if (query) {
      const newParams = new URLSearchParams();
      newParams.set('q', query);
      
      Object.entries(newFilters).forEach(([filterKey, filterValue]) => {
        if (filterValue) {
          newParams.set(filterKey, filterValue);
        }
      });
      
      setSearchParams(newParams);
      // Trigger new search with updated filters
      performSearch(query, newFilters);
    }
  };

  const handleContentClick = (contentId: string) => {
    navigate(`/show/${contentId}`);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <div className="min-h-screen gradient-background">
      <Header showSearch={false} />
      <div className="container mx-auto px-4 pt-24 pb-12">
        {/* Search Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-4">Search</h1>
          
          {/* Search Input */}
          <div className="flex gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search movies, TV shows, actors..."
                value={localQuery}
                onChange={(e) => setLocalQuery(e.target.value)}
                onKeyPress={handleKeyPress}
                className="pl-10"
              />
            </div>
            <Button onClick={handleSearch} disabled={!localQuery.trim()}>
              <Search className="mr-2 h-4 w-4" />
              Search
            </Button>
          </div>

          {/* Filters */}
          <div className="flex gap-4 flex-wrap">
            <Select value={filters.type} onValueChange={(value) => handleFilterChange('type', value)}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Content Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Types</SelectItem>
                <SelectItem value="MOVIE">Movies</SelectItem>
                <SelectItem value="TV_SHOW">TV Shows</SelectItem>
                <SelectItem value="DOCUMENTARY">Documentaries</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.genre} onValueChange={(value) => handleFilterChange('genre', value)}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Genre" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Genres</SelectItem>
                <SelectItem value="Action">Action</SelectItem>
                <SelectItem value="Drama">Drama</SelectItem>
                <SelectItem value="Comedy">Comedy</SelectItem>
                <SelectItem value="Horror">Horror</SelectItem>
                <SelectItem value="Sci-Fi">Sci-Fi</SelectItem>
                <SelectItem value="Romance">Romance</SelectItem>
                <SelectItem value="Thriller">Thriller</SelectItem>
                <SelectItem value="Animation">Animation</SelectItem>
                <SelectItem value="Adventure">Adventure</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.year} onValueChange={(value) => handleFilterChange('year', value)}>
              <SelectTrigger className="w-[120px]">
                <SelectValue placeholder="Year" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Any Year</SelectItem>
                {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i).map(year => (
                  <SelectItem key={year} value={year.toString()}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filters.rating} onValueChange={(value) => handleFilterChange('rating', value)}>
              <SelectTrigger className="w-[130px]">
                <SelectValue placeholder="Rating" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Any Rating</SelectItem>
                <SelectItem value="GENERAL">General</SelectItem>
                <SelectItem value="PARENTAL">PG</SelectItem>
                <SelectItem value="PARENTAL_13">PG-13</SelectItem>
                <SelectItem value="RESTRICTED">R</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Search Results */}
        {query && (
          <div>
            <h2 className="text-xl font-semibold mb-4">
              Search results for "{query}"
              {Object.values(filters).some(Boolean) && ' with filters'}
            </h2>

            {isLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="aspect-[2/3] bg-card/50 animate-pulse rounded-lg" />
                ))}
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <p className="text-destructive mb-2">Error loading search results</p>
                <p className="text-muted-foreground text-sm">
                  Please try again or check your connection
                </p>
              </div>
            ) : searchResults?.length ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {searchResults.map((item: Movie | Series) => {
                  const isMovie = 'videoUrl' in item;
                  return (
                    <Card 
                      key={item.id} 
                      className="overflow-hidden cursor-pointer hover:shadow-lg transition-shadow"
                      onClick={() => handleContentClick(item.id)}
                    >
                      <CardContent className="p-0">
                        <div className="aspect-[2/3] relative">
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            className="w-full h-full object-cover"
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.src = "https://images.unsplash.com/photo-1489599510025-4ca6e7e6c727?w=300&h=450&fit=crop";
                            }}
                          />
                          <div className="absolute top-2 right-2 bg-black/80 text-white px-2 py-1 rounded text-xs">
                            {item.ageRating}
                          </div>
                        </div>
                        <div className="p-3">
                          <h3 className="font-medium truncate" title={item.title}>
                            {item.title}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {isMovie ? 'Movie' : 'Series'} • {item.year}
                          </p>
                          {isMovie && (
                            <p className="text-xs text-muted-foreground">
                              {(item as Movie).duration} min • {(item as Movie).views} views
                            </p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12">
                <Search className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No results found</h3>
                <p className="text-muted-foreground">
                  Try adjusting your search terms or filters
                </p>
              </div>
            )}
          </div>
        )}

        {/* No search query */}
        {!query && (
          <div className="text-center py-12">
            <Search className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
            <h2 className="text-2xl font-semibold mb-2">Search for content</h2>
            <p className="text-muted-foreground">
              Enter a search term above to find movies, TV shows, and more
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
