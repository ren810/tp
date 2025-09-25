import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, Play, Trash2, Loader2 } from 'lucide-react';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { netflixApiService, Movie, Series } from '@/lib/netflixApiService';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface WatchlistItem {
  id: string;
  movieId?: string;
  seriesId?: string;
  addedAt: string;
  movie?: Movie;
  series?: Series;
}

export default function WatchlistPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  // Load watchlist data
  useEffect(() => {
    const loadWatchlist = async () => {
      if (!isAuthenticated) {
        setLoading(false);
        return;
      }
      
      try {
        setLoading(true);
        setError(null);
        
        const response = await netflixApiService.user.getMyList();
        if (response.data?.success) {
          setWatchlist(response.data.data);
        } else {
          setError('Failed to load watchlist');
        }
      } catch (err: any) {
        console.error('Error loading watchlist:', err);
        setError(err.response?.data?.message || 'Failed to load watchlist');
      } finally {
        setLoading(false);
      }
    };
    
    loadWatchlist();
  }, [isAuthenticated]);

  const handleRemoveFromWatchlist = async (contentId: string, title: string) => {
    setRemoving(contentId);
    
    try {
      await netflixApiService.user.removeFromMyList(contentId);
      
      // Remove from local state
      setWatchlist(prev => prev.filter(item => 
        (item.movieId !== contentId && item.seriesId !== contentId)
      ));
      
      toast({
        title: "Removed from watchlist",
        description: `${title} has been removed from your watchlist.`,
      });
    } catch (error: any) {
      console.error('Error removing from watchlist:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to remove from watchlist.",
        variant: "destructive",
      });
    } finally {
      setRemoving(null);
    }
  };

  const handlePlayContent = (contentId: string) => {
    navigate(`/watch/${contentId}`);
  };

  const handleViewDetails = (contentId: string) => {
    navigate(`/show/${contentId}`);
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen gradient-background">
        <Header />
        <div className="container mx-auto px-4 pt-24">
          <div className="text-center py-12">
            <Bookmark className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
            <h2 className="text-2xl font-semibold mb-2">Sign in to view watchlist</h2>
            <p className="text-muted-foreground mb-6">
              Sign in to save movies and shows to watch later
            </p>
            <Button onClick={() => navigate('/login')}>
              Sign In
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen gradient-background">
        <Header />
        <div className="container mx-auto px-4 pt-24">
          <div className="flex items-center gap-3 mb-8">
            <Bookmark className="h-8 w-8 text-blue-500" />
            <h1 className="text-3xl font-bold">My Watchlist</h1>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] bg-card/50 animate-pulse rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen gradient-background">
        <Header />
        <div className="container mx-auto px-4 pt-24">
          <div className="flex items-center gap-3 mb-8">
            <Bookmark className="h-8 w-8 text-blue-500" />
            <h1 className="text-3xl font-bold">My Watchlist</h1>
          </div>
          <div className="text-center py-12">
            <p className="text-destructive mb-2">Error loading watchlist</p>
            <p className="text-muted-foreground text-sm mb-4">
              {error}
            </p>
            <Button onClick={() => window.location.reload()}>
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-background">
      <Header />
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="flex items-center gap-3 mb-8">
          <Bookmark className="h-8 w-8 text-blue-500" />
          <h1 className="text-3xl font-bold">My Watchlist</h1>
          <span className="text-muted-foreground">({watchlist.length})</span>
        </div>

        {watchlist.length === 0 ? (
          <div className="text-center py-12">
            <Bookmark className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
            <h2 className="text-2xl font-semibold mb-2">No items in watchlist</h2>
            <p className="text-muted-foreground mb-6">
              Add movies and shows to your watchlist to watch them later
            </p>
            <Button onClick={() => navigate('/browse')}>
              Browse Content
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {watchlist.map((item: WatchlistItem) => {
              const content = item.movie || item.series;
              const contentId = item.movieId || item.seriesId;
              const contentType = item.movie ? 'Movie' : 'Series';
              
              if (!content || !contentId) return null;
              
              return (
                <Card key={item.id} className="group overflow-hidden hover:shadow-lg transition-shadow">
                  <CardContent className="p-0">
                    <div className="aspect-[2/3] relative">
                      <img
                        src={content.thumbnailUrl}
                        alt={content.title}
                        className="w-full h-full object-cover cursor-pointer"
                        onClick={() => handleViewDetails(contentId)}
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
                            onClick={() => handlePlayContent(contentId)}
                            disabled={removing === contentId}
                          >
                            <Play className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleRemoveFromWatchlist(contentId, content.title)}
                            disabled={removing === contentId}
                          >
                            {removing === contentId ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>

                      <div className="absolute top-2 right-2 bg-black/80 text-white px-2 py-1 rounded text-xs">
                        {content.ageRating}
                      </div>
                    </div>
                    
                    <div className="p-3">
                      <h3 
                        className="font-medium truncate cursor-pointer hover:text-primary" 
                        title={content.title}
                        onClick={() => handleViewDetails(contentId)}
                      >
                        {content.title}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {contentType} • {content.year}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
