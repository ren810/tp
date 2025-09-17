import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, Play, Heart, Bookmark, Loader2 } from 'lucide-react';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { netflixApiService, Movie, Series } from '@/lib/netflixApiService';
import { useAppSelector } from '@/store/hooks';
import { useToast } from '@/hooks/use-toast';

type TrendingContent = (Movie | Series) & {
  type: 'movie' | 'series';
  weeklyViews?: number;
};

export default function TrendingPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  
  const [trendingMovies, setTrendingMovies] = useState<Movie[]>([]);
  const [trendingSeries, setTrendingSeries] = useState<Series[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addingToFavorites, setAddingToFavorites] = useState<string | null>(null);
  const [addingToWatchlist, setAddingToWatchlist] = useState<string | null>(null);

  // Load trending content
  useEffect(() => {
    const loadTrendingContent = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch both trending movies and series
        const [moviesResponse, seriesResponse] = await Promise.all([
          netflixApiService.movies.getTrending({ limit: 25 }),
          netflixApiService.series.getTrending({ limit: 25 })
        ]);
        
        if (moviesResponse.data?.success && seriesResponse.data?.success) {
          setTrendingMovies(moviesResponse.data.data || []);
          setTrendingSeries(seriesResponse.data.data || []);
        } else {
          setError('Failed to load trending content');
        }
      } catch (err: any) {
        console.error('Error loading trending content:', err);
        setError(err.response?.data?.message || 'Failed to load trending content');
      } finally {
        setLoading(false);
      }
    };
    
    loadTrendingContent();
  }, []);

  const handleAddToFavorites = async (contentId: string, title: string, contentType: 'movie' | 'series', e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    
    setAddingToFavorites(contentId);
    
    try {
      await netflixApiService.user.addToMyList(contentId, contentType);
      toast({
        title: "Added to My List",
        description: `${title} has been added to your list.`,
      });
    } catch (error: any) {
      console.error('Error adding to favorites:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to add to favorites.",
        variant: "destructive",
      });
    } finally {
      setAddingToFavorites(null);
    }
  };

  const handleAddToWatchlist = async (contentId: string, title: string, contentType: 'movie' | 'series', e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    
    setAddingToWatchlist(contentId);
    
    try {
      await netflixApiService.user.addToMyList(contentId, contentType);
      toast({
        title: "Added to Watchlist",
        description: `${title} has been added to your watchlist.`,
      });
    } catch (error: any) {
      console.error('Error adding to watchlist:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to add to watchlist.",
        variant: "destructive",
      });
    } finally {
      setAddingToWatchlist(null);
    }
  };

  const handleContentClick = (contentId: string) => {
    navigate(`/show/${contentId}`);
  };

  const handlePlayContent = (contentId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigate(`/watch/${contentId}`);
  };

  // Combine movies and series with type information
  const trendingContent: TrendingContent[] = [
    ...trendingMovies.map(movie => ({ ...movie, type: 'movie' as const })),
    ...trendingSeries.map(series => ({ ...series, type: 'series' as const }))
  ].sort((a, b) => (b.views || 0) - (a.views || 0)); // Sort by views if available

  return (
    <div className="min-h-screen gradient-background">
      <Header />
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="flex items-center gap-3 mb-8">
          <TrendingUp className="h-8 w-8 text-red-500" />
          <h1 className="text-3xl font-bold">Trending Now</h1>
          <span className="text-muted-foreground">({trendingContent.length})</span>
        </div>

        <p className="text-muted-foreground mb-8">
          Discover what's hot right now - the most popular movies and shows everyone's watching
        </p>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {Array.from({ length: 20 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] bg-card/50 animate-pulse rounded-lg" />
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-destructive mb-2">Error loading trending content</p>
            <p className="text-muted-foreground text-sm mb-4">
              {error}
            </p>
            <Button onClick={() => window.location.reload()}>
              Try Again
            </Button>
          </div>
        ) : trendingContent.length === 0 ? (
          <div className="text-center py-12">
            <TrendingUp className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
            <h2 className="text-2xl font-semibold mb-2">No trending content available</h2>
            <p className="text-muted-foreground">
              Check back later for trending movies and shows
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {trendingContent.map((item: TrendingContent, index: number) => (
              <Card 
                key={item.id} 
                className="group overflow-hidden cursor-pointer hover:shadow-lg transition-shadow relative"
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
                    
                    {/* Trending Badge */}
                    <div className="absolute top-2 left-2 bg-red-600 text-white px-2 py-1 rounded text-xs font-bold">
                      #{index + 1}
                    </div>
                    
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
                              onClick={(e) => handleAddToFavorites(item.id, item.title, item.type, e)}
                              disabled={addingToFavorites === item.id}
                            >
                              {addingToFavorites === item.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Heart className="h-4 w-4" />
                              )}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={(e) => handleAddToWatchlist(item.id, item.title, item.type, e)}
                              disabled={addingToWatchlist === item.id}
                            >
                              {addingToWatchlist === item.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Bookmark className="h-4 w-4" />
                              )}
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
                      {item.type === 'movie' ? 'Movie' : 'Series'} • {item.year}
                    </p>
                    {'views' in item && item.views && (
                      <p className="text-xs text-orange-500 mt-1">
                        🔥 {item.views.toLocaleString()} views
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}