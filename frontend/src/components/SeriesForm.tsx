import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, X, Loader2 } from "lucide-react";
import { netflixApiService, Series } from "@/lib/netflixApi";
import { useToast } from "@/hooks/use-toast";

interface SeriesFormProps {
  series?: Series;
  onSuccess: () => void;
  onCancel: () => void;
}

interface SeriesFormData {
  title: string;
  description: string;
  genre: string;
  year: number;
  ageRating: string;
  cast: string[];
  creator: string;
}

const GENRES = [
  "Action", "Adventure", "Animation", "Comedy", "Crime", "Documentary", 
  "Drama", "Family", "Fantasy", "Horror", "Music", "Mystery", "Romance", 
  "Sci-Fi", "Thriller", "War", "Western"
];

const AGE_RATINGS = ["G", "PG", "PG-13", "R", "NC-17"];

export default function SeriesForm({ series, onSuccess, onCancel }: SeriesFormProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  
  // Form data state
  const [formData, setFormData] = useState<SeriesFormData>({
    title: series?.title || "",
    description: series?.description || "",
    genre: series?.genre || "",
    year: series?.year || new Date().getFullYear(),
    ageRating: series?.ageRating || "",
    cast: series?.cast || [],
    creator: series?.creator || "",
  });

  // File states
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  
  // Cast input state
  const [castInput, setCastInput] = useState("");

  const handleInputChange = (field: keyof SeriesFormData, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleAddCast = () => {
    if (castInput.trim() && !formData.cast.includes(castInput.trim())) {
      setFormData(prev => ({
        ...prev,
        cast: [...prev.cast, castInput.trim()]
      }));
      setCastInput("");
    }
  };

  const handleRemoveCast = (index: number) => {
    setFormData(prev => ({
      ...prev,
      cast: prev.cast.filter((_, i) => i !== index)
    }));
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setFile: React.Dispatch<React.SetStateAction<File | null>>
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      setFile(file);
    }
  };

  const validateForm = (): boolean => {
    const errors: string[] = [];

    if (!formData.title.trim()) errors.push("Title is required");
    if (!formData.description.trim()) errors.push("Description is required");
    if (!formData.creator.trim()) errors.push("Creator is required");
    if (!formData.genre) errors.push("Genre is required");
    if (!formData.ageRating) errors.push("Age rating is required");
    if (formData.year < 1900 || formData.year > new Date().getFullYear() + 5) {
      errors.push("Please enter a valid year");
    }

    // Only require thumbnail for new series
    if (!series && !thumbnailFile) {
      errors.push("Thumbnail image is required");
    }

    if (errors.length > 0) {
      toast({
        title: "Validation Error",
        description: errors.join(", "),
        variant: "destructive",
      });
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);

    try {
      const formDataToSend = new FormData();
      
      // Add text fields
      formDataToSend.append("title", formData.title);
      formDataToSend.append("description", formData.description);
      formDataToSend.append("genre", formData.genre);
      formDataToSend.append("year", formData.year.toString());
      formDataToSend.append("ageRating", formData.ageRating);
      formDataToSend.append("creator", formData.creator);
      formDataToSend.append("cast", JSON.stringify(formData.cast));

      // Add files
      if (thumbnailFile) {
        formDataToSend.append("thumbnail", thumbnailFile);
      }
      if (bannerFile) {
        formDataToSend.append("banner", bannerFile);
      }

      let response;
      if (series) {
        // Update existing series
        response = await netflixApiService.admin.updateSeries(series.id, formDataToSend);
      } else {
        // Create new series
        response = await netflixApiService.admin.addSeries(formDataToSend);
      }

      if (response.data?.success) {
        toast({
          title: "Success",
          description: `Series ${series ? "updated" : "added"} successfully`,
        });
        onSuccess();
      } else {
        throw new Error(response.data?.message || "Failed to save series");
      }
    } catch (error: any) {
      console.error("Error saving series:", error);
      toast({
        title: "Error",
        description: error.response?.data?.message || error.message || `Failed to ${series ? "update" : "add"} series`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>{series ? "Edit Series" : "Add New Series"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => handleInputChange("title", e.target.value)}
                placeholder="Series title"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="year">Year *</Label>
              <Input
                id="year"
                type="number"
                value={formData.year}
                onChange={(e) => handleInputChange("year", parseInt(e.target.value) || 0)}
                placeholder="2024"
                min="1900"
                max={new Date().getFullYear() + 5}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              placeholder="Series description"
              rows={3}
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="genre">Genre *</Label>
              <Select value={formData.genre} onValueChange={(value) => handleInputChange("genre", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select genre" />
                </SelectTrigger>
                <SelectContent>
                  {GENRES.map((genre) => (
                    <SelectItem key={genre} value={genre}>
                      {genre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="ageRating">Age Rating *</Label>
              <Select value={formData.ageRating} onValueChange={(value) => handleInputChange("ageRating", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select rating" />
                </SelectTrigger>
                <SelectContent>
                  {AGE_RATINGS.map((rating) => (
                    <SelectItem key={rating} value={rating}>
                      {rating}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="creator">Creator *</Label>
            <Input
              id="creator"
              value={formData.creator}
              onChange={(e) => handleInputChange("creator", e.target.value)}
              placeholder="Creator name"
              required
            />
          </div>

          {/* Cast Management */}
          <div className="space-y-2">
            <Label>Cast Members</Label>
            <div className="flex gap-2">
              <Input
                value={castInput}
                onChange={(e) => setCastInput(e.target.value)}
                placeholder="Add cast member"
                onKeyPress={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddCast();
                  }
                }}
              />
              <Button type="button" onClick={handleAddCast} variant="outline">
                Add
              </Button>
            </div>
            {formData.cast.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.cast.map((actor, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-1 bg-secondary px-2 py-1 rounded-md text-sm"
                  >
                    {actor}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground"
                      onClick={() => handleRemoveCast(index)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* File Uploads */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="thumbnail">Thumbnail Image {!series && "*"}</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="thumbnail"
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, setThumbnailFile)}
                  className="flex-1"
                />
                {thumbnailFile && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setThumbnailFile(null)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
              {thumbnailFile && (
                <p className="text-sm text-muted-foreground">
                  Selected: {thumbnailFile.name}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="banner">Banner Image (Optional)</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="banner"
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, setBannerFile)}
                  className="flex-1"
                />
                {bannerFile && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setBannerFile(null)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
              {bannerFile && (
                <p className="text-sm text-muted-foreground">
                  Selected: {bannerFile.name}
                </p>
              )}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex gap-2 pt-4">
            <Button type="submit" disabled={loading} className="flex-1">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {series ? "Update Series" : "Add Series"}
            </Button>
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}