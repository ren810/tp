import { useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Settings, Maximize, MoreHorizontal } from "lucide-react";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const episodes = [
  {
    id: "e1",
    episodeNumber: "E1",
    title: "Wednesday's Child Is Full of...",
    description: "When a deliciously wicked prank gets Wednesday expelled, her parents ship her off to Nevermore Academy, the boarding school where they fell in love.",
    poster: "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=300&h=200&fit=crop",
    duration: "45 min"
  },
  {
    id: "e2", 
    episodeNumber: "E2",
    title: "Woe Is the Loneliest Number",
    description: "The sheriff questions Wednesday about the night's strange happenings. Later, Wednesday faces off against a fierce rival in the cutthroat game of Poe Cup.",
    poster: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=300&h=200&fit=crop",
    duration: "48 min"
  },
  {
    id: "e3",
    episodeNumber: "E3", 
    title: "Friend or Woe",
    description: "Wednesday stumbles on a secret society. During Outreach Day, Enid volunteers at a local business, and Wednesday gets into some trouble.",
    poster: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=300&h=200&fit=crop",
    duration: "52 min"
  },
  {
    id: "e4",
    episodeNumber: "E4",
    title: "Woe What a Night", 
    description: "Wednesday asks Xavier to the Rave'N dance, sparking Tyler's jealousy — but Thing's got something up his sleeve. Meanwhile, Enid faces a wolf dilemma.",
    poster: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=300&h=200&fit=crop",
    duration: "49 min"
  },
  {
    id: "e5",
    episodeNumber: "E5",
    title: "You Reap What You Woe",
    description: "During Parents Weekend, Wednesday digs into her family's past — and accidentally gets her dad arrested. Enid feels the pressure to wolf out.",
    poster: "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=300&h=200&fit=crop",
    duration: "47 min"
  }
];

export default function ShowPage() {
  const [currentSeason, setCurrentSeason] = useState(1);

  return (
    <div className="min-h-screen gradient-background">
      <Header />
      
      <div className="pt-20 pb-8">
        <div className="container mx-auto px-4">
          {/* Navigation Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => window.history.back()}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <span className="text-muted-foreground">Back to home</span>
              <span className="text-muted-foreground">/</span>
              <span className="font-semibold">Wednesday</span>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="font-semibold">S1 • E1</div>
                <div className="text-sm text-muted-foreground">Wednesday's Child Is Full of Woe</div>
              </div>
              <div className="w-8 h-8 bg-gradient-primary rounded-lg flex items-center justify-center">
                <div className="w-5 h-5 bg-white rounded-sm opacity-90"></div>
              </div>
              <span className="font-bold text-lg">StreamWatch</span>
            </div>
          </div>

          {/* Video Player Area */}
          <div className="mb-8">
            <Card className="aspect-video bg-gradient-to-br from-background-secondary to-background-tertiary border-border/30 flex items-center justify-center relative overflow-hidden">
              {/* Playback Error Placeholder */}
              <div className="text-center space-y-3">
                <div className="w-12 h-12 bg-destructive/20 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-destructive text-xl">⚠</span>
                </div>
                <div className="space-y-1">
                  <h3 className="font-semibold">Playback error</h3>
                  <p className="text-sm text-muted-foreground">Unable to load video content</p>
                </div>
              </div>

              {/* Player Controls (bottom overlay) */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4">
                <div className="flex items-center justify-between text-white">
                  <div className="text-xs text-white/70">
                    Tip: Use [ and ] to adjust subtitle timing!
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" className="text-white hover:text-white/80">
                      <span className="text-sm">Episodes</span>
                    </Button>
                    <Button variant="ghost" size="icon" className="text-white hover:text-white/80">
                      <Settings className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-white hover:text-white/80">
                      <Maximize className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Episodes Section */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Season {currentSeason}</h2>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon">
                  <ChevronLeft className="h-5 w-5" />
                </Button>
                <Button variant="ghost" size="icon">
                  <ChevronRight className="h-5 w-5" />
                </Button>
              </div>
            </div>

            {/* Episodes Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              {episodes.map((episode) => (
                <Card
                  key={episode.id}
                  className="gradient-card border-border/20 hover:border-primary/30 cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-glow overflow-hidden group"
                >
                  {/* Episode Thumbnail */}
                  <div className="relative aspect-video bg-gradient-to-br from-muted to-background-secondary">
                    <img
                      src={episode.poster}
                      alt={episode.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    
                    {/* Episode Number Overlay */}
                    <div className="absolute top-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                      {episode.episodeNumber}
                    </div>
                    
                    {/* Play Button Overlay */}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                      <Button size="sm" className="bg-primary hover:bg-primary-dark">
                        Play
                      </Button>
                    </div>

                    {/* Duration */}
                    <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                      {episode.duration}
                    </div>
                  </div>

                  {/* Episode Info */}
                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between">
                      <h3 className="font-semibold text-sm line-clamp-2">{episode.title}</h3>
                      <Button variant="ghost" size="icon" className="w-6 h-6 flex-shrink-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-3">
                      {episode.description}
                    </p>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Show more</span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}