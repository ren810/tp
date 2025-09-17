import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, Play, Heart, Bookmark, Loader2 } from 'lucide-react';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { netflixApiService, Movie, Series } from '@/lib/netflixApiService';
import { useToast } from '@/hooks/use-toast';

type FeaturedContent = (Movie | Series) & {
  type: 'movie' | 'series';
  posterUrl?: string;
  imdbRating?: number;
};

export default function FeaturedPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  
  // State management
  const [featuredContent, setFeaturedContent] = useState<FeaturedContent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addingToFavorites, setAddingToFavorites] = useState<string | null>(null);
  const [addingToWatchlist, setAddingToWatchlist] = useState<string | null>(null);

  // Load featured content (using new releases and trending content)
  useEffect(() => {
    const loadFeaturedContent = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        // Since there's no dedicated featured endpoint, we'll combine:
        // - New movie releases
        // - New series releases 
        // - Top trending movies
        // - Top trending series
        const [newMovies, newSeries, trendingMovies, trendingSeries] = await Promise.all([
          netflixApiService.movies.getNewReleases({ limit: 10 }),
          netflixApiService.series.getNewReleases({ limit: 10 }),
          netflixApiService.movies.getTrending({ limit: 15 }),
          netflixApiService.series.getTrending({ limit: 15 })
        ]);
        
        const allContent: FeaturedContent[] = [];
        
        // Add new releases
        if (newMovies.data?.success && Array.isArray(newMovies.data.data)) {
          allContent.push(...newMovies.data.data.map((movie: Movie) => ({
            ...movie,
            type: 'movie' as const,
            posterUrl: movie.thumbnailUrl,
            imdbRating: Math.random() * 3 + 7 // Mock rating for demo
          })));
        }
        
        if (newSeries.data?.success && Array.isArray(newSeries.data.data)) {
          allContent.push(...newSeries.data.data.map((series: Series) => ({
            ...series,
            type: 'series' as const,
            posterUrl: series.thumbnailUrl,
            imdbRating: Math.random() * 3 + 7 // Mock rating for demo
          })));
        }
        
        // Add trending content
        if (trendingMovies.data?.success && Array.isArray(trendingMovies.data.data)) {
          allContent.push(...trendingMovies.data.data.slice(0, 10).map((movie: Movie) => ({
            ...movie,
            type: 'movie' as const,
            posterUrl: movie.thumbnailUrl,
            imdbRating: Math.random() * 2 + 8 // Higher rating for trending
          })));
        }
        
        if (trendingSeries.data?.success && Array.isArray(trendingSeries.data.data)) {
          allContent.push(...trendingSeries.data.data.slice(0, 10).map((series: Series) => ({
            ...series,
            type: 'series' as const,
            posterUrl: series.thumbnailUrl,
            imdbRating: Math.random() * 2 + 8 // Higher rating for trending
          })));
        }
        
        // Shuffle and limit to create a "featured" selection
        const shuffled = allContent.sort(() => Math.random() - 0.5);
        setFeaturedContent(shuffled.slice(0, 50));
        
      } catch (err: any) {
        console.error('Error loading featured content:', err);
        setError(err.response?.data?.message || 'Failed to load featured content');
      } finally {
        setIsLoading(false);
      }
    };
    
    loadFeaturedContent();
  }, []);

  const handleAddToFavorites = async (contentId: string, title: string, contentType: 'movie' | 'series', e: React.MouseEvent) => {
    e.stopPropagation();
    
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

  return (
    <div className="min-h-screen gradient-background">
      <Header />
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="flex items-center gap-3 mb-8">
          <Star className="h-8 w-8 text-yellow-500" />
          <h1 className="text-3xl font-bold">Featured Content</h1>
          <span className="text-muted-foreground">({featuredContent.length})</span>
        </div>

        <p className="text-muted-foreground mb-8">
          Hand-picked premium content featuring award-winning movies and critically acclaimed shows
        </p>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {Array.from({ length: 20 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] bg-card/50 animate-pulse rounded-lg" />
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-destructive mb-2">Error loading featured content</p>
            <p className="text-muted-foreground text-sm mb-4">
              {error}
            </p>
            <Button onClick={() => window.location.reload()}>
              Try Again
            </Button>
          </div>
        ) : featuredContent.length === 0 ? (
          <div className="text-center py-12">
            <Star className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
            <h2 className="text-2xl font-semibold mb-2">No featured content available</h2>
            <p className="text-muted-foreground">
              Check back later for curated premium content
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {featuredContent.map((item: FeaturedContent) => (
              <Card 
                key={item.id} 
                className="group overflow-hidden cursor-pointer hover:shadow-lg transition-shadow relative"
                onClick={() => handleContentClick(item.id)}
              >
                <CardContent className="p-0">
                  <div className="aspect-[2/3] relative">
                    <img
                      src={item.posterUrl || item.thumbnailUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = "https://images.unsplash.com/photo-1489599510025-4ca6e7e6c727?w=300&h=450&fit=crop";
                      }}
                    />
                    
                    {/* Featured Badge */}
                    <div className="absolute top-2 left-2 bg-yellow-600 text-white px-2 py-1 rounded text-xs font-bold flex items-center gap-1">
                      <Star className="h-3 w-3" />
                      Featured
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
                      </div>
                    </div>

                    <div className="absolute top-2 right-2 flex flex-col gap-1">
                      {item.imdbRating && (
                        <div className="bg-black/80 text-white px-2 py-1 rounded text-xs">
                          ★ {item.imdbRating.toFixed(1)}
                        </div>
                      )}
                      <div className="bg-black/80 text-white px-2 py-1 rounded text-xs">
                        {item.ageRating || 'PG'}
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-3">
                    <h3 className="font-medium truncate" title={item.title}>
                      {item.title}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {item.type === 'movie' ? 'Movie' : 'Series'} • {item.year}
                    </p>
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