import { useState, useEffect } from "react";
import { Search } from "lucide-react";
import { Header } from "@/components/Header";
import { MediaCarousel } from "@/components/MediaCarousel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LampDemo } from "@/components/ui/lamp";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useSearchContentQuery, useGetFeaturedContentQuery, useGetTrendingContentQuery } from "@/store/api/netflixApi";
import { useAppSelector } from "@/store/hooks";

// Import poster images
import alienEarthPoster from "@/assets/alien-earth-poster.jpg";
import summerPrettyPoster from "@/assets/summer-pretty-poster.jpg";
import walkingDeadPoster from "@/assets/walking-dead-poster.jpg";
import peacemakerPoster from "@/assets/peacemaker-poster.jpg";
import chiefOfWarPoster from "@/assets/chief-of-war-poster.jpg";
import breakingBadPoster from "@/assets/breaking-bad-poster.jpg";
import strangerThingsPoster from "@/assets/stranger-things-poster.jpg";
import wednesdayPoster from "@/assets/wednesday-poster.jpg";

// Mock data for the carousels
const onTheAirShows = [
  {
    id: "1",
    title: "Alien: Earth",
    type: "Show" as const,
    year: 2025,
    poster: alienEarthPoster
  },
  {
    id: "2",
    title: "The Summer I Turned Pretty",
    type: "Show" as const,
    year: 2022,
    poster: summerPrettyPoster
  },
  {
    id: "3",
    title: "The Walking Dead: Daryl Dixon",
    type: "Show" as const,
    year: 2023,
    poster: walkingDeadPoster
  },
  {
    id: "4",
    title: "The Terminal List: Dark Wolf",
    type: "Show" as const,
    year: 2025,
    poster: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=300&h=450&fit=crop"
  },
  {
    id: "5",
    title: "Peacemaker",
    type: "Show" as const,
    year: 2022,
    poster: peacemakerPoster
  },
  {
    id: "6",
    title: "Chief of War",
    type: "Show" as const,
    year: 2025,
    poster: chiefOfWarPoster
  },
  {
    id: "7",
    title: "Task",
    type: "Show" as const,
    year: 2025,
    poster: "https://images.unsplash.com/photo-1489599510025-4ca6e7e6c727?w=300&h=450&fit=crop"
  }
];

const topRatedShows = [
  {
    id: "8",
    title: "Breaking Bad",
    type: "Show" as const,
    year: 2008,
    poster: breakingBadPoster
  },
  {
    id: "9",
    title: "The Crown",
    type: "Show" as const,
    year: 2016,
    poster: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=300&h=450&fit=crop"
  },
  {
    id: "10",
    title: "Stranger Things",
    type: "Show" as const,
    year: 2016,
    poster: strangerThingsPoster
  },
  {
    id: "11",
    title: "The Mandalorian",
    type: "Show" as const,
    year: 2019,
    poster: "https://images.unsplash.com/photo-1446776877081-d282a0f896e2?w=300&h=450&fit=crop"
  },
  {
    id: "12",
    title: "House of the Dragon",
    type: "Show" as const,
    year: 2022,
    poster: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=300&h=450&fit=crop"
  }
];

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearchResults, setShowSearchResults] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAuthenticated } = useAppSelector((state) => state.auth);

  // API queries
  const { data: searchResults, isLoading: searchLoading } = useSearchContentQuery(
    { q: searchQuery, limit: 10 },
    { skip: !searchQuery || searchQuery.length < 2 }
  );
  
  const { data: featuredContent } = useGetFeaturedContentQuery({ limit: 10 });
  const { data: trendingContent } = useGetTrendingContentQuery({ limit: 10 });

  // Handle search input changes
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setShowSearchResults(value.length > 0);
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
                    ) : searchResults?.data?.content?.length ? (
                      <div className="p-2">
                        {searchResults.data.content.map((item: any) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-3 p-3 hover:bg-accent/50 rounded-md cursor-pointer transition-colors"
                            onClick={() => handleContentClick(item.id)}
                          >
                            <img 
                              src={item.posterUrl} 
                              alt={item.title}
                              className="w-12 h-16 object-cover rounded"
                            />
                            <div className="flex-1">
                              <h4 className="font-medium">{item.title}</h4>
                              <p className="text-sm text-muted-foreground">
                                {item.type} • {item.releaseDate ? new Date(item.releaseDate).getFullYear() : 'N/A'}
                              </p>
                              {item.imdbRating && (
                                <div className="text-xs text-yellow-500">★ {item.imdbRating}</div>
                              )}
                            </div>
                          </div>
                        ))}
                        {searchResults.data.content.length > 0 && (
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
        {/* Featured Content */}
        {featuredContent?.data?.featured && (
          <MediaCarousel 
            title="Featured" 
            items={featuredContent.data.featured.map((item: any) => ({
              id: item.id,
              title: item.title,
              type: item.type,
              year: item.releaseDate ? new Date(item.releaseDate).getFullYear() : null,
              poster: item.posterUrl
            }))}
            showViewMore={true} 
          />
        )}
        
        {/* Trending Content */}
        {trendingContent?.data?.trending && (
          <MediaCarousel 
            title="Trending Now" 
            items={trendingContent.data.trending.map((item: any) => ({
              id: item.id,
              title: item.title,
              type: item.type,
              year: item.releaseDate ? new Date(item.releaseDate).getFullYear() : null,
              poster: item.posterUrl
            }))}
            showViewMore={true} 
          />
        )}
        
        {/* Fallback to mock data if API data is not available */}
        {(!featuredContent?.data?.featured || !trendingContent?.data?.trending) && (
          <>
            <MediaCarousel title="In Cinemas" items={onTheAirShows} showViewMore={true} />
            <MediaCarousel title="Top Rated" items={topRatedShows} showViewMore={true} />
          </>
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