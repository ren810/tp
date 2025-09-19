import { useState } from "react";
import { ArrowLeft, User, Settings, Palette, Subtitles, Link, Check } from "lucide-react";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ThemePreview } from "@/components/ThemePreview";
import { Separator } from "@/components/ui/separator";
import { useTheme } from "@/contexts/ThemeContext";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";

interface SettingItem {
  id: string;
  title: string;
  description: string;
  enabled: boolean;
}

// Theme definitions moved to ThemeContext

export default function AppearancePage() {
  const { currentTheme, setTheme, themes } = useTheme();
  const { toast } = useToast();

  const [settings, setSettings] = useState<SettingItem[]>([
    {
      id: "discover",
      title: "Discover section",
      description: "Show the Discover section on the Homepage below your bookmarked media. Enabled by default.",
      enabled: true
    },
    {
      id: "featured",
      title: "Featured media",
      description: "Show a carousel of featured movies and shows at the top of your homepage! Disabled by default.",
      enabled: false
    },
    {
      id: "details",
      title: "Details modal",
      description: "Show the details modal when you click on a media card instead of going to the watch page. Proxy or Extension required for trailer. Disabled by default.",
      enabled: false
    },
    {
      id: "logos",
      title: "Image logos",
      description: "Show image logos instead of text titles in the details modal and featured section. Enabled by default.",
      enabled: true
    },
    {
      id: "carousel",
      title: "Carousel view",
      description: "Display your currently watching and bookmark sections as carousels instead of a grid. Disabled by default.",
      enabled: false
    }
  ]);

  const toggleSetting = (id: string) => {
    setSettings(prev => prev.map(setting => 
      setting.id === id ? { ...setting, enabled: !setting.enabled } : setting
    ));
  };

  const handleThemeChange = (themeName: string) => {
    setTheme(themeName);
    toast({
      title: "Theme Changed",
      description: `Switched to ${themes.find(t => t.name === themeName)?.displayName} theme.`,
      duration: 2000,
    });
  };

  const sidebarItems = [
    { icon: User, label: "Account", active: false },
    { icon: Settings, label: "Preferences", active: false },
    { icon: Palette, label: "Appearance", active: true },
    { icon: Subtitles, label: "Subtitles", active: false },
    { icon: Link, label: "Connections", active: false },
  ];

  return (
    <div className="min-h-screen gradient-background">
      <Header />
      
      <div className="pt-20 pb-8">
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-4xl font-bold">Appearance</h1>
          </div>

          <div className="flex gap-8">
            {/* Sidebar */}
            <div className="w-64 space-y-8">
              {/* Settings Navigation */}
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-4 uppercase tracking-wider">
                  SETTINGS
                </h3>
                <nav className="space-y-2">
                  {sidebarItems.map((item) => (
                    <Button
                      key={item.label}
                      variant={item.active ? "secondary" : "ghost"}
                      className={`w-full justify-start gap-3 ${
                        item.active ? "bg-primary/20 text-primary border-primary/30" : ""
                      }`}
                    >
                      <item.icon className="h-4 w-4" />
                      {item.label}
                    </Button>
                  ))}
                </nav>
              </div>

              <Separator />

              {/* App Stats */}
              <div>
                <h3 className="text-sm font-medium text-muted-foreground mb-4 uppercase tracking-wider">
                  APP STATS
                </h3>
                <div className="space-y-3 text-sm">
                  <div>
                    <div className="text-muted-foreground">Hostname</div>
                    <div className="font-medium">streamwatch.online</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Backend URL</div>
                    <div className="font-medium flex items-center gap-2">
                      backend.streamwatch.online
                      <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">
                        Secure
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">User ID</div>
                    <div className="font-medium">You are not logged in</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 space-y-8">
              {/* Settings */}
              <div className="space-y-6">
                {settings.map((setting) => (
                  <div key={setting.id} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h3 className="font-medium">{setting.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          {setting.description}
                        </p>
                        {setting.id === "logos" && (
                          <div className="flex items-center gap-2 text-xs text-yellow-400/80 mt-2">
                            <span>⚠</span>
                            <span>Most of the time, logos are English only. Other languages might want to disable this!</span>
                          </div>
                        )}
                      </div>
                      <Switch
                        checked={setting.enabled}
                        onCheckedChange={() => toggleSetting(setting.id)}
                        className="ml-4"
                      />
                    </div>
                    <Separator className="opacity-50" />
                  </div>
                ))}
              </div>

              {/* Theme Selection */}
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold mb-2">Theme Selection</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Choose a theme to personalize your streaming experience. Changes are applied instantly.
                  </p>
                </div>
                <div className="grid grid-cols-4 gap-4">
                  {themes.map((theme) => (
                    <Card 
                      key={theme.name}
                      className={`cursor-pointer transition-all duration-200 hover:scale-105 hover:shadow-glow ${
                        currentTheme.name === theme.name 
                          ? 'ring-2 ring-primary shadow-glow' 
                          : 'hover:ring-1 hover:ring-primary/50'
                      }`}
                      onClick={() => handleThemeChange(theme.name)}
                    >
                      <CardContent className="p-4">
                        <div className="space-y-3">
                          {/* Theme Preview */}
                          <div className="relative">
                            <div 
                              className="w-full h-16 rounded-lg border-2 border-border/50 overflow-hidden"
                              style={{
                                background: `linear-gradient(135deg, hsl(220 27% 8%), hsl(220 27% 12%))`
                              }}
                            >
                              {/* Theme accent bar */}
                              <div 
                                className="w-full h-2"
                                style={{ backgroundColor: `hsl(${theme.colors.primary})` }}
                              ></div>
                              
                              {/* Mini UI elements */}
                              <div className="p-2 flex flex-col justify-between h-full">
                                <div className="flex items-center gap-1">
                                  <div 
                                    className="w-2 h-2 rounded-full"
                                    style={{ backgroundColor: `hsl(${theme.colors.primary})` }}
                                  ></div>
                                  <div className="flex-1 h-1 bg-muted/50 rounded"></div>
                                </div>
                                <div className="space-y-0.5">
                                  <div className="h-0.5 bg-muted/30 rounded w-3/4"></div>
                                  <div className="h-0.5 bg-muted/30 rounded w-1/2"></div>
                                </div>
                                <div className="flex justify-end">
                                  <div 
                                    className="w-6 h-2 rounded-sm"
                                    style={{ backgroundColor: `hsl(${theme.colors.primary})` }}
                                  ></div>
                                </div>
                              </div>
                            </div>
                            
                            {/* Active indicator */}
                            {currentTheme.name === theme.name && (
                              <div className="absolute -top-2 -right-2 w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                                <Check className="w-3 h-3 text-primary-foreground" />
                              </div>
                            )}
                          </div>
                          
                          {/* Theme name */}
                          <div className="text-center">
                            <h4 className="font-medium text-sm">{theme.displayName}</h4>
                            <div 
                              className="w-8 h-1 rounded-full mx-auto mt-1"
                              style={{ backgroundColor: `hsl(${theme.colors.primary})` }}
                            ></div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                
                {/* Current Theme Info */}
                <div className="mt-6 p-4 bg-card/50 rounded-lg border">
                  <h4 className="font-medium mb-2">Current Theme: {currentTheme.displayName}</h4>
                  <p className="text-sm text-muted-foreground">
                    Theme preferences are saved automatically and will persist across sessions.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}