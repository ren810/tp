/* STEP 5: Theme Selector Component */

import React from 'react';
import { useTheme } from './ThemeContext';

// Simple Theme Card Component
interface ThemeCardProps {
  theme: {
    name: string;
    displayName: string;
    colors: {
      primary: string;
      primaryDark: string;
    };
  };
  isActive: boolean;
  onSelect: () => void;
}

const ThemeCard: React.FC<ThemeCardProps> = ({ theme, isActive, onSelect }) => {
  return (
    <div
      className={`theme-card ${isActive ? 'active' : ''}`}
      onClick={onSelect}
      style={{
        width: '100px',
        height: '80px',
        border: isActive ? '2px solid hsl(' + theme.colors.primary + ')' : '1px solid #ccc',
        borderRadius: '8px',
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        padding: '8px',
        margin: '4px',
        transition: 'all 0.2s ease',
        background: `linear-gradient(135deg, hsl(${theme.colors.primary}), hsl(${theme.colors.primaryDark}))`,
      }}
    >
      {/* Color Preview */}
      <div style={{ flex: 1, borderRadius: '4px', marginBottom: '4px' }} />
      
      {/* Theme Name */}
      <div style={{
        fontSize: '12px',
        color: 'white',
        textAlign: 'center',
        fontWeight: 'bold',
        textShadow: '1px 1px 2px rgba(0,0,0,0.5)'
      }}>
        {theme.displayName}
      </div>
    </div>
  );
};

// Main Theme Selector Component
export const ThemeSelector: React.FC = () => {
  const { currentTheme, setTheme, themes } = useTheme();

  const handleThemeChange = (themeName: string) => {
    setTheme(themeName);
    
    // Optional: Show notification
    console.log(`Theme changed to: ${themeName}`);
    
    // You could also show a toast notification here:
    // toast(`Switched to ${themes.find(t => t.name === themeName)?.displayName} theme`);
  };

  return (
    <div className=\"theme-selector\">
      <h3 style={{ marginBottom: '16px', color: 'hsl(var(--foreground))' }}>
        Choose Theme
      </h3>
      
      <div style={{ 
        display: 'flex', 
        flexWrap: 'wrap', 
        gap: '8px',
        justifyContent: 'center'
      }}>
        {themes.map((theme) => (
          <ThemeCard
            key={theme.name}
            theme={theme}
            isActive={currentTheme.name === theme.name}
            onSelect={() => handleThemeChange(theme.name)}
          />
        ))}
      </div>
      
      {/* Current Theme Info */}
      <div style={{ 
        marginTop: '16px', 
        padding: '12px', 
        background: 'hsl(var(--card))', 
        borderRadius: '8px',
        border: '1px solid hsl(var(--border))',
        color: 'hsl(var(--foreground))'
      }}>
        <strong>Current Theme:</strong> {currentTheme.displayName}
      </div>
    </div>
  );
};

/* 
HOW TO USE THIS COMPONENT:

1. In your main app component:
   import { ThemeSelector } from './ThemeSelector';
   
   function App() {
     return (
       <ThemeProvider>
         <div className=\"app\">
           <ThemeSelector />
           <YourOtherComponents />
         </div>
       </ThemeProvider>
     );
   }

2. The component will automatically:
   - Show all available themes as cards
   - Highlight the currently active theme
   - Allow clicking to switch themes
   - Save the selection to localStorage
   - Apply changes instantly across your app
*/