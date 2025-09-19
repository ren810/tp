/* STEP 4: React/TypeScript Theme System */

import React, { createContext, useContext, useEffect, useState } from 'react';

// Step 4a: Define Theme Structure
export interface Theme {
  name: string;
  displayName: string;
  colors: {
    primary: string;
    primaryDark: string;
    background: string;
    foreground: string;
    card: string;
    border: string;
  };
  gradients: {
    primary: string;
  };
  shadows: {
    glow: string;
  };
}

// Step 4b: Define Available Themes
export const themes: Theme[] = [
  {
    name: 'default',
    displayName: 'Default',
    colors: {
      primary: '258 90% 66%',      // Purple
      primaryDark: '258 90% 56%',
      background: '220 27% 8%',    // Dark gray
      foreground: '210 40% 98%',   // White
      card: '220 27% 12%',         // Slightly lighter gray
      border: '220 27% 20%',
    },
    gradients: {
      primary: 'linear-gradient(135deg, hsl(258 90% 66%), hsl(258 90% 56%))',
    },
    shadows: {
      glow: '0 0 20px hsl(258 90% 66% / 0.3)',
    },
  },
  {
    name: 'blue',
    displayName: 'Ocean Blue',
    colors: {
      primary: '210 100% 60%',     // Blue
      primaryDark: '210 100% 50%',
      background: '220 27% 8%',
      foreground: '210 40% 98%',
      card: '220 27% 12%',
      border: '220 27% 20%',
    },
    gradients: {
      primary: 'linear-gradient(135deg, hsl(210 100% 60%), hsl(210 100% 50%))',
    },
    shadows: {
      glow: '0 0 20px hsl(210 100% 60% / 0.3)',
    },
  },
  {
    name: 'red',
    displayName: 'Fire Red',
    colors: {
      primary: '0 84% 60%',        // Red
      primaryDark: '0 84% 50%',
      background: '220 27% 8%',
      foreground: '210 40% 98%',
      card: '220 27% 12%',
      border: '220 27% 20%',
    },
    gradients: {
      primary: 'linear-gradient(135deg, hsl(0 84% 60%), hsl(0 84% 50%))',
    },
    shadows: {
      glow: '0 0 20px hsl(0 84% 60% / 0.3)',
    },
  },
];

// Step 4c: Define Context Type
interface ThemeContextType {
  currentTheme: Theme;
  setTheme: (themeName: string) => void;
  themes: Theme[];
}

// Step 4d: Create Context
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Step 4e: Custom Hook to use Theme
export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

// Step 4f: Theme Provider Component
interface ThemeProviderProps {
  children: React.ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  // Get saved theme or default
  const [currentTheme, setCurrentTheme] = useState<Theme>(() => {
    const savedTheme = localStorage.getItem('app-theme');
    return themes.find(theme => theme.name === savedTheme) || themes[0];
  });

  // Function to change theme
  const setTheme = (themeName: string) => {
    const theme = themes.find(t => t.name === themeName);
    if (theme) {
      setCurrentTheme(theme);
      localStorage.setItem('app-theme', themeName);
      applyThemeToDOM(theme);
    }
  };

  // Function to apply theme to DOM
  const applyThemeToDOM = (theme: Theme) => {
    const root = document.documentElement;
    
    // Apply all color variables
    Object.entries(theme.colors).forEach(([key, value]) => {
      root.style.setProperty(`--${key}`, value);
    });
    
    // Apply gradients
    Object.entries(theme.gradients).forEach(([key, value]) => {
      root.style.setProperty(`--gradient-${key}`, value);
    });
    
    // Apply shadows
    Object.entries(theme.shadows).forEach(([key, value]) => {
      root.style.setProperty(`--shadow-${key}`, value);
    });
  };

  // Apply theme on mount and when theme changes
  useEffect(() => {
    applyThemeToDOM(currentTheme);
  }, [currentTheme]);

  return (
    <ThemeContext.Provider value={{ currentTheme, setTheme, themes }}>
      {children}
    </ThemeContext.Provider>
  );
};

/* 
USAGE IN YOUR APP:

1. Wrap your app with ThemeProvider:
   <ThemeProvider>
     <App />
   </ThemeProvider>

2. Use the theme in any component:
   const { currentTheme, setTheme, themes } = useTheme();
   
   // Change theme
   setTheme('blue');
   
   // Get current theme info
   console.log(currentTheme.displayName); // "Ocean Blue"
*/