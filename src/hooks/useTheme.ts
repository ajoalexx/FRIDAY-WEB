import { useEffect } from 'react';
import { useSettingsStore } from '@/stores/settingsStore';

export function useThemeEffect() {
  const theme = useSettingsStore((s) => s.settings.theme);

  useEffect(() => {
    const root = document.documentElement;

    const applyTheme = (mode: 'dark' | 'light') => {
      if (mode === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    if (theme === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      applyTheme(media.matches ? 'dark' : 'light');

      const handleChange = (e: MediaQueryListEvent) => {
        applyTheme(e.matches ? 'dark' : 'light');
      };
      media.addEventListener('change', handleChange);
      return () => media.removeEventListener('change', handleChange);
    }

    applyTheme(theme);
  }, [theme]);
}
