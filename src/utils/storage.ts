import * as SecureStore from 'expo-secure-store';

/**
 * Utility pengganti localStorage untuk React Native / Expo (menggunakan SecureStore)
 */
export const getStorageItem = async (key: string): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(key);
  } catch (error) {
    console.error(`Error getting key "${key}" from SecureStore:`, error);
    return null;
  }
};

export const setStorageItem = async (key: string, value: string): Promise<void> => {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch (error) {
    console.error(`Error setting key "${key}" in SecureStore:`, error);
  }
};

export const removeStorageItem = async (key: string): Promise<void> => {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch (error) {
    console.error(`Error deleting key "${key}" from SecureStore:`, error);
  }
};

export const clearAuthStorage = async (): Promise<void> => {
  const keys = [
    'token',
    'id_role',
    'id_user',
    'id_kantor',
    'id_gudang',
    'id_unit',
    'id_karyawan',
    'nama_lengkap',
    'kantor_latitude',
    'kantor_longitude',
    'nama_kantor',
    'nama_gudang',
    'nama_unit',
  ];
  for (const key of keys) {
    await SecureStore.deleteItemAsync(key).catch(() => {});
  }
};
