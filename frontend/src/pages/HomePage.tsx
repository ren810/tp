import { useState, useEffect } from "react";
import { Search } from "lucide-react";
import { Header } from "@/components/Header";
import { MediaCarousel } from "@/components/MediaCarousel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LampDemo } from "@/components/ui/lamp";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { mockNetflixApiService } from "@/lib/mockApiService";
import { Movie, Series } from "@/lib/netflixApiService";
import { useAppSelector } from "@/store/hooks";


export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [searchResults, setSearchResults] = useState<Movie[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [featuredContent, setFeaturedContent] = useState<Movie[]>([]);
  const [trendingContent, setTrendingContent] = useState<Movie[]>([]);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAuthenticated } = useAppSelector((state) => state.auth);

  // Load initial data
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        // Use the mock API service to fetch different categories
        const [moviesResponse, trendingResponse] = await Promise.all([
          mockNetflixApiService.content.getFeatured({ limit: 20 }),
          mockNetflixApiService.content.getTrending({ limit: 10 })
        ]);
        
        // Mock API returns { success, message, data } - extract the data field
        if (moviesResponse.success && moviesResponse.data) {
          setFeaturedContent(moviesResponse.data.filter((item: any) => item.type === 'movie'));
        }
        
        if (trendingResponse.success && trendingResponse.data) {
          setTrendingContent(trendingResponse.data.filter((item: any) => item.type === 'movie'));
        }
        
        console.log('Content loaded successfully:', {
          featured: moviesResponse.data?.length || 0,
          trending: trendingResponse.data?.length || 0
        });
        
      } catch (error) {
        console.error('Error loading initial data:', error);
        toast({
          title: "Demo Mode",
          description: "Running in demo mode with static data.",
          variant: "default",
        });
      }
    };

    loadInitialData();
  }, [toast]);

  // Handle search input changes
  const handleSearchChange = async (value: string) => {
    setSearchQuery(value);
    setShowSearchResults(value.length > 0);
    
    if (value.length > 1) {
      setSearchLoading(true);
      try {
        // Use the mock API service for search
        const response = await mockNetflixApiService.content.search({ q: value, limit: 10 });
        
        // Mock API returns { success, message, data } - extract the data field
        if (response.success && response.data) {
          setSearchResults(response.data.content.filter((item: any) => item.type === 'movie'));
        } else {
          setSearchResults([]);
        }
      } catch (error) {
        console.error('Search error:', error);
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    } else {
      setSearchResults([]);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  // Handle clicking on a search result
  const handleContentClick = (contentId: string) => {
    navigate(`/show/${contentId}`);
  };

  return (
    <div className="min-h-screen gradient-background">
      <Header />
      
      {/* Hero Section with Lamp Effect */}
      <div className="relative">
        <LampDemo />
        <div className="absolute inset-0 flex items-center justify-center pt-32">
          <div className="container mx-auto px-4 text-center">
            <div className="max-w-4xl mx-auto space-y-8">
              {/* Search Bar */}
              <div className="relative z-10">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search movies, TV shows, actors..."
                    value={searchQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    onKeyPress={handleKeyPress}
                    className="pl-12 h-14 text-lg bg-card/80 border-border/50 focus:border-primary/50 shadow-stream backdrop-blur-sm"
                  />
                </div>
                
                {/* Search Results Dropdown */}
                {showSearchResults && searchQuery.length > 1 && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-card/95 backdrop-blur-sm border border-border/50 rounded-lg shadow-stream max-h-96 overflow-y-auto z-50">
                    {searchLoading ? (
                      <div className="p-4 text-center text-muted-foreground">
                        Searching...
                      </div>
                    ) : searchResults.length > 0 ? (
                      <div className="p-2">
                        {searchResults.map((item: Movie) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-3 p-3 hover:bg-accent/50 rounded-md cursor-pointer transition-colors"
                            onClick={() => handleContentClick(item.id)}
                          >
                            <img 
                              src={item.thumbnailUrl} 
                              alt={item.title}
                              className="w-12 h-16 object-cover rounded"
                            />
                            <div className="flex-1">
                              <h4 className="font-medium">{item.title}</h4>
                              <p className="text-sm text-muted-foreground">
                                Movie • {item.year}
                              </p>
                              <div className="text-xs text-muted-foreground">
                                {item.genre} • {item.duration}min • {item.views} views
                              </div>
                            </div>
                          </div>
                        ))}
                        {searchResults.length > 0 && (
                          <div className="p-3 border-t border-border/50">
                            <Button 
                              variant="ghost" 
                              className="w-full"
                              onClick={() => navigate(`/search?q=${encodeURIComponent(searchQuery)}`)}
                            >
                              View all results
                            </Button>
                          </div>
                        )}
                      </div>
                    ) : searchQuery.length > 1 ? (
                      <div className="p-4 text-center text-muted-foreground">
                        No results found for "{searchQuery}"
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content Sections */}
      <div className="container mx-auto px-4 pb-12 space-y-8 -mt-40 z-100">
        {/* Trending Content */}
        {trendingContent.length > 0 && (
          <MediaCarousel 
            title="Trending Now" 
            items={trendingContent.map((item: Movie) => ({
              id: item.id,
              title: item.title,
              type: "Movie" as const,
              year: item.year,
              poster: item.thumbnailUrl
            }))}
            showViewMore={true} 
            onItemClick={handleContentClick}
          />
        )}
        
        {/* Featured Content */}
        {featuredContent.length > 0 && (
          <MediaCarousel 
            title="Popular Movies" 
            items={featuredContent.map((item: Movie) => ({
              id: item.id,
              title: item.title,
              type: "Movie" as const,
              year: item.year,
              poster: item.thumbnailUrl
            }))}
            showViewMore={true} 
            onItemClick={handleContentClick}
          />
        )}
        
        {/* Show loading or empty state instead of fallback */}
        {(trendingContent.length === 0 && featuredContent.length === 0) && (
          <div className="text-center py-16">
            <h2 className="text-2xl font-semibold mb-4">Welcome to Netflix</h2>
            <p className="text-muted-foreground mb-6">
              Start by browsing our extensive collection of movies and TV shows
            </p>
            <div className="flex gap-4 justify-center">
              <Button onClick={() => navigate('/browse')}>
                Browse All Content
              </Button>
              <Button variant="outline" onClick={() => navigate('/trending')}>
                See What's Trending
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Back to top button */}
      <div className="fixed bottom-8 right-8">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="shadow-stream hover:shadow-glow"
        >
          ↑ Back to top
        </Button>
      </div>
    </div>
  );
}