import { useState } from "react";
import { Search, Menu, Settings, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNavigate } from "react-router-dom";

interface HeaderProps {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  showSearch?: boolean;
}

export function Header({ searchValue = "", onSearchChange, showSearch = false }: HeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-border/20">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/")}>
          <div className="w-8 h-8 bg-gradient-primary rounded-lg flex items-center justify-center">
            <div className="w-5 h-5 bg-white rounded-sm opacity-90"></div>
          </div>
          <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-primary-dark bg-clip-text text-transparent">
            StreamWatch
          </h1>
        </div>

        {/* Search bar (for header search) */}
        {showSearch && (
          <div className="flex-1 max-w-md mx-8">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="What do you want to stream?"
                value={searchValue}
                onChange={(e) => onSearchChange?.(e.target.value)}
                className="pl-10 bg-card/50 border-border/50 focus:border-primary/50"
              />
            </div>
          </div>
        )}

        {/* Right side actions */}
        <div className="flex items-center gap-3">
          {/* Settings icon */}
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-muted-foreground hover:text-primary"
            onClick={() => navigate("/appearance")}
            title="Appearance Settings"
          >
            <Settings className="h-5 w-5" />
          </Button>

          {/* Admin Dashboard icon */}
          <Button 
            variant="ghost" 
            size="icon" 
            className="text-muted-foreground hover:text-primary"
            onClick={() => navigate("/admin")}
            title="Admin Dashboard"
          >
            <Shield className="h-5 w-5" />
          </Button>

          {/* Authentication section - simplified */}
          <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => navigate("/login")}
              className="text-muted-foreground hover:text-primary"
            >
              Sign In
            </Button>
            <Button 
              size="sm" 
              onClick={() => navigate("/register")}
              className="bg-primary hover:bg-primary/90"
            >
              Sign Up
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}