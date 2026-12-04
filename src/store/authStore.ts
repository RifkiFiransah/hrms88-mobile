import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

interface AuthState {
  user: any;
  isAuthenticated: boolean;
  isLoading: boolean;
  setLogin: (token: string, user: any) => Promise<void>;
  setLogout: () => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  setLogin: async (token, user) => {
    await SecureStore.setItemAsync('token', token);
    set({ user, isAuthenticated: true, isLoading: false });
  },
  setLogout: async () => {
    await SecureStore.deleteItemAsync('token');
    await SecureStore.deleteItemAsync('id_role');
    await SecureStore.deleteItemAsync('id_user');
    await SecureStore.deleteItemAsync('id_kantor');
    await SecureStore.deleteItemAsync('id_gudang');
    await SecureStore.deleteItemAsync('id_unit');
    await SecureStore.deleteItemAsync('id_karyawan');
    await SecureStore.deleteItemAsync('nama_lengkap');
    await SecureStore.deleteItemAsync('kantor_latitude');
    await SecureStore.deleteItemAsync('kantor_longitude');
    await SecureStore.deleteItemAsync('nama_kantor');
    await SecureStore.deleteItemAsync('nama_gudang');
    await SecureStore.deleteItemAsync('nama_unit');
    set({ user: null, isAuthenticated: false, isLoading: false });
  },
  logout: async () => {
    await SecureStore.deleteItemAsync('token');
    set({ user: null, isAuthenticated: false, isLoading: false });
  },
  checkAuth: async () => {
    try {
      const token = await SecureStore.getItemAsync('token');
      if (token) {
        set({ isAuthenticated: true, isLoading: false });
      } else {
        set({ isAuthenticated: false, isLoading: false });
      }
    } catch {
      set({ isAuthenticated: false, isLoading: false });
    }
  },
}));

