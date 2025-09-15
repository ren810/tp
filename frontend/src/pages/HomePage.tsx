import { useState } from "react";
import { Search, TrendingUp, Star, Play } from "lucide-react";
import { Header } from "@/components/Header";
import { MediaCarousel } from "@/components/MediaCarousel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LampDemo } from "@/components/ui/lamp";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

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
  const [activeTab, setActiveTab] = useState("tv-shows");
  const navigate = useNavigate();
  const { toast } = useToast();

  // Handle search
  const handleSearch = () => {
    if (searchQuery.trim()) {
      navigate(`/discovery?q=${encodeURIComponent(searchQuery)}`);
    } else {
      navigate('/discovery');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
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
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={handleKeyPress}
                    className="pl-12 h-14 text-lg bg-card/80 border-border/50 focus:border-primary/50 shadow-stream backdrop-blur-sm"
                  />
                </div>
              </div>

              {/* Search Button */}
              <div className="z-10 relative">
                <Button onClick={handleSearch} size="lg" className="shadow-stream hover:shadow-glow">
                  <Search className="mr-2 h-5 w-5" />
                  Search
                </Button>
              </div>

              {/* Quick Navigation */}
              <div className="flex gap-4 z-10 relative">
                <Button variant="outline" onClick={() => navigate('/discovery')} className="bg-card/50 hover:bg-card/70">
                  <TrendingUp className="mr-2 h-4 w-4" />
                  Trending
                </Button>
                <Button variant="outline" onClick={() => navigate('/browse')} className="bg-card/50 hover:bg-card/70">
                  <Play className="mr-2 h-4 w-4" />
                  Browse
                </Button>
                <Button variant="outline" onClick={() => navigate('/profile')} className="bg-card/50 hover:bg-card/70">
                  <Star className="mr-2 h-4 w-4" />
                  My List
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content Sections */}
      <div className="container mx-auto px-4 pb-12 space-y-8 -mt-40 z-100">
        <MediaCarousel title="In Cinemas" items={onTheAirShows} showViewMore={true} />
        <MediaCarousel title="Top Rated" items={topRatedShows} showViewMore={true} />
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