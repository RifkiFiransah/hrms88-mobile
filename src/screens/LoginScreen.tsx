import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  // SafeAreaView,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import client from '../api/client';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { colors } from '../utils/colors';

export default function LoginScreen() {
  const c = colors[useThemeStore((s) => s.theme)];
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const setLogin = useAuthStore((state) => state.setLogin);

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert('Peringatan', 'Silakan isi username dan password Anda');
      return;
    }

    setIsLoading(true);

    try {
      const response = await client.post('/login', {
        username: username.trim(),
        password: password.trim(),
      });

      console.log('Response Login:', response.data);

      const token = response.data.token || response.data.data?.token;
      const userData = response.data.data || {};

      if (!token) {
        throw new Error('Token tidak ditemukan dari respon server');
      }

      // Simpan semua variabel ke SecureStore sesuai implementasi web
      await SecureStore.setItemAsync('token', token);
      if (userData.role) await SecureStore.setItemAsync('id_role', String(userData.role));
      if (userData.id_user) await SecureStore.setItemAsync('id_user', String(userData.id_user));
      if (userData.id_kantor) await SecureStore.setItemAsync('id_kantor', String(userData.id_kantor));
      if (userData.id_gudang) await SecureStore.setItemAsync('id_gudang', String(userData.id_gudang ?? ''));
      // if (userData.id_unit) await SecureStore.setItemAsync('id_unit', String(userData.id_unit ?? ''));
      if (userData.id_karyawan) await SecureStore.setItemAsync('id_karyawan', String(userData.id_karyawan));
      if (userData.nama) await SecureStore.setItemAsync('nama_lengkap', String(userData.nama));
      if (userData.latitude) await SecureStore.setItemAsync('kantor_latitude', String(userData.latitude));
      if (userData.longitude) await SecureStore.setItemAsync('kantor_longitude', String(userData.longitude));
      if (userData.nama_kantor) await SecureStore.setItemAsync('nama_kantor', String(userData.nama_kantor));
      if (userData.nama_gudang) await SecureStore.setItemAsync('nama_gudang', String(userData.nama_gudang ?? ''));
      if (userData.nama_unit) await SecureStore.setItemAsync('nama_unit', String(userData.nama_unit ?? ''));

      // Update state di Zustand store
      await setLogin(token, userData);

      Alert.alert(
        'Login Berhasil!',
        `Selamat datang, ${userData.nama || username}`,
        [{ text: 'OK' }]
      );
    } catch (error: any) {
      console.error('Error Login:', error);
      const errorMessage =
        error.response?.data?.message ||
        'Periksa kembali username dan password Anda';
      Alert.alert('Login Gagal', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.background }]}>
      <StatusBar barStyle={useThemeStore.getState().theme === 'dark' ? 'light-content' : 'dark-content'} />
      <ImageBackground
        source={require('../../assets/logos/kantorarmada.png')}
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        {/* Overlay agar form login tetap terbaca jelas */}
        <View style={[styles.overlay, { backgroundColor: c.background + 'BF' }]} />

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* Header Card */}
            <View style={[styles.cardContainer, { backgroundColor: c.card, borderColor: c.border }]}>
              <View style={styles.logoContainer}>
                <Image
                  source={require('../../assets/logos/delapanlogo.png')}
                  style={styles.logo}
                  resizeMode="contain"
                />
              </View>

              <Text style={[styles.title, { color: c.text }]}>Selamat Datang</Text>
              <Text style={[styles.subtitle, { color: c.textSecondary }]}>Human Resource Management System</Text>

              {/* Form */}
              <View style={styles.form}>
                {/* Username Field */}
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: c.text }]}>
                    <Ionicons name="person-outline" size={16} color={c.primary} /> Username
                  </Text>
                  <View style={[styles.inputWrapper, { backgroundColor: c.background, borderColor: c.border }]}>
                    <Ionicons name="person-circle-outline" size={20} color={c.textSecondary} style={styles.inputIcon} />
                    <TextInput
                      style={[styles.input, { color: c.text }]}
                      placeholder="Masukkan username Anda"
                      placeholderTextColor={c.textSecondary}
                      value={username}
                      onChangeText={setUsername}
                      autoCapitalize="none"
                      maxLength={20}
                    />
                  </View>
                </View>

                {/* Password Field */}
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: c.text }]}>
                    <Ionicons name="lock-closed-outline" size={16} color={c.primary} /> Password
                  </Text>
                  <View style={[styles.inputWrapper, { backgroundColor: c.background, borderColor: c.border }]}>
                    <Ionicons name="lock-closed-outline" size={20} color={c.textSecondary} style={styles.inputIcon} />
                    <TextInput
                      style={[styles.input, { color: c.text }]}
                      placeholder="Masukkan password Anda"
                      placeholderTextColor={c.textSecondary}
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!showPassword}
                      maxLength={20}
                    />
                    <TouchableOpacity
                      style={styles.eyeIconContainer}
                      onPress={() => setShowPassword(!showPassword)}
                    >
                      <Ionicons
                        name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                        size={20}
                        color={c.textSecondary}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Submit Button */}
                <TouchableOpacity
                  style={[styles.button, isLoading && styles.buttonDisabled, { backgroundColor: c.primary }]}
                  onPress={handleLogin}
                  disabled={isLoading}
                  activeOpacity={0.8}
                >
                  {isLoading ? (
                    <View style={styles.loadingWrapper}>
                      <ActivityIndicator color="#FFFFFF" size="small" />
                      <Text style={styles.buttonText}>Memproses...</Text>
                    </View>
                  ) : (
                    <View style={styles.buttonInner}>
                      <Ionicons name="log-in-outline" size={22} color="#FFFFFF" style={{ marginRight: 8 }} />
                      <Text style={styles.buttonText}>Login</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>

              {/* Footer */}
              <View style={[styles.footer, { borderTopColor: c.border }]}>
                <Text style={[styles.footerText, { color: c.textSecondary }]}>
                  © PT. Delapan Delapan Logistics x KP 56 FKOM UNIKU
                </Text>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  cardContainer: {
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 10,
    borderWidth: 1,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 8,
  },
  logo: {
    width: 220,
    height: 90,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 28,
  },
  form: {
    width: '100%',
  },
  inputGroup: {
    marginBottom: 18,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 50,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 16,
  },
  eyeIconContainer: {
    padding: 6,
  },
  button: {
    borderRadius: 12,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loadingWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  footer: {
    marginTop: 28,
    borderTopWidth: 1,
    paddingTop: 16,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    textAlign: 'center',
  },
});
