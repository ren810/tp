import React, { createContext, useContext, useEffect, useState } from 'react';

export interface Theme {
  name: string;
  displayName: string;
  colors: {
    primary: string;
    primaryDark: string;
    primaryForeground: string;
    background: string;
    backgroundSecondary: string;
    backgroundTertiary: string;
    card: string;
    cardSecondary: string;
    foreground: string;
    muted: string;
    mutedForeground: string;
    accent: string;
    accentForeground: string;
    destructive: string;
    destructiveForeground: string;
    border: string;
    input: string;
    ring: string;
  };
  gradients: {
    primary: string;
    background: string;
    card: string;
    hero: string;
  };
  shadows: {
    glow: string;
    stream: string;
  };
}

// Define all available themes
export const themes: Theme[] = [
  {
    name: 'default',
    displayName: 'Default',
    colors: {
      primary: '258 90% 66%',
      primaryDark: '258 90% 56%',
      primaryForeground: '210 40% 98%',
      background: '220 27% 8%',
      backgroundSecondary: '220 27% 12%',
      backgroundTertiary: '220 27% 16%',
      card: '220 27% 12%',
      cardSecondary: '220 27% 16%',
      foreground: '210 40% 98%',
      muted: '215 27.9% 16.9%',
      mutedForeground: '217.9 10.6% 64.9%',
      accent: '215 27.9% 16.9%',
      accentForeground: '210 40% 98%',
      destructive: '0 84.2% 60.2%',
      destructiveForeground: '210 40% 98%',
      border: '215 27.9% 16.9%',
      input: '215 27.9% 16.9%',
      ring: '258 90% 66%',
    },
    gradients: {
      primary: 'linear-gradient(135deg, hsl(258 90% 66%) 0%, hsl(258 90% 56%) 100%)',
      background: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(220 27% 12%) 100%)',
      card: 'linear-gradient(135deg, hsl(220 27% 12%) 0%, hsl(220 27% 16%) 100%)',
      hero: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(258 90% 20%) 100%)',
    },
    shadows: {
      glow: '0 0 20px hsl(258 90% 66% / 0.3)',
      stream: '0 4px 32px hsl(220 27% 8% / 0.5)',
    },
  },
  {
    name: 'classic',
    displayName: 'Classic',
    colors: {
      primary: '240 100% 70%',
      primaryDark: '240 100% 60%',
      primaryForeground: '210 40% 98%',
      background: '220 27% 8%',
      backgroundSecondary: '220 27% 12%',
      backgroundTertiary: '220 27% 16%',
      card: '220 27% 12%',
      cardSecondary: '220 27% 16%',
      foreground: '210 40% 98%',
      muted: '215 27.9% 16.9%',
      mutedForeground: '217.9 10.6% 64.9%',
      accent: '215 27.9% 16.9%',
      accentForeground: '210 40% 98%',
      destructive: '0 84.2% 60.2%',
      destructiveForeground: '210 40% 98%',
      border: '215 27.9% 16.9%',
      input: '215 27.9% 16.9%',
      ring: '240 100% 70%',
    },
    gradients: {
      primary: 'linear-gradient(135deg, hsl(240 100% 70%) 0%, hsl(240 100% 60%) 100%)',
      background: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(220 27% 12%) 100%)',
      card: 'linear-gradient(135deg, hsl(220 27% 12%) 0%, hsl(220 27% 16%) 100%)',
      hero: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(240 100% 20%) 100%)',
    },
    shadows: {
      glow: '0 0 20px hsl(240 100% 70% / 0.3)',
      stream: '0 4px 32px hsl(220 27% 8% / 0.5)',
    },
  },
  {
    name: 'blue',
    displayName: 'Blue',
    colors: {
      primary: '210 100% 60%',
      primaryDark: '210 100% 50%',
      primaryForeground: '210 40% 98%',
      background: '220 27% 8%',
      backgroundSecondary: '220 27% 12%',
      backgroundTertiary: '220 27% 16%',
      card: '220 27% 12%',
      cardSecondary: '220 27% 16%',
      foreground: '210 40% 98%',
      muted: '215 27.9% 16.9%',
      mutedForeground: '217.9 10.6% 64.9%',
      accent: '215 27.9% 16.9%',
      accentForeground: '210 40% 98%',
      destructive: '0 84.2% 60.2%',
      destructiveForeground: '210 40% 98%',
      border: '215 27.9% 16.9%',
      input: '215 27.9% 16.9%',
      ring: '210 100% 60%',
    },
    gradients: {
      primary: 'linear-gradient(135deg, hsl(210 100% 60%) 0%, hsl(210 100% 50%) 100%)',
      background: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(220 27% 12%) 100%)',
      card: 'linear-gradient(135deg, hsl(220 27% 12%) 0%, hsl(220 27% 16%) 100%)',
      hero: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(210 100% 20%) 100%)',
    },
    shadows: {
      glow: '0 0 20px hsl(210 100% 60% / 0.3)',
      stream: '0 4px 32px hsl(220 27% 8% / 0.5)',
    },
  },
  {
    name: 'teal',
    displayName: 'Teal',
    colors: {
      primary: '180 100% 50%',
      primaryDark: '180 100% 40%',
      primaryForeground: '210 40% 98%',
      background: '220 27% 8%',
      backgroundSecondary: '220 27% 12%',
      backgroundTertiary: '220 27% 16%',
      card: '220 27% 12%',
      cardSecondary: '220 27% 16%',
      foreground: '210 40% 98%',
      muted: '215 27.9% 16.9%',
      mutedForeground: '217.9 10.6% 64.9%',
      accent: '215 27.9% 16.9%',
      accentForeground: '210 40% 98%',
      destructive: '0 84.2% 60.2%',
      destructiveForeground: '210 40% 98%',
      border: '215 27.9% 16.9%',
      input: '215 27.9% 16.9%',
      ring: '180 100% 50%',
    },
    gradients: {
      primary: 'linear-gradient(135deg, hsl(180 100% 50%) 0%, hsl(180 100% 40%) 100%)',
      background: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(220 27% 12%) 100%)',
      card: 'linear-gradient(135deg, hsl(220 27% 12%) 0%, hsl(220 27% 16%) 100%)',
      hero: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(180 100% 20%) 100%)',
    },
    shadows: {
      glow: '0 0 20px hsl(180 100% 50% / 0.3)',
      stream: '0 4px 32px hsl(220 27% 8% / 0.5)',
    },
  },
  {
    name: 'red',
    displayName: 'Red',
    colors: {
      primary: '0 84% 60%',
      primaryDark: '0 84% 50%',
      primaryForeground: '210 40% 98%',
      background: '220 27% 8%',
      backgroundSecondary: '220 27% 12%',
      backgroundTertiary: '220 27% 16%',
      card: '220 27% 12%',
      cardSecondary: '220 27% 16%',
      foreground: '210 40% 98%',
      muted: '215 27.9% 16.9%',
      mutedForeground: '217.9 10.6% 64.9%',
      accent: '215 27.9% 16.9%',
      accentForeground: '210 40% 98%',
      destructive: '0 84.2% 60.2%',
      destructiveForeground: '210 40% 98%',
      border: '215 27.9% 16.9%',
      input: '215 27.9% 16.9%',
      ring: '0 84% 60%',
    },
    gradients: {
      primary: 'linear-gradient(135deg, hsl(0 84% 60%) 0%, hsl(0 84% 50%) 100%)',
      background: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(220 27% 12%) 100%)',
      card: 'linear-gradient(135deg, hsl(220 27% 12%) 0%, hsl(220 27% 16%) 100%)',
      hero: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(0 84% 20%) 100%)',
    },
    shadows: {
      glow: '0 0 20px hsl(0 84% 60% / 0.3)',
      stream: '0 4px 32px hsl(220 27% 8% / 0.5)',
    },
  },
  {
    name: 'green',
    displayName: 'Green',
    colors: {
      primary: '120 100% 40%',
      primaryDark: '120 100% 30%',
      primaryForeground: '210 40% 98%',
      background: '220 27% 8%',
      backgroundSecondary: '220 27% 12%',
      backgroundTertiary: '220 27% 16%',
      card: '220 27% 12%',
      cardSecondary: '220 27% 16%',
      foreground: '210 40% 98%',
      muted: '215 27.9% 16.9%',
      mutedForeground: '217.9 10.6% 64.9%',
      accent: '215 27.9% 16.9%',
      accentForeground: '210 40% 98%',
      destructive: '0 84.2% 60.2%',
      destructiveForeground: '210 40% 98%',
      border: '215 27.9% 16.9%',
      input: '215 27.9% 16.9%',
      ring: '120 100% 40%',
    },
    gradients: {
      primary: 'linear-gradient(135deg, hsl(120 100% 40%) 0%, hsl(120 100% 30%) 100%)',
      background: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(220 27% 12%) 100%)',
      card: 'linear-gradient(135deg, hsl(220 27% 12%) 0%, hsl(220 27% 16%) 100%)',
      hero: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(120 100% 15%) 100%)',
    },
    shadows: {
      glow: '0 0 20px hsl(120 100% 40% / 0.3)',
      stream: '0 4px 32px hsl(220 27% 8% / 0.5)',
    },
  },
  {
    name: 'forest',
    displayName: 'Forest',
    colors: {
      primary: '150 80% 35%',
      primaryDark: '150 80% 25%',
      primaryForeground: '210 40% 98%',
      background: '220 27% 8%',
      backgroundSecondary: '220 27% 12%',
      backgroundTertiary: '220 27% 16%',
      card: '220 27% 12%',
      cardSecondary: '220 27% 16%',
      foreground: '210 40% 98%',
      muted: '215 27.9% 16.9%',
      mutedForeground: '217.9 10.6% 64.9%',
      accent: '215 27.9% 16.9%',
      accentForeground: '210 40% 98%',
      destructive: '0 84.2% 60.2%',
      destructiveForeground: '210 40% 98%',
      border: '215 27.9% 16.9%',
      input: '215 27.9% 16.9%',
      ring: '150 80% 35%',
    },
    gradients: {
      primary: 'linear-gradient(135deg, hsl(150 80% 35%) 0%, hsl(150 80% 25%) 100%)',
      background: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(220 27% 12%) 100%)',
      card: 'linear-gradient(135deg, hsl(220 27% 12%) 0%, hsl(220 27% 16%) 100%)',
      hero: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(150 80% 15%) 100%)',
    },
    shadows: {
      glow: '0 0 20px hsl(150 80% 35% / 0.3)',
      stream: '0 4px 32px hsl(220 27% 8% / 0.5)',
    },
  },
  {
    name: 'pink',
    displayName: 'Pink',
    colors: {
      primary: '330 100% 70%',
      primaryDark: '330 100% 60%',
      primaryForeground: '210 40% 98%',
      background: '220 27% 8%',
      backgroundSecondary: '220 27% 12%',
      backgroundTertiary: '220 27% 16%',
      card: '220 27% 12%',
      cardSecondary: '220 27% 16%',
      foreground: '210 40% 98%',
      muted: '215 27.9% 16.9%',
      mutedForeground: '217.9 10.6% 64.9%',
      accent: '215 27.9% 16.9%',
      accentForeground: '210 40% 98%',
      destructive: '0 84.2% 60.2%',
      destructiveForeground: '210 40% 98%',
      border: '215 27.9% 16.9%',
      input: '215 27.9% 16.9%',
      ring: '330 100% 70%',
    },
    gradients: {
      primary: 'linear-gradient(135deg, hsl(330 100% 70%) 0%, hsl(330 100% 60%) 100%)',
      background: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(220 27% 12%) 100%)',
      card: 'linear-gradient(135deg, hsl(220 27% 12%) 0%, hsl(220 27% 16%) 100%)',
      hero: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(330 100% 20%) 100%)',
    },
    shadows: {
      glow: '0 0 20px hsl(330 100% 70% / 0.3)',
      stream: '0 4px 32px hsl(220 27% 8% / 0.5)',
    },
  },
  {
    name: 'ember',
    displayName: 'Ember',
    colors: {
      primary: '20 100% 60%',
      primaryDark: '20 100% 50%',
      primaryForeground: '210 40% 98%',
      background: '220 27% 8%',
      backgroundSecondary: '220 27% 12%',
      backgroundTertiary: '220 27% 16%',
      card: '220 27% 12%',
      cardSecondary: '220 27% 16%',
      foreground: '210 40% 98%',
      muted: '215 27.9% 16.9%',
      mutedForeground: '217.9 10.6% 64.9%',
      accent: '215 27.9% 16.9%',
      accentForeground: '210 40% 98%',
      destructive: '0 84.2% 60.2%',
      destructiveForeground: '210 40% 98%',
      border: '215 27.9% 16.9%',
      input: '215 27.9% 16.9%',
      ring: '20 100% 60%',
    },
    gradients: {
      primary: 'linear-gradient(135deg, hsl(20 100% 60%) 0%, hsl(20 100% 50%) 100%)',
      background: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(220 27% 12%) 100%)',
      card: 'linear-gradient(135deg, hsl(220 27% 12%) 0%, hsl(220 27% 16%) 100%)',
      hero: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(20 100% 20%) 100%)',
    },
    shadows: {
      glow: '0 0 20px hsl(20 100% 60% / 0.3)',
      stream: '0 4px 32px hsl(220 27% 8% / 0.5)',
    },
  },
  {
    name: 'acid',
    displayName: 'Acid',
    colors: {
      primary: '280 100% 60%',
      primaryDark: '280 100% 50%',
      primaryForeground: '210 40% 98%',
      background: '220 27% 8%',
      backgroundSecondary: '220 27% 12%',
      backgroundTertiary: '220 27% 16%',
      card: '220 27% 12%',
      cardSecondary: '220 27% 16%',
      foreground: '210 40% 98%',
      muted: '215 27.9% 16.9%',
      mutedForeground: '217.9 10.6% 64.9%',
      accent: '215 27.9% 16.9%',
      accentForeground: '210 40% 98%',
      destructive: '0 84.2% 60.2%',
      destructiveForeground: '210 40% 98%',
      border: '215 27.9% 16.9%',
      input: '215 27.9% 16.9%',
      ring: '280 100% 60%',
    },
    gradients: {
      primary: 'linear-gradient(135deg, hsl(280 100% 60%) 0%, hsl(280 100% 50%) 100%)',
      background: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(220 27% 12%) 100%)',
      card: 'linear-gradient(135deg, hsl(220 27% 12%) 0%, hsl(220 27% 16%) 100%)',
      hero: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(280 100% 20%) 100%)',
    },
    shadows: {
      glow: '0 0 20px hsl(280 100% 60% / 0.3)',
      stream: '0 4px 32px hsl(220 27% 8% / 0.5)',
    },
  },
  {
    name: 'spark',
    displayName: 'Spark',
    colors: {
      primary: '200 100% 60%',
      primaryDark: '200 100% 50%',
      primaryForeground: '210 40% 98%',
      background: '220 27% 8%',
      backgroundSecondary: '220 27% 12%',
      backgroundTertiary: '220 27% 16%',
      card: '220 27% 12%',
      cardSecondary: '220 27% 16%',
      foreground: '210 40% 98%',
      muted: '215 27.9% 16.9%',
      mutedForeground: '217.9 10.6% 64.9%',
      accent: '215 27.9% 16.9%',
      accentForeground: '210 40% 98%',
      destructive: '0 84.2% 60.2%',
      destructiveForeground: '210 40% 98%',
      border: '215 27.9% 16.9%',
      input: '215 27.9% 16.9%',
      ring: '200 100% 60%',
    },
    gradients: {
      primary: 'linear-gradient(135deg, hsl(200 100% 60%) 0%, hsl(200 100% 50%) 100%)',
      background: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(220 27% 12%) 100%)',
      card: 'linear-gradient(135deg, hsl(220 27% 12%) 0%, hsl(220 27% 16%) 100%)',
      hero: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(200 100% 20%) 100%)',
    },
    shadows: {
      glow: '0 0 20px hsl(200 100% 60% / 0.3)',
      stream: '0 4px 32px hsl(220 27% 8% / 0.5)',
    },
  },
  {
    name: 'noir',
    displayName: 'Noir',
    colors: {
      primary: '220 27% 20%',
      primaryDark: '220 27% 15%',
      primaryForeground: '210 40% 98%',
      background: '220 27% 8%',
      backgroundSecondary: '220 27% 12%',
      backgroundTertiary: '220 27% 16%',
      card: '220 27% 12%',
      cardSecondary: '220 27% 16%',
      foreground: '210 40% 98%',
      muted: '215 27.9% 16.9%',
      mutedForeground: '217.9 10.6% 64.9%',
      accent: '215 27.9% 16.9%',
      accentForeground: '210 40% 98%',
      destructive: '0 84.2% 60.2%',
      destructiveForeground: '210 40% 98%',
      border: '215 27.9% 16.9%',
      input: '215 27.9% 16.9%',
      ring: '220 27% 20%',
    },
    gradients: {
      primary: 'linear-gradient(135deg, hsl(220 27% 20%) 0%, hsl(220 27% 15%) 100%)',
      background: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(220 27% 12%) 100%)',
      card: 'linear-gradient(135deg, hsl(220 27% 12%) 0%, hsl(220 27% 16%) 100%)',
      hero: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(220 27% 20%) 100%)',
    },
    shadows: {
      glow: '0 0 20px hsl(220 27% 20% / 0.3)',
      stream: '0 4px 32px hsl(220 27% 8% / 0.5)',
    },
  },
  {
    name: 'gray',
    displayName: 'Gray',
    colors: {
      primary: '220 10% 50%',
      primaryDark: '220 10% 40%',
      primaryForeground: '210 40% 98%',
      background: '220 27% 8%',
      backgroundSecondary: '220 27% 12%',
      backgroundTertiary: '220 27% 16%',
      card: '220 27% 12%',
      cardSecondary: '220 27% 16%',
      foreground: '210 40% 98%',
      muted: '215 27.9% 16.9%',
      mutedForeground: '217.9 10.6% 64.9%',
      accent: '215 27.9% 16.9%',
      accentForeground: '210 40% 98%',
      destructive: '0 84.2% 60.2%',
      destructiveForeground: '210 40% 98%',
      border: '215 27.9% 16.9%',
      input: '215 27.9% 16.9%',
      ring: '220 10% 50%',
    },
    gradients: {
      primary: 'linear-gradient(135deg, hsl(220 10% 50%) 0%, hsl(220 10% 40%) 100%)',
      background: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(220 27% 12%) 100%)',
      card: 'linear-gradient(135deg, hsl(220 27% 12%) 0%, hsl(220 27% 16%) 100%)',
      hero: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(220 10% 20%) 100%)',
    },
    shadows: {
      glow: '0 0 20px hsl(220 10% 50% / 0.3)',
      stream: '0 4px 32px hsl(220 27% 8% / 0.5)',
    },
  },
  {
    name: 'mocha',
    displayName: 'Mocha',
    colors: {
      primary: '30 40% 50%',
      primaryDark: '30 40% 40%',
      primaryForeground: '210 40% 98%',
      background: '220 27% 8%',
      backgroundSecondary: '220 27% 12%',
      backgroundTertiary: '220 27% 16%',
      card: '220 27% 12%',
      cardSecondary: '220 27% 16%',
      foreground: '210 40% 98%',
      muted: '215 27.9% 16.9%',
      mutedForeground: '217.9 10.6% 64.9%',
      accent: '215 27.9% 16.9%',
      accentForeground: '210 40% 98%',
      destructive: '0 84.2% 60.2%',
      destructiveForeground: '210 40% 98%',
      border: '215 27.9% 16.9%',
      input: '215 27.9% 16.9%',
      ring: '30 40% 50%',
    },
    gradients: {
      primary: 'linear-gradient(135deg, hsl(30 40% 50%) 0%, hsl(30 40% 40%) 100%)',
      background: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(220 27% 12%) 100%)',
      card: 'linear-gradient(135deg, hsl(220 27% 12%) 0%, hsl(220 27% 16%) 100%)',
      hero: 'linear-gradient(135deg, hsl(220 27% 8%) 0%, hsl(30 40% 20%) 100%)',
    },
    shadows: {
      glow: '0 0 20px hsl(30 40% 50% / 0.3)',
      stream: '0 4px 32px hsl(220 27% 8% / 0.5)',
    },
  },
];

