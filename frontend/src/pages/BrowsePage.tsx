import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Filter, Grid, List, Heart, Bookmark, Play } from 'lucide-react';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { netflixApiService, Movie, Series } from '@/lib/netflixApiService';
import { useAppSelector } from '@/store/hooks';
import { useToast } from '@/hooks/use-toast';

export default function BrowsePage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  
  const [filters, setFilters] = useState({
    type: '',
    genre: '',
    year: '',
    rating: '',
    sortBy: 'popularity',
    sortOrder: 'desc',
  });
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activeTab, setActiveTab] = useState('all');

  // State management
  const [content, setContent] = useState<(Movie | Series)[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addingToFavorites, setAddingToFavorites] = useState(false);
  const [addingToWatchlist, setAddingToWatchlist] = useState(false);

  // Load content
  const loadContent = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      let response;
      
      if (activeTab === 'all') {
        // Load both movies and series
        const [moviesRes, seriesRes] = await Promise.all([
          netflixApiService.movies.getAll({
            ...filters,
            page,
            limit: 10,
          }),
          netflixApiService.series.getAll({
            ...filters,
            page,
            limit: 10,
          })
        ]);
        
        const movies = moviesRes.data?.success ? moviesRes.data.data : [];
        const series = seriesRes.data?.success ? seriesRes.data.data : [];
        
        setContent([...movies, ...series]);
      } else if (activeTab === 'movie') {
        response = await netflixApiService.movies.getAll({
          ...filters,
          page,
          limit: 20,
        });
        
        if (response.data?.success) {
          setContent(response.data.data);
        } else {
          setContent([]);
        }
      } else {
        response = await netflixApiService.series.getAll({
          ...filters,
          page,
          limit: 20,
        });
        
        if (response.data?.success) {
          setContent(response.data.data);
        } else {
          setContent([]);
        }
      }
    } catch (err) {
      console.error('Error loading content:', err);
      setError('Failed to load content');
      setContent([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadContent();
  }, [filters, page, activeTab]);

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setPage(1);
  };

  const handleAddToFavorites = async (contentId: string, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    
    try {
      setAddingToFavorites(true);
      // Determine if it's a movie or series based on activeTab or content type
      const item = content.find(c => c.id === contentId);
      const type = 'videoUrl' in (item || {}) ? 'movie' : 'series';
      
      await netflixApiService.user.addToMyList(contentId, type);
      toast({
        title: "Added to favorites",
        description: `${title} has been added to your favorites.`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to add to favorites.",
        variant: "destructive",
      });
    } finally {
      setAddingToFavorites(false);
    }
  };

  const handleAddToWatchlist = async (contentId: string, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    
    try {
      setAddingToWatchlist(true);
      // Determine if it's a movie or series
      const item = content.find(c => c.id === contentId);
      const type = 'videoUrl' in (item || {}) ? 'movie' : 'series';
      
      await netflixApiService.user.addToMyList(contentId, type);
      toast({
        title: "Added to watchlist",
        description: `${title} has been added to your watchlist.`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to add to watchlist.",
        variant: "destructive",
      });
    } finally {
      setAddingToWatchlist(false);
    }
  };

  const handleContentClick = (contentId: string) => {
    navigate(`/show/${contentId}`);
  };

  const handlePlayContent = (contentId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigate(`/watch/${contentId}`);
  };

  // Content is now managed by local state

  return (
    <div className="min-h-screen gradient-background">
      <Header />
      <div className="container mx-auto px-4 pt-24 pb-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-4">Browse Content</h1>
          <p className="text-muted-foreground">
            Discover movies, TV shows, and documentaries
          </p>
        </div>

        {/* Content Type Tabs */}
        <Tabs value={activeTab} onValueChange={handleTabChange} className="mb-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="movie">Movies</TabsTrigger>
            <TabsTrigger value="series">TV Series</TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Filters and View Controls */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          {/* Filters */}
          <div className="flex gap-4 flex-wrap flex-1">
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

            <Select value={`${filters.sortBy}:${filters.sortOrder}`} onValueChange={(value) => {
              const [sortBy, sortOrder] = value.split(':');
              setFilters(prev => ({ ...prev, sortBy, sortOrder }));
            }}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="popularity:desc">Most Popular</SelectItem>
                <SelectItem value="releaseDate:desc">Newest First</SelectItem>
                <SelectItem value="releaseDate:asc">Oldest First</SelectItem>
                <SelectItem value="title:asc">A-Z</SelectItem>
                <SelectItem value="title:desc">Z-A</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* View Mode Toggle */}
          <div className="flex gap-2">
            <Button
              variant={viewMode === 'grid' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('grid')}
            >
              <Grid className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('list')}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Content Grid/List */}
        {isLoading ? (
          <div className={`grid gap-4 ${
            viewMode === 'grid' ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-5' : 'grid-cols-1'
          }`}>
            {Array.from({ length: 20 }).map((_, i) => (
              <div key={i} className={`${
                viewMode === 'grid' ? 'aspect-[2/3]' : 'h-24'
              } bg-card/50 animate-pulse rounded-lg`} />
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-destructive mb-2">Error loading content</p>
            <p className="text-muted-foreground text-sm mb-4">
              Please try again or check your connection
            </p>
            <Button onClick={() => window.location.reload()}>
              Try Again
            </Button>
          </div>
        ) : content.length === 0 ? (
          <div className="text-center py-12">
            <Filter className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
            <h2 className="text-2xl font-semibold mb-2">No content found</h2>
            <p className="text-muted-foreground">
              Try adjusting your filters to see more content
            </p>
          </div>
        ) : (
          <>
            {viewMode === 'grid' ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {content.map((item: Movie | Series) => {
                  const isMovie = 'videoUrl' in item;
                  return (
                    <Card 
                      key={item.id} 
                      className="group overflow-hidden cursor-pointer hover:shadow-lg transition-shadow"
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
                          
                          {/* Overlay with actions */}
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={(e) => handlePlayContent(item.id, e)}
                              >
                                <Play className="h-4 w-4" />
                              </Button>
                              {isAuthenticated && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={(e) => handleAddToFavorites(item.id, item.title, e)}
                                    disabled={addingToFavorites}
                                  >
                                    <Heart className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={(e) => handleAddToWatchlist(item.id, item.title, e)}
                                    disabled={addingToWatchlist}
                                  >
                                    <Bookmark className="h-4 w-4" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </div>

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
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-4">
                {content.map((item: Movie | Series) => {
                  const isMovie = 'videoUrl' in item;
                  return (
                    <Card 
                      key={item.id} 
                      className="cursor-pointer hover:shadow-lg transition-shadow"
                      onClick={() => handleContentClick(item.id)}
                    >
                      <CardContent className="p-4">
                        <div className="flex gap-4">
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            className="w-20 h-28 object-cover rounded"
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.src = "https://images.unsplash.com/photo-1489599510025-4ca6e7e6c727?w=300&h=450&fit=crop";
                            }}
                          />
                          <div className="flex-1">
                            <div className="flex justify-between items-start mb-2">
                              <h3 className="font-semibold text-lg">{item.title}</h3>
                              <div className="flex items-center gap-1 text-yellow-500">
                                <span className="text-sm bg-black/80 text-white px-2 py-1 rounded">
                                  {item.ageRating}
                                </span>
                              </div>
                            </div>
                            <p className="text-sm text-muted-foreground mb-2">
                              {isMovie ? 'Movie' : 'Series'} • {item.year} • {isMovie ? 'director' in item ? (item as Movie).director : '' : (item as Series).creator}
                            </p>
                            <p className="text-sm line-clamp-2">{item.description}</p>
                            {isMovie && (
                              <p className="text-xs text-muted-foreground mt-1">
                                Duration: {(item as Movie).duration} min • Views: {(item as Movie).views}
                              </p>
                            )}
                            
                            <div className="flex gap-2 mt-3">
                              <Button
                                size="sm"
                                onClick={(e) => handlePlayContent(item.id, e)}
                              >
                                <Play className="h-4 w-4 mr-2" />
                                Play
                              </Button>
                              {isAuthenticated && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={(e) => handleAddToFavorites(item.id, item.title, e)}
                                    disabled={addingToFavorites}
                                  >
                                    <Heart className="h-4 w-4 mr-2" />
                                    Favorite
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={(e) => handleAddToWatchlist(item.id, item.title, e)}
                                    disabled={addingToWatchlist}
                                  >
                                    <Bookmark className="h-4 w-4 mr-2" />
                                    Watchlist
                                  </Button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {content.length === 20 && (
              <div className="flex justify-center mt-8">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                  >
                    Previous
                  </Button>
                  <span className="flex items-center px-4">
                    Page {page}
                  </span>
                  <Button
                    variant="outline"
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
