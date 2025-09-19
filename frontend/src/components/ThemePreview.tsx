import { cn } from "@/lib/utils";

interface ThemePreviewProps {
  theme: {
    name: string;
    displayName: string;
    colors: {
      primary: string;
      secondary: string;
      background: string;
      card: string;
    };
    gradient: string;
  };
  isActive?: boolean;
  onSelect?: () => void;
}

export function ThemePreview({ theme, isActive = false, onSelect }: ThemePreviewProps) {
  return (
    <div className="space-y-2">
      {/* Color palette preview */}
      <div 
        className={cn(
          "theme-preview relative overflow-hidden cursor-pointer transition-all duration-200 hover:scale-105",
          isActive && "ring-2 ring-primary shadow-glow"
        )}
        onClick={onSelect}
      >
        {/* Gradient background */}
        <div 
          className="absolute inset-0"
          style={{ background: theme.gradient }}
        />
        
        {/* Color swatches */}
        <div className="relative p-2">
          <div className="grid grid-cols-2 gap-1 h-16">
            <div 
              className="rounded border border-white/20" 
              style={{ backgroundColor: theme.colors.primary }}
            />
            <div 
              className="rounded border border-white/20" 
              style={{ backgroundColor: theme.colors.secondary }}
            />
            <div 
              className="rounded border border-white/20" 
              style={{ backgroundColor: theme.colors.background }}
            />
            <div 
              className="rounded border border-white/20" 
              style={{ backgroundColor: theme.colors.card }}
            />
          </div>
        </div>
        
        {/* Active indicator */}
        {isActive && (
          <div className="absolute top-1 right-1 w-3 h-3 rounded-full bg-white border border-primary flex items-center justify-center">
            <div className="w-1.5 h-1.5 rounded-full bg-primary"></div>
          </div>
        )}
      </div>
      
      {/* Theme name */}
      <div className="text-center">
        <p className="text-sm font-medium">{theme.displayName}</p>
      </div>
    </div>
  );
}
