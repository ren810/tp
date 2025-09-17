import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Save, X, Play, Clock, Eye, Upload } from 'lucide-react';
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
import { netflixApiService, Episode } from '@/lib/netflixApiService';
import { useToast } from '@/hooks/use-toast';

interface EpisodeManagementProps {
  seasonId: string;
  seasonTitle: string;
  seasonNumber: number;
}

export default function EpisodeManagement({ 
  seasonId, 
  seasonTitle, 
  seasonNumber 
}: EpisodeManagementProps) {
  const { toast } = useToast();
  
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEpisode, setEditingEpisode] = useState<Episode | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  const [formData, setFormData] = useState({
    episodeNumber: '',
    title: '',
    description: '',
    duration: '',
    videoFile: null as File | null,
    thumbnailFile: null as File | null
  });

  // Load episodes
  useEffect(() => {
    loadEpisodes();
  }, [seasonId]);

  const loadEpisodes = async () => {
    try {
      setLoading(true);
      
      // Get episodes for this season
      const response = await netflixApiService.admin.getAllEpisodes({ seasonId });
      
      if (response.data?.success && Array.isArray(response.data.data)) {
        setEpisodes(response.data.data);
      }
    } catch (error: any) {
      console.error('Error loading episodes:', error);
      toast({
        title: "Error",
        description: "Failed to load episodes",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.episodeNumber || !formData.title) {
      toast({
        title: "Validation Error",
        description: "Episode number and title are required",
        variant: "destructive",
      });
      return;
    }

    try {
      setSaving(true);
      setUploading(true);
      
      // Create FormData for file uploads
      const uploadFormData = new FormData();
      uploadFormData.append('episodeNumber', formData.episodeNumber);
      uploadFormData.append('title', formData.title);
      uploadFormData.append('description', formData.description);
      uploadFormData.append('duration', formData.duration);
      
      if (formData.videoFile) {
        uploadFormData.append('video', formData.videoFile);
      }
      
      if (formData.thumbnailFile) {
        uploadFormData.append('thumbnail', formData.thumbnailFile);
      }

      if (editingEpisode) {
        // Update existing episode
        await netflixApiService.admin.updateEpisode(editingEpisode.id, uploadFormData);
        toast({
          title: "Success",
          description: "Episode updated successfully",
        });
      } else {
        // Create new episode
        await netflixApiService.admin.addEpisode(seasonId, uploadFormData);
        toast({
          title: "Success",
          description: "Episode created successfully",
        });
      }
      
      // Reload episodes
      await loadEpisodes();
      
      // Close dialog and reset form
      setIsDialogOpen(false);
      setEditingEpisode(null);
      setFormData({
        episodeNumber: '',
        title: '',
        description: '',
        duration: '',
        videoFile: null,
        thumbnailFile: null
      });
      
    } catch (error: any) {
      console.error('Error saving episode:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to save episode",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
      setUploading(false);
    }
  };

  const handleEdit = (episode: Episode) => {
    setEditingEpisode(episode);
    setFormData({
      episodeNumber: episode.episodeNumber.toString(),
      title: episode.title,
      description: episode.description || '',
      duration: episode.duration.toString(),
      videoFile: null,
      thumbnailFile: null
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (episodeId: string) => {
    if (!confirm('Are you sure you want to delete this episode?')) {
      return;
    }

    try {
      await netflixApiService.admin.deleteEpisode(episodeId);
      toast({
        title: "Success",
        description: "Episode deleted successfully",
      });
      await loadEpisodes();
    } catch (error: any) {
      console.error('Error deleting episode:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to delete episode",
        variant: "destructive",
      });
    }
  };

  const openAddDialog = () => {
    setEditingEpisode(null);
    setFormData({
      episodeNumber: (episodes.length + 1).toString(),
      title: '',
      description: '',
      duration: '',
      videoFile: null,
      thumbnailFile: null
    });
    setIsDialogOpen(true);
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-6 bg-card/50 animate-pulse rounded" />
        <div className="space-y-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 bg-card/50 animate-pulse rounded" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">
            Episodes for {seasonTitle} (Season {seasonNumber})
          </h2>
          <p className="text-muted-foreground">
            Manage episodes for this season
          </p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openAddDialog}>
              <Plus className="h-4 w-4 mr-2" />
              Add Episode
            </Button>
          </DialogTrigger>
          
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingEpisode ? 'Edit Episode' : 'Add New Episode'}
              </DialogTitle>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="episodeNumber">Episode Number</Label>
                  <Input
                    id="episodeNumber"
                    type="number"
                    min="1"
                    value={formData.episodeNumber}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      episodeNumber: e.target.value 
                    }))}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="duration">Duration (minutes)</Label>
                  <Input
                    id="duration"
                    type="number"
                    min="1"
                    value={formData.duration}
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      duration: e.target.value 
                    }))}
                    required
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="title">Episode Title</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    title: e.target.value 
                  }))}
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ 
                    ...prev, 
                    description: e.target.value 
                  }))}
                  rows={3}
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="videoFile">Video File</Label>
                  <Input
                    id="videoFile"
                    type="file"
                    accept="video/*"
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      videoFile: e.target.files?.[0] || null 
                    }))}
                    className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold"
                  />
                </div>
                
                <div>
                  <Label htmlFor="thumbnailFile">Thumbnail Image</Label>
                  <Input
                    id="thumbnailFile"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setFormData(prev => ({ 
                      ...prev, 
                      thumbnailFile: e.target.files?.[0] || null 
                    }))}
                    className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold"
                  />
                </div>
              </div>
              
              {uploading && (
                <div className="flex items-center gap-2 p-3 bg-muted rounded-md">
                  <Upload className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Uploading files...</span>
                </div>
              )}
              
              <div className="flex gap-2 pt-4">
                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <>
                      <Save className="h-4 w-4 mr-2 animate-spin" />
                      {editingEpisode ? 'Updating...' : 'Creating...'}
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      {editingEpisode ? 'Update Episode' : 'Create Episode'}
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

      {episodes.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Play className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No episodes yet</h3>
            <p className="text-muted-foreground mb-4">
              Add the first episode to this season
            </p>
            <Button onClick={openAddDialog}>
              <Plus className="h-4 w-4 mr-2" />
              Add First Episode
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {episodes
            .sort((a, b) => a.episodeNumber - b.episodeNumber)
            .map((episode) => (
            <Card key={episode.id} className="hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="flex gap-4">
                  <div className="w-32 h-20 bg-muted rounded-md overflow-hidden flex-shrink-0">
                    {episode.thumbnailUrl ? (
                      <img
                        src={episode.thumbnailUrl}
                        alt={episode.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Play className="h-8 w-8 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="secondary">
                            Episode {episode.episodeNumber}
                          </Badge>
                          <Badge variant="outline">
                            <Clock className="h-3 w-3 mr-1" />
                            {formatDuration(episode.duration)}
                          </Badge>
                        </div>
                        <h3 className="text-lg font-semibold">{episode.title}</h3>
                      </div>
                      
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEdit(episode)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDelete(episode.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    {episode.description && (
                      <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                        {episode.description}
                      </p>
                    )}
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Eye className="h-4 w-4" />
                          {episode.viewCount || 0} views
                        </div>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline">
                          <Play className="h-4 w-4 mr-1" />
                          Preview
                        </Button>
                      </div>
                    </div>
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