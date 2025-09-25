import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  User, 
  Edit, 
  Save, 
  X, 
  Heart, 
  Clock, 
  Settings, 
  Trash2,
  Play,
  Calendar,
  Mail,
  Globe
} from 'lucide-react';
import { Header } from '@/components/Header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { netflixApiService, type User as NetflixUser, type UserProfile } from '@/lib/netflixApiService';

interface WatchHistory {
  id: string;
  contentId: string;
  title: string;
  thumbnailUrl: string;
  progress: number;
  duration: number;
  watchedAt: string;
  type: 'movie' | 'series';
}

interface MyListItem {
  id: string;
  title: string;
  thumbnailUrl: string;
  type: 'movie' | 'series';
  addedAt: string;
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  
  // State management
  const [user, setUser] = useState<NetflixUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [watchHistory, setWatchHistory] = useState<WatchHistory[]>([]);
  const [myList, setMyList] = useState<MyListItem[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Form state
  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    bio: '',
    dateOfBirth: '',
    country: '',
    language: 'en'
  });

  // Load profile data
  useEffect(() => {
    const loadProfileData = async () => {
      try {
        setLoading(true);
        
        // Load user data and profile data in parallel
        const [userResponse, profileResponse, historyResponse, myListResponse] = await Promise.all([
          netflixApiService.auth.getCurrentUser(),
          netflixApiService.user.getProfile(),
          netflixApiService.user.getWatchHistory().catch(() => ({ data: { success: false, data: [] } })),
          netflixApiService.user.getMyList().catch(() => ({ data: { success: false, data: [] } }))
        ]);
        
        if (userResponse.data?.success) {
          const userData = userResponse.data.data;
          setUser(userData);
          setEditForm({
            firstName: userData.firstName || '',
            lastName: userData.lastName || '',
            email: userData.email || '',
            bio: userData.profile?.bio || '',
            dateOfBirth: userData.profile?.dateOfBirth || '',
            country: userData.profile?.country || '',
            language: userData.profile?.language || 'en'
          });
        }
        
        if (profileResponse.data?.success) {
          setProfile(profileResponse.data.data);
        }
        
        if (historyResponse.data?.success && Array.isArray(historyResponse.data.data)) {
          setWatchHistory(historyResponse.data.data.slice(0, 10)); // Latest 10 items
        }
        
        if (myListResponse.data?.success && Array.isArray(myListResponse.data.data)) {
          setMyList(myListResponse.data.data.slice(0, 10)); // Latest 10 items
        }
        
      } catch (error: any) {
        console.error('Error loading profile data:', error);
        toast({
          title: "Error",
          description: error.response?.data?.message || "Failed to load profile data.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };
    
    loadProfileData();
  }, [toast]);

  // Handle profile update
  const handleSaveProfile = async () => {
    try {
      setSaving(true);
      
      // Update user profile
      const profileData = {
        bio: editForm.bio,
        dateOfBirth: editForm.dateOfBirth,
        country: editForm.country,
        language: editForm.language
      };
      
      await netflixApiService.user.updateProfile(profileData);
      
      // Update local state
      if (user) {
        setUser({
          ...user,
          firstName: editForm.firstName,
          lastName: editForm.lastName,
          profile: {
            ...user.profile,
            ...profileData
          } as UserProfile
        });
      }
      
      setIsEditing(false);
      toast({
        title: "Success",
        description: "Profile updated successfully!",
      });
      
    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to update profile.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Handle removing item from list
  const handleRemoveFromList = async (contentId: string) => {
    try {
      await netflixApiService.user.removeFromMyList(contentId);
      setMyList(prev => prev.filter(item => item.id !== contentId));
      toast({
        title: "Removed",
        description: "Item removed from your list.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to remove item from list.",
        variant: "destructive",
      });
    }
  };

  // Handle navigation
  const handleContentClick = (contentId: string) => {
    navigate(`/show/${contentId}`);
  };

  const handlePlayContent = (contentId: string) => {
    navigate(`/watch/${contentId}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen gradient-background">
        <Header />
        <div className="container mx-auto px-4 pt-24">
          <div className="space-y-4">
            <div className="h-8 bg-card/50 animate-pulse rounded" />
            <div className="h-32 bg-card/50 animate-pulse rounded" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="h-48 bg-card/50 animate-pulse rounded" />
              <div className="h-48 bg-card/50 animate-pulse rounded" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const userInitials = user ? `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}` : 'U';

  return (
    <div className="min-h-screen gradient-background">
      <Header />
      <div className="container mx-auto px-4 pt-24 pb-12">
        {/* Profile Header */}
        <div className="mb-8">
          <div className="flex items-start gap-6 mb-6">
            <Avatar className="h-24 w-24">
              <AvatarImage src={user?.profile?.avatar} />
              <AvatarFallback className="text-lg font-semibold">
                {userInitials}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1">
              <div className="flex items-center gap-4 mb-2">
                <h1 className="text-3xl font-bold">
                  {user?.firstName} {user?.lastName}
                </h1>
                <Badge variant={user?.emailVerified ? "default" : "secondary"}>
                  {user?.emailVerified ? 'Verified' : 'Unverified'}
                </Badge>
              </div>
              
              {!isEditing ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Mail className="h-4 w-4" />
                    {user?.email}
                  </div>
                  {user?.profile?.bio && (
                    <p className="text-muted-foreground">{user.profile.bio}</p>
                  )}
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    {user?.profile?.country && (
                      <div className="flex items-center gap-1">
                        <Globe className="h-4 w-4" />
                        {user.profile.country}
                      </div>
                    )}
                    {user?.profile?.dateOfBirth && (
                      <div className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        {new Date(user.profile.dateOfBirth).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="firstName">First Name</Label>
                      <Input
                        id="firstName"
                        value={editForm.firstName}
                        onChange={(e) => setEditForm(prev => ({ ...prev, firstName: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="lastName">Last Name</Label>
                      <Input
                        id="lastName"
                        value={editForm.lastName}
                        onChange={(e) => setEditForm(prev => ({ ...prev, lastName: e.target.value }))}
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="bio">Bio</Label>
                    <Textarea
                      id="bio"
                      value={editForm.bio}
                      onChange={(e) => setEditForm(prev => ({ ...prev, bio: e.target.value }))}
                      rows={3}
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="country">Country</Label>
                      <Input
                        id="country"
                        value={editForm.country}
                        onChange={(e) => setEditForm(prev => ({ ...prev, country: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="dateOfBirth">Date of Birth</Label>
                      <Input
                        id="dateOfBirth"
                        type="date"
                        value={editForm.dateOfBirth ? editForm.dateOfBirth.split('T')[0] : ''}
                        onChange={(e) => setEditForm(prev => ({ ...prev, dateOfBirth: e.target.value }))}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <div className="flex gap-2">
              {!isEditing ? (
                <Button onClick={() => setIsEditing(true)}>
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Profile
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button 
                    onClick={handleSaveProfile}
                    disabled={saving}
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {saving ? 'Saving...' : 'Save'}
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => setIsEditing(false)}
                  >
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Content Tabs */}
        <Tabs defaultValue="watchlist" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="watchlist" className="flex items-center gap-2">
              <Heart className="h-4 w-4" />
              My List ({myList.length})
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Watch History ({watchHistory.length})
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="watchlist" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">My List</h2>
              <Button variant="outline" size="sm" onClick={() => navigate('/browse')}>
                Add More Content
              </Button>
            </div>
            
            {myList.length === 0 ? (
              <Card>
                <CardContent className="text-center py-12">
                  <Heart className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">Your list is empty</h3>
                  <p className="text-muted-foreground mb-4">
                    Add movies and shows to your list to watch later.
                  </p>
                  <Button onClick={() => navigate('/browse')}>
                    Browse Content
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {myList.map((item) => (
                  <Card 
                    key={item.id} 
                    className="group overflow-hidden cursor-pointer hover:shadow-lg transition-shadow relative"
                    onClick={() => handleContentClick(item.id)}
                  >
                    <CardContent className="p-0">
                      <div className="aspect-[2/3] relative">
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.src = "https://images.unsplash.com/photo-1489599510025-4ca6e7e6c727?w=300&h=450&fit=crop";
                          }}
                        />
                        
                        {/* Overlay with actions */}
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePlayContent(item.id);
                              }}
                            >
                              <Play className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveFromList(item.id);
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                      
                      <div className="p-3">
                        <h3 className="font-medium truncate" title={item.title}>
                          {item.title}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {item.type === 'movie' ? 'Movie' : 'Series'}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="history" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Continue Watching</h2>
              <Button variant="outline" size="sm" onClick={() => navigate('/browse')}>
                Browse More
              </Button>
            </div>
            
            {watchHistory.length === 0 ? (
              <Card>
                <CardContent className="text-center py-12">
                  <Clock className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No watch history</h3>
                  <p className="text-muted-foreground mb-4">
                    Start watching movies and shows to see them here.
                  </p>
                  <Button onClick={() => navigate('/browse')}>
                    Start Watching
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {watchHistory.map((item) => {
                  const progressPercentage = (item.progress / item.duration) * 100;
                  
                  return (
                    <Card 
                      key={item.id} 
                      className="cursor-pointer hover:shadow-lg transition-shadow"
                      onClick={() => handleContentClick(item.contentId)}
                    >
                      <CardContent className="p-4">
                        <div className="flex gap-4">
                          <div className="relative">
                            <img
                              src={item.thumbnailUrl}
                              alt={item.title}
                              className="w-32 h-20 object-cover rounded"
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.src = "https://images.unsplash.com/photo-1489599510025-4ca6e7e6c727?w=300&h=450&fit=crop";
                              }}
                            />
                            <Button
                              size="sm"
                              className="absolute inset-0 bg-black/60 opacity-0 hover:opacity-100 transition-opacity"
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePlayContent(item.contentId);
                              }}
                            >
                              <Play className="h-4 w-4" />
                            </Button>
                          </div>
                          
                          <div className="flex-1">
                            <div className="flex justify-between items-start mb-2">
                              <h3 className="font-semibold text-lg">{item.title}</h3>
                              <span className="text-sm text-muted-foreground">
                                {new Date(item.watchedAt).toLocaleDateString()}
                              </span>
                            </div>
                            
                            <p className="text-sm text-muted-foreground mb-2">
                              {item.type === 'movie' ? 'Movie' : 'Series'}
                            </p>
                            
                            {/* Progress Bar */}
                            <div className="w-full bg-secondary rounded-full h-2 mb-2">
                              <div 
                                className="bg-primary h-2 rounded-full transition-all duration-300" 
                                style={{ width: `${Math.min(progressPercentage, 100)}%` }}
                              />
                            </div>
                            
                            <p className="text-xs text-muted-foreground">
                              {Math.round(progressPercentage)}% complete
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
