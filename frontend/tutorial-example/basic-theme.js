/* STEP 3: Basic JavaScript Theme Switching */

// Method 1: Using CSS Classes (Simple approach)
function switchThemeWithClasses(themeName) {
  const body = document.body;
  
  // Remove all existing theme classes
  body.classList.remove('theme-blue', 'theme-red', 'theme-green');
  
  // Add the new theme class
  if (themeName !== 'default') {
    body.classList.add(`theme-${themeName}`);
  }
}

// Method 2: Using JavaScript to set CSS variables (More flexible)
function switchThemeWithVariables(themeName) {
  const root = document.documentElement; // Gets <html> element
  
  // Define theme colors
  const themes = {
    default: {
      primary: '258 90% 66%',
      primaryDark: '258 90% 56%',
      background: '220 27% 8%'
    },
    blue: {
      primary: '210 100% 60%',
      primaryDark: '210 100% 50%',
      background: '220 27% 8%'
    },
    red: {
      primary: '0 84% 60%',
      primaryDark: '0 84% 50%',
      background: '220 27% 8%'
    }
  };
  
  const selectedTheme = themes[themeName] || themes.default;
  
  // Set CSS variables
  root.style.setProperty('--primary', selectedTheme.primary);
  root.style.setProperty('--primary-dark', selectedTheme.primaryDark);
  root.style.setProperty('--background', selectedTheme.background);
  
  // Update gradient
  const gradient = `linear-gradient(135deg, hsl(${selectedTheme.primary}), hsl(${selectedTheme.primaryDark}))`;
  root.style.setProperty('--gradient-primary', gradient);
}

// Method 3: With Local Storage (Persistence)
function switchThemeWithPersistence(themeName) {
  // Apply the theme
  switchThemeWithVariables(themeName);
  
  // Save to localStorage so it persists across page reloads
  localStorage.setItem('selected-theme', themeName);
}

// Load saved theme on page load
function loadSavedTheme() {
  const savedTheme = localStorage.getItem('selected-theme') || 'default';
  switchThemeWithVariables(savedTheme);
}

// Call this when page loads
window.addEventListener('DOMContentLoaded', loadSavedTheme);

// Usage examples:
// switchThemeWithClasses('blue');
// switchThemeWithVariables('red');
// switchThemeWithPersistence('blue');