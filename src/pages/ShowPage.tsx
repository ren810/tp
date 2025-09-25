import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronLeft, ChevronRight, Settings, Maximize, MoreHorizontal, Play, Plus, Heart, Loader2 } from "lucide-react";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { netflixApiService, Movie, Series } from "@/lib/netflixApi";
import { useToast } from "@/hooks/use-toast";

interface ShowData {
  content: Movie | Series;
  isMovie: boolean;
  seasons?: any[];
  episodes?: any[];
  selectedSeason?: any;
}

export default function ShowPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [showData, setShowData] = useState<ShowData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentSeason, setCurrentSeason] = useState(1);
  const [selectedSeasonData, setSelectedSeasonData] = useState<any>(null);
  
  // Load content data
  useEffect(() => {
    const loadContent = async () => {
      if (!id) return;
      
      try {
        setLoading(true);
        setError(null);
        
        // Try to load as movie first
        try {
          const movieResponse = await netflixApiService.movies.getById(id);
          if (movieResponse.data?.success) {
            setShowData({
              content: movieResponse.data.data,
              isMovie: true,
            });
            return;
          }
        } catch (movieError) {
          console.log('Not a movie, trying series...');
        }
        
        // Try to load as series
        try {
          const seriesResponse = await netflixApiService.series.getById(id);
          if (seriesResponse.data?.success) {
            const series = seriesResponse.data.data;
            
            // Get seasons for series
            const seasonsResponse = await netflixApiService.series.getSeasons(id);
            let seasons: any[] = [];
            let episodes: any[] = [];
            let firstSeason: any = null;
            
            if (seasonsResponse.data?.success) {
              seasons = seasonsResponse.data.data;
              firstSeason = seasons[0];
              
              if (firstSeason) {
                // Get episodes for the first season
                const episodesResponse = await netflixApiService.series.getEpisodes(id, firstSeason.id);
                if (episodesResponse.data?.success) {
                  episodes = episodesResponse.data.data;
                }
              }
            }
            
            setShowData({
              content: series,
              isMovie: false,
              seasons,
              episodes,
              selectedSeason: firstSeason,
            });
            setSelectedSeasonData(firstSeason);
            return;
          }
        } catch (seriesError) {
          console.log('Not a series either...');
        }
        
        setError('Content not found');
      } catch (err: any) {
        console.error('Error loading content:', err);
        setError('Failed to load content');
        toast({
          title: "Error",
          description: "Failed to load content details",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };
    
    loadContent();
  }, [id, toast]);
  
  // Load episodes when season changes
  const handleSeasonChange = async (seasonNumber: number) => {
    if (!showData || showData.isMovie || !showData.seasons) return;
    
    const season = showData.seasons.find(s => s.seasonNumber === seasonNumber);
    if (!season) return;
    
    setCurrentSeason(seasonNumber);
    setSelectedSeasonData(season);
    
    try {
      const episodesResponse = await netflixApiService.series.getEpisodes(id!, season.id);
      if (episodesResponse.data?.success) {
        setShowData(prev => ({
          ...prev!,
          episodes: episodesResponse.data.data,
          selectedSeason: season,
        }));
      }
    } catch (error) {
      console.error('Failed to load episodes:', error);
      toast({
        title: "Error",
        description: "Failed to load episodes for this season",
        variant: "destructive",
      });
    }
  };
  
  const handlePlayContent = (contentId?: string, episodeId?: string) => {
    if (episodeId) {
      navigate(`/watch/${episodeId}`);
    } else {
      navigate(`/watch/${contentId || id}`);
    }
  };
  
  const handleAddToMyList = async () => {
    if (!showData) return;
    
    try {
      const type = showData.isMovie ? 'movie' : 'series';
      await netflixApiService.user.addToMyList(showData.content.id, type);
      toast({
        title: "Added to My List",
        description: `${showData.content.title} has been added to your list`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to add to My List",
        variant: "destructive",
      });
    }
  };
  
  if (loading) {
    return (
      <div className="min-h-screen gradient-background">
        <Header />
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Loading content...</p>
          </div>
        </div>
      </div>
    );
  }
  
  if (error || !showData) {
    return (
      <div className="min-h-screen gradient-background">
        <Header />
        <div className="container mx-auto px-4 pt-24">
          <div className="text-center py-12">
            <h1 className="text-2xl font-bold mb-4">Content Not Found</h1>
            <p className="text-muted-foreground mb-4">{error || 'The requested content could not be found'}</p>
            <Button onClick={() => navigate('/')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Home
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-background">
      <Header />
      
      <div className="pt-20 pb-8">
        <div className="container mx-auto px-4">
          {/* Navigation Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <span className="text-muted-foreground">Back to home</span>
              <span className="text-muted-foreground">/</span>
              <span className="font-semibold">{showData.content.title}</span>
            </div>
            
            <div className="flex items-center gap-4">
              {!showData.isMovie && showData.episodes && showData.episodes[0] && (
                <div className="text-right">
                  <div className="font-semibold">S{currentSeason} • E{showData.episodes[0].episodeNumber}</div>
                  <div className="text-sm text-muted-foreground">{showData.episodes[0].title}</div>
                </div>
              )}
              <div className="w-8 h-8 bg-gradient-primary rounded-lg flex items-center justify-center">
                <div className="w-5 h-5 bg-white rounded-sm opacity-90"></div>
              </div>
              <span className="font-bold text-lg">StreamWatch</span>
            </div>
          </div>

          {/* Content Details Section */}
          <div className="mb-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Poster and Details */}
              <div className="lg:col-span-1">
                <div className="aspect-[2/3] mb-4">
                  <img
                    src={showData.content.thumbnailUrl}
                    alt={showData.content.title}
                    className="w-full h-full object-cover rounded-lg"
                    onError={(e) => {
                      e.currentTarget.src = "https://images.unsplash.com/photo-1489599510025-4ca6e7e6c727?w=300&h=450&fit=crop";
                    }}
                  />
                </div>
                
                <div className="flex gap-2 mb-4">
                  <Button onClick={() => handlePlayContent(showData.content.id)} className="flex-1">
                    <Play className="h-4 w-4 mr-2" />
                    {showData.isMovie ? 'Play Movie' : 'Play Series'}
                  </Button>
                  <Button variant="outline" onClick={handleAddToMyList}>
                    <Plus className="h-4 w-4" />
                  </Button>
                  <Button variant="outline">
                    <Heart className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              {/* Content Info */}
              <div className="lg:col-span-2">
                <h1 className="text-3xl font-bold mb-4">{showData.content.title}</h1>
                
                <div className="flex items-center gap-4 mb-4">
                  <Badge variant="outline">{showData.content.ageRating}</Badge>
                  <span className="text-muted-foreground">{showData.content.year}</span>
                  <span className="text-muted-foreground">{showData.content.genre}</span>
                  {showData.isMovie && (
                    <span className="text-muted-foreground">{(showData.content as Movie).duration} min</span>
                  )}
                </div>
                
                <p className="text-muted-foreground mb-6 leading-relaxed">
                  {showData.content.description}
                </p>
                
                <div className="space-y-2">
                  <div>
                    <span className="font-semibold">Cast: </span>
                    <span className="text-muted-foreground">
                      {showData.content.cast.join(', ')}
                    </span>
                  </div>
                  
                  <div>
                    <span className="font-semibold">
                      {showData.isMovie ? 'Director: ' : 'Creator: '}
                    </span>
                    <span className="text-muted-foreground">
                      {showData.isMovie 
                        ? (showData.content as Movie).director 
                        : (showData.content as Series).creator}
                    </span>
                  </div>
                  
                  {showData.isMovie && (
                    <div>
                      <span className="font-semibold">Views: </span>
                      <span className="text-muted-foreground">
                        {(showData.content as Movie).views.toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Episodes Section - Only for Series */}
          {!showData.isMovie && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">Season {currentSeason}</h2>
                
                {/* Season Navigation */}
                {showData.seasons && showData.seasons.length > 1 && (
                  <div className="flex items-center gap-2">
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={() => {
                        if (currentSeason > 1) {
                          handleSeasonChange(currentSeason - 1);
                        }
                      }}
                      disabled={currentSeason <= 1}
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </Button>
                    
                    <span className="text-sm text-muted-foreground">
                      Season {currentSeason} of {showData.seasons.length}
                    </span>
                    
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={() => {
                        if (currentSeason < showData.seasons!.length) {
                          handleSeasonChange(currentSeason + 1);
                        }
                      }}
                      disabled={currentSeason >= showData.seasons.length}
                    >
                      <ChevronRight className="h-5 w-5" />
                    </Button>
                  </div>
                )}
              </div>

              {/* Episodes Grid */}
              {showData.episodes && showData.episodes.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {showData.episodes.map((episode: any) => (
                    <Card
                      key={episode.id}
                      className="gradient-card border-border/20 hover:border-primary/30 cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-glow overflow-hidden group"
                      onClick={() => handlePlayContent(undefined, episode.id)}
                    >
                      {/* Episode Thumbnail */}
                      <div className="relative aspect-video bg-gradient-to-br from-muted to-background-secondary">
                        <img
                          src={episode.thumbnailUrl || showData.content.thumbnailUrl}
                          alt={episode.title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.src = "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=300&h=200&fit=crop";
                          }}
                        />
                        
                        {/* Episode Number Overlay */}
                        <div className="absolute top-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                          E{episode.episodeNumber}
                        </div>
                        
                        {/* Play Button Overlay */}
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                          <Button size="sm" className="bg-primary hover:bg-primary/80">
                            <Play className="h-4 w-4 mr-2" />
                            Play
                          </Button>
                        </div>

                        {/* Duration */}
                        <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                          {Math.floor(episode.duration / 60)} min
                        </div>
                      </div>

                      {/* Episode Info */}
                      <div className="p-4 space-y-2">
                        <div className="flex items-start justify-between">
                          <h3 className="font-semibold text-sm line-clamp-2" title={episode.title}>
                            {episode.title}
                          </h3>
                          <Button variant="ghost" size="icon" className="w-6 h-6 flex-shrink-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </div>
                        
                        {episode.description && (
                          <p className="text-xs text-muted-foreground line-clamp-3">
                            {episode.description}
                          </p>
                        )}
                        
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">
                            {episode.views ? `${episode.views.toLocaleString()} views` : 'New episode'}
                          </span>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No episodes available for this season.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
