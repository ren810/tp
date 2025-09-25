import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Save, X, Calendar, Hash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { netflixApiService, Season } from '@/lib/netflixApiService';
import { useToast } from '@/hooks/use-toast';

interface SeasonManagementProps {
  seriesId: string;
  seriesTitle: string;
}

export default function SeasonManagement({ seriesId, seriesTitle }: SeasonManagementProps) {
  const { toast } = useToast();
  
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSeason, setEditingSeason] = useState<Season | null>(null);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    seasonNumber: '',
    title: '',
    year: new Date().getFullYear().toString(),
    description: ''
  });

  // Load seasons
  useEffect(() => {
    loadSeasons();
  }, [seriesId]);

  const loadSeasons = async () => {
    try {
      setLoading(true);
      
      // Get seasons for this series
      const response = await netflixApiService.admin.getAllSeasons({ seriesId });
      
      if (response.data?.success && Array.isArray(response.data.data)) {
        setSeasons(response.data.data);
      }
    } catch (error: any) {
      console.error('Error loading seasons:', error);
      toast({
        title: "Error",
        description: "Failed to load seasons",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.seasonNumber || !formData.title) {
      toast({
        title: "Validation Error",
        description: "Season number and title are required",
        variant: "destructive",
      });
      return;
    }

    try {
      setSaving(true);
      
      const seasonData = {
        seasonNumber: parseInt(formData.seasonNumber),
        title: formData.title,
        year: parseInt(formData.year)
      };

      if (editingSeason) {
        // Update existing season
        await netflixApiService.admin.updateSeason(editingSeason.id, seasonData);
        toast({
          title: "Success",
          description: "Season updated successfully",
        });
      } else {
        // Create new season
        await netflixApiService.admin.addSeason(seriesId, seasonData);
        toast({
          title: "Success",
          description: "Season created successfully",
        });
      }
      
      // Reload seasons
      await loadSeasons();
      
      // Close dialog and reset form
      setIsDialogOpen(false);
      setEditingSeason(null);
      setFormData({
        seasonNumber: '',
        title: '',
        year: new Date().getFullYear().toString(),
        description: ''
      });
      
    } catch (error: any) {
      console.error('Error saving season:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to save season",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (season: Season) => {
    setEditingSeason(season);
    setFormData({
      seasonNumber: season.seasonNumber.toString(),
      title: season.title || '',
      year: season.year?.toString() || new Date().getFullYear().toString(),
      description: ''
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (seasonId: string) => {
    if (!confirm('Are you sure you want to delete this season? This will also delete all episodes in this season.')) {
      return;
    }

    try {
      await netflixApiService.admin.deleteSeason(seasonId);
      toast({
        title: "Success",
        description: "Season deleted successfully",
      });
      await loadSeasons();
    } catch (error: any) {
      console.error('Error deleting season:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to delete season",
        variant: "destructive",
      });
    }
  };

  const openAddDialog = () => {
    setEditingSeason(null);
    setFormData({
      seasonNumber: (seasons.length + 1).toString(),
      title: '',
      year: new Date().getFullYear().toString(),
      description: ''
    });
    setIsDialogOpen(true);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-6 bg-card/50 animate-pulse rounded" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 bg-card/50 animate-pulse rounded" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Seasons for {seriesTitle}</h2>
          <p className="text-muted-foreground">
            Manage seasons and episodes for this series
          </p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openAddDialog}>
              <Plus className="h-4 w-4 mr-2" />
              Add Season
            </Button>
          </DialogTrigger>
          
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingSeason ? 'Edit Season' : 'Add New Season'}
              </DialogTitle>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="seasonNumber">Season Number</Label>
                  <Input
                    id="seasonNumber"
                    type="number"
                    min="1"
                    value={formData.seasonNumber}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      seasonNumber: e.target.value 
                    }))}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="year">Year</Label>
                  <Input
                    id="year"
                    type="number"
                    min="1900"
                    max="2030"
                    value={formData.year}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      year: e.target.value 
                    }))}
                    required
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="title">Season Title</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    title: e.target.value 
                  }))}
                  placeholder="e.g., The Beginning, New Chapters, etc."
                  required
                />
              </div>
              
              <div className="flex gap-2 pt-4">
                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <>
                      <Save className="h-4 w-4 mr-2 animate-spin" />
                      {editingSeason ? 'Updating...' : 'Creating...'}
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      {editingSeason ? 'Update Season' : 'Create Season'}
                    </>
                  )}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsDialogOpen(false)}
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {seasons.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Calendar className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No seasons yet</h3>
            <p className="text-muted-foreground mb-4">
              Create the first season to start adding episodes
            </p>
            <Button onClick={openAddDialog}>
              <Plus className="h-4 w-4 mr-2" />
              Add First Season
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {seasons.map((season) => (
            <Card key={season.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">
                      <Hash className="h-3 w-3 mr-1" />
                      Season {season.seasonNumber}
                    </Badge>
                    {season.year && (
                      <Badge variant="outline">{season.year}</Badge>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleEdit(season)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(season.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <CardTitle className="text-lg">{season.title || `Season ${season.seasonNumber}`}</CardTitle>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    Episodes: {season.episodes?.length || 0}
                  </p>
                  
                  <div className="flex gap-2 pt-2">
                    <Button size="sm" variant="outline" className="flex-1">
                      View Episodes
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}