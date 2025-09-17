import { useState, useEffect } from "react";
import { Plus, Edit, Trash2, Play, Upload, Search, Filter, Grid, List, Users, Film } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useNavigate } from "react-router-dom";
import { netflixApiService, Movie, Series } from "@/lib/netflixApi";
import { useToast } from "@/hooks/use-toast";
import MovieForm from "@/components/MovieForm";
import SeriesForm from "@/components/SeriesForm";

// Types for admin data
interface AdminStats {
  overview: {
    totalUsers: number;
    totalProfiles: number;
    totalContent: number;
    totalWatchTime: number;
  };
  content: {
    movies: number;
    series: number;
    seasons: number;
    episodes: number;
    total: number;
  };
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("all");
  const [viewMode, setViewMode] = useState("grid");
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingMovie, setEditingMovie] = useState<Movie | null>(null);
  const [editingSeries, setEditingSeries] = useState<Series | null>(null);
  const [activeTab, setActiveTab] = useState("movies");
  
  // State for real data
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [series, setSeries] = useState<Series[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Helper functions
  const openAddForm = (type: "movie" | "series") => {
    setEditingMovie(null);
    setEditingSeries(null);
    setActiveTab(type === "movie" ? "movies" : "shows");
    setIsFormModalOpen(true);
  };

  const openEditForm = (item: Movie | Series, type: "movie" | "series") => {
    if (type === "movie") {
      setEditingMovie(item as Movie);
      setEditingSeries(null);
      setActiveTab("movies");
    } else {
      setEditingSeries(item as Series);
      setEditingMovie(null);
      setActiveTab("shows");
    }
    setIsFormModalOpen(true);
  };

  const closeForm = () => {
    setIsFormModalOpen(false);
    setEditingMovie(null);
    setEditingSeries(null);
  };

  const handleFormSuccess = () => {
    closeForm();
    loadData(); // Reload data after successful form submission
  };

  const handleDelete = async (id: string, type: "movie" | "series") => {
    if (!confirm(`Are you sure you want to delete this ${type}?`)) return;

    try {
      if (type === "movie") {
        await netflixApiService.admin.deleteMovie(id);
      } else {
        await netflixApiService.admin.deleteSeries(id);
      }
      
      toast({
        title: "Success",
        description: `${type.charAt(0).toUpperCase() + type.slice(1)} deleted successfully`,
      });
      
      loadData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || `Failed to delete ${type}`,
        variant: "destructive",
      });
    }
  };

  // Load data function
  const loadData = async () => {
    try {
      setLoading(true);
      
      // Use API service to load data
      const [moviesResponse, seriesResponse] = await Promise.all([
        netflixApiService.movies.getAll({ limit: 100 }),
        netflixApiService.series.getAll({ limit: 100 })
      ]);
      
      // Backend returns { success, message, data } - extract the data field
      if (moviesResponse.data?.success && moviesResponse.data?.data) {
        setMovies(moviesResponse.data.data);
      }
      
      if (seriesResponse.data?.success && seriesResponse.data?.data) {
        setSeries(seriesResponse.data.data);
      }
      
      // Try to load admin stats if available and user has admin access
      try {
        const statsResponse = await netflixApiService.admin.getStats();
        if (statsResponse.data?.success && statsResponse.data?.data) {
          setStats(statsResponse.data.data);
        }
      } catch (statsError) {
        console.log('Admin stats not available, creating basic stats from data');
        // Create basic stats from available data
        const totalMovies = moviesResponse.data?.data?.length || 0;
        const totalSeries = seriesResponse.data?.data?.length || 0;
        
        setStats({
          overview: {
            totalUsers: 0,
            totalProfiles: 0,
            totalContent: totalMovies + totalSeries,
            totalWatchTime: 0,
          },
          content: {
            movies: totalMovies,
            series: totalSeries,
            seasons: 0,
            episodes: 0,
            total: totalMovies + totalSeries
          }
        });
      }
      
    } catch (error) {
      console.error('Error loading admin data:', error);
      toast({
        title: "Error",
        description: "Failed to load admin data. Please check if backend is running and you have admin access.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Load initial data
  useEffect(() => {
    loadData();
  }, [toast]);

  const filteredMovies = movies.filter(movie => 
    movie.title.toLowerCase().includes(searchTerm.toLowerCase()) &&
    (selectedGenre === "all" || movie.genre.toLowerCase().includes(selectedGenre.toLowerCase()))
  );

  const filteredSeries = series.filter(serie => 
    serie.title.toLowerCase().includes(searchTerm.toLowerCase()) &&
    (selectedGenre === "all" || serie.genre.toLowerCase().includes(selectedGenre.toLowerCase()))
  );

  const StatCard = ({ title, value, icon: Icon }: { title: string; value: string | number; icon: React.ElementType }) => (
    <Card className="bg-card/50 border-border/50">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-primary" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-foreground">{value}</div>
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen gradient-background">
      {/* Header */}
      <div className="border-b border-border/20 bg-card/20 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
              <p className="text-muted-foreground">Manage your streaming content</p>
            </div>
            <Button onClick={() => navigate("/")} variant="outline" className="border-border">
              Back to StreamWatch
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {loading ? (
            Array(4).fill(0).map((_, i) => (
              <Card key={i} className="bg-card/50 border-border/50 animate-pulse">
                <CardContent className="p-6">
                  <div className="h-16 bg-muted rounded"></div>
                </CardContent>
              </Card>
            ))
          ) : stats ? (
            <>
              <StatCard 
                title="Total Movies" 
                value={stats.content.movies} 
                icon={Film} 
              />
              <StatCard 
                title="Total Series" 
                value={stats.content.series} 
                icon={Play} 
              />
              <StatCard 
                title="Total Users" 
                value={stats.overview.totalUsers.toLocaleString()} 
                icon={Users} 
              />
              <StatCard 
                title="Watch Time" 
                value={`${stats.overview.totalWatchTime}h`} 
                icon={Grid} 
              />
            </>
          ) : (
            <div className="col-span-4 text-center text-muted-foreground">
              Failed to load statistics
            </div>
          )}
        </div>

        {/* Main Content */}
        <Card className="bg-card/50 border-border/50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-foreground">Content Management</CardTitle>
              <div className="flex gap-2">
                <Button onClick={() => openAddForm("movie")} className="bg-primary hover:bg-primary/90">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Movie
                </Button>
                <Button onClick={() => openAddForm("series")} className="bg-secondary hover:bg-secondary/90">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Series
                </Button>
              </div>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="bg-muted">
                <TabsTrigger value="movies">Movies</TabsTrigger>
                <TabsTrigger value="shows">TV Shows</TabsTrigger>
                <TabsTrigger value="users">Users</TabsTrigger>
                <TabsTrigger value="analytics">Analytics</TabsTrigger>
              </TabsList>

              <TabsContent value="movies" className="space-y-4">
                {/* Filters */}
                <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                  <div className="flex gap-2 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-80">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search movies..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 bg-input border-border text-foreground"
                      />
                    </div>
                    <Select value={selectedGenre} onValueChange={setSelectedGenre}>
                      <SelectTrigger className="w-32 bg-input border-border text-foreground">
                        <Filter className="h-4 w-4 mr-2" />
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border-border">
                        <SelectItem value="all">All Genres</SelectItem>
                        <SelectItem value="action">Action</SelectItem>
                        <SelectItem value="drama">Drama</SelectItem>
                        <SelectItem value="sci-fi">Sci-Fi</SelectItem>
                        <SelectItem value="horror">Horror</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button
                      variant={viewMode === "grid" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setViewMode("grid")}
                    >
                      <Grid className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={viewMode === "list" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setViewMode("list")}
                    >
                      <List className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Content Grid */}
                <div className={viewMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" : "space-y-4"}>
                  {filteredMovies.map((movie) => (
                    <Card key={movie.id} className="bg-card border-border/50 hover:border-primary/50 transition-all duration-200">
                      <CardContent className="p-4">
                        {viewMode === "grid" ? (
                          <div className="space-y-4">
                            <div className="aspect-[2/3] bg-muted rounded-lg overflow-hidden">
                              <img 
                                src={movie.thumbnailUrl} 
                                alt={movie.title}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.src = "https://images.unsplash.com/photo-1489599510025-4ca6e7e6c727?w=300&h=450&fit=crop";
                                }}
                              />
                            </div>
                            <div>
                              <h3 className="font-semibold text-foreground truncate">{movie.title}</h3>
                              <p className="text-sm text-muted-foreground">{movie.year} • {movie.genre}</p>
                              <div className="flex items-center justify-between mt-2">
                                <Badge variant="default">
                                  {movie.ageRating}
                                </Badge>
                                <span className="text-sm text-muted-foreground">{movie.views} views</span>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">{movie.duration}min</p>
                            </div>
                            <div className="flex gap-2">
                              <Button 
                                size="sm" 
                                variant="outline" 
                                className="flex-1"
                                onClick={() => navigate(`/show/${movie.id}`)}
                              >
                                <Play className="h-4 w-4 mr-1" />
                                View
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline" 
                                className="flex-1"
                                onClick={() => openEditForm(movie, "movie")}
                              >
                                <Edit className="h-4 w-4 mr-1" />
                                Edit
                              </Button>
                              <Button 
                                size="sm" 
                                variant="destructive"
                                onClick={() => handleDelete(movie.id, "movie")}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-4">
                            <div className="w-16 h-24 bg-muted rounded overflow-hidden flex-shrink-0">
                              <img 
                                src={movie.thumbnailUrl} 
                                alt={movie.title}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.src = "https://images.unsplash.com/photo-1489599510025-4ca6e7e6c727?w=300&h=450&fit=crop";
                                }}
                              />
                            </div>
                            <div className="flex-1">
                              <h3 className="font-semibold text-foreground">{movie.title}</h3>
                              <p className="text-sm text-muted-foreground">{movie.year} • {movie.genre} • {movie.duration}min</p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="default">
                                  {movie.ageRating}
                                </Badge>
                                <span className="text-sm text-muted-foreground">{movie.views} views</span>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => navigate(`/show/${movie.id}`)}
                              >
                                <Play className="h-4 w-4 mr-1" />
                                View
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => openEditForm(movie, "movie")}
                              >
                                <Edit className="h-4 w-4 mr-1" />
                                Edit
                              </Button>
                              <Button 
                                size="sm" 
                                variant="destructive"
                                onClick={() => handleDelete(movie.id, "movie")}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="shows" className="space-y-4">
                {/* Filters */}
                <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                  <div className="flex gap-2 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-80">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Search series..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 bg-input border-border text-foreground"
                      />
                    </div>
                    <Select value={selectedGenre} onValueChange={setSelectedGenre}>
                      <SelectTrigger className="w-32 bg-input border-border text-foreground">
                        <Filter className="h-4 w-4 mr-2" />
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border-border">
                        <SelectItem value="all">All Genres</SelectItem>
                        <SelectItem value="action">Action</SelectItem>
                        <SelectItem value="drama">Drama</SelectItem>
                        <SelectItem value="sci-fi">Sci-Fi</SelectItem>
                        <SelectItem value="horror">Horror</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button
                      variant={viewMode === "grid" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setViewMode("grid")}
                    >
                      <Grid className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={viewMode === "list" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setViewMode("list")}
                    >
                      <List className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Series Grid */}
                <div className={viewMode === "grid" ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" : "space-y-4"}>
                  {filteredSeries.map((serie) => (
                    <Card key={serie.id} className="bg-card border-border/50 hover:border-primary/50 transition-all duration-200">
                      <CardContent className="p-4">
                        {viewMode === "grid" ? (
                          <div className="space-y-4">
                            <div className="aspect-[2/3] bg-muted rounded-lg overflow-hidden">
                              <img 
                                src={serie.thumbnailUrl} 
                                alt={serie.title}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.src = "https://images.unsplash.com/photo-1489599510025-4ca6e7e6c727?w=300&h=450&fit=crop";
                                }}
                              />
                            </div>
                            <div>
                              <h3 className="font-semibold text-foreground truncate">{serie.title}</h3>
                              <p className="text-sm text-muted-foreground">{serie.year} • {serie.genre}</p>
                              <div className="flex items-center justify-between mt-2">
                                <Badge variant="default">
                                  {serie.ageRating}
                                </Badge>
                                <span className="text-sm text-muted-foreground">Series</span>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">By {serie.creator}</p>
                            </div>
                            <div className="flex gap-2">
                              <Button 
                                size="sm" 
                                variant="outline" 
                                className="flex-1"
                                onClick={() => navigate(`/show/${serie.id}`)}
                              >
                                <Play className="h-4 w-4 mr-1" />
                                View
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline" 
                                className="flex-1"
                                onClick={() => openEditForm(serie, "series")}
                              >
                                <Edit className="h-4 w-4 mr-1" />
                                Edit
                              </Button>
                              <Button 
                                size="sm" 
                                variant="destructive"
                                onClick={() => handleDelete(serie.id, "series")}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-4">
                            <div className="w-16 h-24 bg-muted rounded overflow-hidden flex-shrink-0">
                              <img 
                                src={serie.thumbnailUrl} 
                                alt={serie.title}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.src = "https://images.unsplash.com/photo-1489599510025-4ca6e7e6c727?w=300&h=450&fit=crop";
                                }}
                              />
                            </div>
                            <div className="flex-1">
                              <h3 className="font-semibold text-foreground">{serie.title}</h3>
                              <p className="text-sm text-muted-foreground">{serie.year} • {serie.genre}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="default">
                                  {serie.ageRating}
                                </Badge>
                                <span className="text-sm text-muted-foreground">By {serie.creator}</span>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => navigate(`/show/${serie.id}`)}
                              >
                                <Play className="h-4 w-4 mr-1" />
                                View
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => openEditForm(serie, "series")}
                              >
                                <Edit className="h-4 w-4 mr-1" />
                                Edit
                              </Button>
                              <Button 
                                size="sm" 
                                variant="destructive"
                                onClick={() => handleDelete(serie.id, "series")}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="users" className="text-center py-8">
                <p className="text-muted-foreground">User management coming soon...</p>
              </TabsContent>

              <TabsContent value="analytics" className="text-center py-8">
                <p className="text-muted-foreground">Analytics dashboard coming soon...</p>
              </TabsContent>
            </Tabs>
          </CardHeader>
        </Card>
      </div>

      {/* Form Modal */}
      <Dialog open={isFormModalOpen} onOpenChange={closeForm}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingMovie || editingSeries ? "Edit" : "Add"} {activeTab === "movies" ? "Movie" : "Series"}
            </DialogTitle>
          </DialogHeader>
          {activeTab === "movies" ? (
            <MovieForm
              movie={editingMovie || undefined}
              onSuccess={handleFormSuccess}
              onCancel={closeForm}
            />
          ) : (
            <SeriesForm
              series={editingSeries || undefined}
              onSuccess={handleFormSuccess}
              onCancel={closeForm}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
