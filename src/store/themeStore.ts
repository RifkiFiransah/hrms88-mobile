import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

interface ThemeState {
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => Promise<void>;
  toggleTheme: () => Promise<void>;
  loadTheme: () => Promise<void>;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: 'dark',
  setTheme: async (newTheme) => {
    await SecureStore.setItemAsync('theme', newTheme);
    set({ theme: newTheme });
  },
  toggleTheme: async () => {
    const newTheme = get().theme === 'dark' ? 'light' : 'dark';
    await SecureStore.setItemAsync('theme', newTheme);
    set({ theme: newTheme });
  },
  loadTheme: async () => {
    const savedTheme = await SecureStore.getItemAsync('theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      set({ theme: savedTheme });
    }
  },
}));
