import { cn } from "@/lib/utils";

interface ThemePreviewProps {
  name: string;
  colorValue: string;
  isActive?: boolean;
  onClick?: () => void;
}

export function ThemePreview({ name, colorValue, isActive = false, onClick }: ThemePreviewProps) {
  return (
    <div
      className={cn(
        "theme-preview relative overflow-hidden",
        isActive && "border-primary shadow-glow"
      )}
      onClick={onClick}
      style={{
        background: `linear-gradient(135deg, hsl(220 27% 8%), hsl(220 27% 12%))`
      }}
    >
      {/* Active indicator */}
      {isActive && (
        <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-primary"></div>
      )}
      
      {/* Theme accent color */}
      <div
        className="absolute top-0 left-0 w-full h-1"
        style={{ backgroundColor: `hsl(${colorValue})` }}
      ></div>
      
      {/* Miniature UI elements */}
      <div className="p-3 h-full flex flex-col justify-between">
        {/* Header simulation */}
        <div className="flex items-center gap-2">
          <div
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: `hsl(${colorValue})` }}
          ></div>
          <div className="flex-1 h-1 bg-muted/50 rounded"></div>
        </div>
        
        {/* Content simulation */}
        <div className="space-y-1">
          <div className="h-1 bg-muted/30 rounded w-3/4"></div>
          <div className="h-1 bg-muted/30 rounded w-1/2"></div>
        </div>
        
        {/* Button simulation */}
        <div className="flex justify-end">
          <div
            className="w-8 h-3 rounded-sm"
            style={{ backgroundColor: `hsl(${colorValue})` }}
          ></div>
        </div>
      </div>
      
      {/* Theme name */}
      <div className="absolute bottom-0 left-0 right-0 bg-black/50 backdrop-blur-sm text-center py-1">
        <span className="text-xs font-medium">{name}</span>
      </div>
    </div>
  );
}