interface ThemeContextType {
  currentTheme: Theme;
  setTheme: (themeName: string) => void;
  themes: Theme[];
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

interface ThemeProviderProps {
  children: React.ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [currentTheme, setCurrentTheme] = useState<Theme>(() => {
    // Load saved theme from localStorage or default to 'default'
    const savedTheme = localStorage.getItem('streamwatch-theme');
    return themes.find(theme => theme.name === savedTheme) || themes[0];
  });

  const setTheme = (themeName: string) => {
    const theme = themes.find(t => t.name === themeName);
    if (theme) {
      setCurrentTheme(theme);
      localStorage.setItem('streamwatch-theme', themeName);
      applyThemeToDOM(theme);
    }
  };

  const applyThemeToDOM = (theme: Theme) => {
    const root = document.documentElement;
    
    // Apply color variables
    Object.entries(theme.colors).forEach(([key, value]) => {
      root.style.setProperty(`--${key}`, value);
    });
    
    // Apply gradient variables
    Object.entries(theme.gradients).forEach(([key, value]) => {
      root.style.setProperty(`--gradient-${key}`, value);
    });
    
    // Apply shadow variables
    Object.entries(theme.shadows).forEach(([key, value]) => {
      root.style.setProperty(`--shadow-${key}`, value);
    });
  };

  useEffect(() => {
    // Apply theme on mount and when theme changes
    applyThemeToDOM(currentTheme);
  }, [currentTheme]);

  return (
    <ThemeContext.Provider value={{ currentTheme, setTheme, themes }}>
      {children}
    </ThemeContext.Provider>
  );
};