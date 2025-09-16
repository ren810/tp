import { useNavigate } from 'react-router-dom';
import { Bookmark, Play, Trash2 } from 'lucide-react';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useGetWatchlistQuery, useRemoveFromWatchlistMutation } from '@/store/api/netflixApi';
import { useAppSelector } from '@/store/hooks';
import { useToast } from '@/hooks/use-toast';

export default function WatchlistPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  
  const { data: watchlistData, isLoading, error, refetch } = useGetWatchlistQuery(undefined, {
    skip: !isAuthenticated
  });
  const [removeFromWatchlist, { isLoading: isRemoving }] = useRemoveFromWatchlistMutation();

  const handleRemoveFromWatchlist = async (contentId: string, title: string) => {
    try {
      await removeFromWatchlist(contentId).unwrap();
      toast({
        title: "Removed from watchlist",
        description: `${title} has been removed from your watchlist.`,
      });
      refetch();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.data?.message || "Failed to remove from watchlist.",
        variant: "destructive",
      });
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

  if (isLoading) {
    return (
      <div className="min-h-screen gradient-background">
        <Header />
        <div className="container mx-auto px-4 pt-24">
          <h1 className="text-3xl font-bold mb-8">My Watchlist</h1>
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
          <h1 className="text-3xl font-bold mb-8">My Watchlist</h1>
          <div className="text-center py-12">
            <p className="text-destructive mb-2">Error loading watchlist</p>
            <p className="text-muted-foreground text-sm mb-4">
              Please try again or check your connection
            </p>
            <Button onClick={() => refetch()}>
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const watchlist = watchlistData?.data?.watchlist || [];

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
            {watchlist.map((item: any) => (
              <Card key={item.id} className="group overflow-hidden hover:shadow-lg transition-shadow">
                <CardContent className="p-0">
                  <div className="aspect-[2/3] relative">
                    <img
                      src={item.posterUrl}
                      alt={item.title}
                      className="w-full h-full object-cover cursor-pointer"
                      onClick={() => handleViewDetails(item.id)}
                      loading="lazy"
                    />
                    
                    {/* Overlay with actions */}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handlePlayContent(item.id)}
                        >
                          <Play className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleRemoveFromWatchlist(item.id, item.title)}
                          disabled={isRemoving}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {item.imdbRating && (
                      <div className="absolute top-2 right-2 bg-black/80 text-white px-2 py-1 rounded text-xs">
                        ★ {item.imdbRating}
                      </div>
                    )}
                  </div>
                  
                  <div className="p-3">
                    <h3 
                      className="font-medium truncate cursor-pointer hover:text-primary" 
                      title={item.title}
                      onClick={() => handleViewDetails(item.id)}
                    >
                      {item.title}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {item.type} • {item.releaseDate ? new Date(item.releaseDate).getFullYear() : 'N/A'}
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
