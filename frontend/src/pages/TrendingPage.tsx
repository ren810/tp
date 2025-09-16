import { useNavigate } from 'react-router-dom';
import { TrendingUp, Play, Heart, Bookmark } from 'lucide-react';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useGetTrendingContentQuery, useAddToFavoritesMutation, useAddToWatchlistMutation } from '@/store/api/netflixApi';
import { useAppSelector } from '@/store/hooks';
import { useToast } from '@/hooks/use-toast';

export default function TrendingPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  
  const { data: trendingData, isLoading, error } = useGetTrendingContentQuery({ limit: 50 });
  const [addToFavorites, { isLoading: addingToFavorites }] = useAddToFavoritesMutation();
  const [addToWatchlist, { isLoading: addingToWatchlist }] = useAddToWatchlistMutation();

  const handleAddToFavorites = async (contentId: string, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    
    try {
      await addToFavorites({ contentId }).unwrap();
      toast({
        title: "Added to favorites",
        description: `${title} has been added to your favorites.`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.data?.message || "Failed to add to favorites.",
        variant: "destructive",
      });
    }
  };

  const handleAddToWatchlist = async (contentId: string, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    
    try {
      await addToWatchlist({ contentId }).unwrap();
      toast({
        title: "Added to watchlist",
        description: `${title} has been added to your watchlist.`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.data?.message || "Failed to add to watchlist.",
        variant: "destructive",
      });
    }
  };

  const handleContentClick = (contentId: string) => {
    navigate(`/show/${contentId}`);
  };

  const handlePlayContent = (contentId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigate(`/watch/${contentId}`);
  };

  const trending = trendingData?.data?.trending || [];

  return (
    <div className="min-h-screen gradient-background">
      <Header />
      <div className="container mx-auto px-4 pt-24 pb-12">
        <div className="flex items-center gap-3 mb-8">
          <TrendingUp className="h-8 w-8 text-red-500" />
          <h1 className="text-3xl font-bold">Trending Now</h1>
          <span className="text-muted-foreground">({trending.length})</span>
        </div>

        <p className="text-muted-foreground mb-8">
          Discover what's hot right now - the most popular movies and shows everyone's watching
        </p>

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {Array.from({ length: 20 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] bg-card/50 animate-pulse rounded-lg" />
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-12">
            <p className="text-destructive mb-2">Error loading trending content</p>
            <p className="text-muted-foreground text-sm mb-4">
              Please try again or check your connection
            </p>
            <Button onClick={() => window.location.reload()}>
              Try Again
            </Button>
          </div>
        ) : trending.length === 0 ? (
          <div className="text-center py-12">
            <TrendingUp className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
            <h2 className="text-2xl font-semibold mb-2">No trending content available</h2>
            <p className="text-muted-foreground">
              Check back later for trending movies and shows
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {trending.map((item: any, index: number) => (
              <Card 
                key={item.id} 
                className="group overflow-hidden cursor-pointer hover:shadow-lg transition-shadow relative"
                onClick={() => handleContentClick(item.id)}
              >
                <CardContent className="p-0">
                  <div className="aspect-[2/3] relative">
                    <img
                      src={item.posterUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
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

                    {item.imdbRating && (
                      <div className="absolute top-2 right-2 bg-black/80 text-white px-2 py-1 rounded text-xs">
                        ★ {item.imdbRating}
                      </div>
                    )}
                  </div>
                  
                  <div className="p-3">
                    <h3 className="font-medium truncate" title={item.title}>
                      {item.title}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {item.type} • {item.releaseDate ? new Date(item.releaseDate).getFullYear() : 'N/A'}
                    </p>
                    {item.weeklyViews && (
                      <p className="text-xs text-orange-500 mt-1">
                        🔥 {item.weeklyViews.toLocaleString()} views this week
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