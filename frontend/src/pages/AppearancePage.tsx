import { useState } from "react";
import { ArrowLeft, User, Settings, Palette, Subtitles, Link } from "lucide-react";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ThemePreview } from "@/components/ThemePreview";
import { Separator } from "@/components/ui/separator";

interface SettingItem {
  id: string;
  title: string;
  description: string;
  enabled: boolean;
}

const themes = [
  { name: "Default", colorValue: "258 90% 66%", isActive: true },
  { name: "Classic", colorValue: "240 100% 70%", isActive: false },
  { name: "Blue", colorValue: "210 100% 60%", isActive: false },  
  { name: "Teal", colorValue: "180 100% 50%", isActive: false },
  { name: "Red", colorValue: "0 84% 60%", isActive: false },
  { name: "Gray", colorValue: "220 10% 50%", isActive: false },
  { name: "Green", colorValue: "120 100% 40%", isActive: false },
  { name: "Forest", colorValue: "150 80% 35%", isActive: false },
  { name: "Mocha", colorValue: "30 40% 50%", isActive: false },
  { name: "Pink", colorValue: "330 100% 70%", isActive: false },
  { name: "Noir", colorValue: "220 27% 20%", isActive: false },
  { name: "Ember", colorValue: "20 100% 60%", isActive: false },
  { name: "Acid", colorValue: "280 100% 60%", isActive: false },
  { name: "Spark", colorValue: "200 100% 60%", isActive: false },
];

export default function AppearancePage() {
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

  const [activeTheme, setActiveTheme] = useState("Default");

  const toggleSetting = (id: string) => {
    setSettings(prev => prev.map(setting => 
      setting.id === id ? { ...setting, enabled: !setting.enabled } : setting
    ));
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
                <h3 className="text-lg font-semibold">Theme Selection</h3>
                <div className="grid grid-cols-6 gap-4">
                  {themes.map((theme) => (
                    <div key={theme.name} className="space-y-2">
                      <ThemePreview
                        name={theme.name}
                        colorValue={theme.colorValue}
                        isActive={activeTheme === theme.name}
                        onClick={() => setActiveTheme(theme.name)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}