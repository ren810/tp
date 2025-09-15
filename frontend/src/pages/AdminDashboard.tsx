import { useState } from "react";
import { Plus, Edit, Trash2, Play, Upload, Search, Filter, Grid, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useNavigate } from "react-router-dom";

// Mock data for demonstration
const mockMovies = [
  {
    id: 1,
    title: "Alien: Earth",
    year: 2025,
    genre: "Sci-Fi",
    status: "Published",
    views: "1.2M",
    poster: "/assets/alien-earth-poster.jpg"
  },
  {
    id: 2,
    title: "Breaking Bad",
    year: 2008,
    genre: "Drama",
    status: "Published",
    views: "5.4M",
    poster: "/assets/breaking-bad-poster.jpg"
  },
  {
    id: 3,
    title: "Wednesday",
    year: 2022,
    genre: "Horror/Comedy",
    status: "Draft",
    views: "0",
    poster: "/assets/wednesday-poster.jpg"
  }
];

const mockStats = {
  totalMovies: 156,
  totalShows: 89,
  totalUsers: 12450,
  totalViews: 1.2e6
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("all");
  const [viewMode, setViewMode] = useState("grid");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("movies");

  const filteredMovies = mockMovies.filter(movie => 
    movie.title.toLowerCase().includes(searchTerm.toLowerCase()) &&
    (selectedGenre === "all" || movie.genre.toLowerCase().includes(selectedGenre.toLowerCase()))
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

  const AddContentModal = () => (
    <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
      <DialogContent className="bg-card border-border max-w-md">
        <DialogHeader>
          <DialogTitle className="text-foreground">Add New {activeTab === "movies" ? "Movie" : "TV Show"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="title" className="text-foreground">Title</Label>
            <Input id="title" placeholder="Enter title" className="bg-input border-border text-foreground" />
          </div>
          <div>
            <Label htmlFor="year" className="text-foreground">Year</Label>
            <Input id="year" type="number" placeholder="2024" className="bg-input border-border text-foreground" />
          </div>
          <div>
            <Label htmlFor="genre" className="text-foreground">Genre</Label>
            <Select>
              <SelectTrigger className="bg-input border-border text-foreground">
                <SelectValue placeholder="Select genre" />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border">
                <SelectItem value="action">Action</SelectItem>
                <SelectItem value="drama">Drama</SelectItem>
                <SelectItem value="comedy">Comedy</SelectItem>
                <SelectItem value="horror">Horror</SelectItem>
                <SelectItem value="sci-fi">Sci-Fi</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="description" className="text-foreground">Description</Label>
            <Textarea 
              id="description" 
              placeholder="Enter description" 
              className="bg-input border-border text-foreground" 
              rows={3}
            />
          </div>
          <div>
            <Label htmlFor="poster" className="text-foreground">Poster Image</Label>
            <div className="flex items-center gap-2">
              <Input id="poster" type="file" accept="image/*" className="bg-input border-border text-foreground" />
              <Button size="sm" variant="outline" className="border-border">
                <Upload className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setIsAddModalOpen(false)} className="flex-1">
              Add {activeTab === "movies" ? "Movie" : "Show"}
            </Button>
            <Button variant="outline" onClick={() => setIsAddModalOpen(false)} className="flex-1">
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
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
          <StatCard title="Total Movies" value={mockStats.totalMovies} icon={Play} />
          <StatCard title="Total Shows" value={mockStats.totalShows} icon={Grid} />
          <StatCard title="Total Users" value={mockStats.totalUsers.toLocaleString()} icon={Plus} />
          <StatCard title="Total Views" value={`${(mockStats.totalViews / 1e6).toFixed(1)}M`} icon={Play} />
        </div>

        {/* Main Content */}
        <Card className="bg-card/50 border-border/50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-foreground">Content Management</CardTitle>
              <Button onClick={() => setIsAddModalOpen(true)} className="bg-primary hover:bg-primary/90">
                <Plus className="h-4 w-4 mr-2" />
                Add Content
              </Button>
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
                                src={movie.poster} 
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
                                <Badge variant={movie.status === "Published" ? "default" : "secondary"}>
                                  {movie.status}
                                </Badge>
                                <span className="text-sm text-muted-foreground">{movie.views} views</span>
                              </div>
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
                              <Button size="sm" variant="outline" className="flex-1">
                                <Edit className="h-4 w-4 mr-1" />
                                Edit
                              </Button>
                              <Button size="sm" variant="destructive">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-4">
                            <div className="w-16 h-24 bg-muted rounded overflow-hidden flex-shrink-0">
                              <img 
                                src={movie.poster} 
                                alt={movie.title}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.src = "https://images.unsplash.com/photo-1489599510025-4ca6e7e6c727?w=300&h=450&fit=crop";
                                }}
                              />
                            </div>
                            <div className="flex-1">
                              <h3 className="font-semibold text-foreground">{movie.title}</h3>
                              <p className="text-sm text-muted-foreground">{movie.year} • {movie.genre}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant={movie.status === "Published" ? "default" : "secondary"}>
                                  {movie.status}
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
                              <Button size="sm" variant="outline">
                                <Edit className="h-4 w-4 mr-1" />
                                Edit
                              </Button>
                              <Button size="sm" variant="destructive">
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

              <TabsContent value="shows" className="text-center py-8">
                <p className="text-muted-foreground">TV Shows management coming soon...</p>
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

      <AddContentModal />
    </div>
  );
}