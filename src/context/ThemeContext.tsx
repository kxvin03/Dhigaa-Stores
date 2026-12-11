'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { DEFAULT_THEME, themeCssVars, type StoreTheme } from '@/lib/storeConfigShared';

export interface ThemeState extends StoreTheme {
  isDarkMode: boolean;
}

interface ThemeContextType {
  theme: ThemeState;
  /** Live preview only; persist through PATCH /api/admin/store-config. */
  updateTheme: (newTheme: Partial<StoreTheme>) => void;
  toggleDarkMode: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({
  initialTheme = DEFAULT_THEME,
  children,
}: {
  initialTheme?: StoreTheme;
  children: React.ReactNode;
}) {
  const [theme, setTheme] = useState<ThemeState>({ ...initialTheme, isDarkMode: false });
  // The saved theme is already applied server-side (<style> in the root layout);
  // only write inline variables once someone previews a change, so nothing flashes.
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (previewing) {
      const vars = themeCssVars(theme);
      for (const key of Object.keys(vars)) root.style.setProperty(key, vars[key]);
    }

    if (theme.isDarkMode) {
      root.classList.add('dark');
      root.style.setProperty('--color-bg', '#1B1512');
      root.style.setProperty('--color-fg', '#F5EEE2');
    } else {
      root.classList.remove('dark');
      root.style.setProperty('--color-bg', '#FDFCFA');
      root.style.setProperty('--color-fg', '#2B211C');
    }
  }, [theme, previewing]);

  const updateTheme = (newSettings: Partial<StoreTheme>) => {
    setPreviewing(true);
    setTheme((prev) => ({ ...prev, ...newSettings }));
  };

  const toggleDarkMode = () => {
    setTheme((prev) => ({ ...prev, isDarkMode: !prev.isDarkMode }));
  };

  return (
    <ThemeContext.Provider value={{ theme, updateTheme, toggleDarkMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within a ThemeProvider');
  return context;
}
