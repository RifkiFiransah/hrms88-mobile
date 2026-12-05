import React, { useEffect } from 'react';
import { ActivityIndicator, View, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { colors } from '../utils/colors';
import LoginScreen from '../screens/LoginScreen';
import DashboardScreen from '../screens/Dashboard';
import AbsensiScreen from '../screens/AbsensiScreen';
import ProfileScreen from '../screens/Profile';
import CutiIzinScreen from '../screens/CutiIzinScreen';
import SlipGajiScreen from '../screens/SlipGajiScreen';
import LaporanHarianScreen from '../screens/LaporanHarianScreen';
import JadwalShiftScreen from '../screens/JadwalShiftScreen';
import PengumumanScreen from '../screens/PengumumanScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

export function MainTabs() {
  const theme = useThemeStore((s) => s.theme);
  const c = colors[theme];
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'android' ? 10 : 0);

  return (
    <Tab.Navigator
      id="MainTabs"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.textSecondary,
        tabBarStyle: {
          backgroundColor: c.card,
          borderTopColor: c.border,
          height: (Platform.OS === 'ios' ? 58 : 64) + bottomInset,
          paddingBottom: bottomInset,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home-outline';

          if (route.name === 'Dashboard') {
            iconName = focused ? 'grid' : 'grid-outline';
          } else if (route.name === 'Absensi') {
            iconName = focused ? 'finger-print' : 'finger-print-outline';
          } else if (route.name === 'Profil') {
            iconName = focused ? 'person' : 'person-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Absensi" component={AbsensiScreen} />
      <Tab.Screen name="Profil" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { isAuthenticated, isLoading, checkAuth } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, []);

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: '#111827' }]}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  return (
    <Stack.Navigator id="RootStack" screenOptions={{ headerShown: false }}>
      {isAuthenticated ? (
        <>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen name="CutiIzin" component={CutiIzinScreen} />
          <Stack.Screen name="SlipGaji" component={SlipGajiScreen} />
          <Stack.Screen name="LaporanHarian" component={LaporanHarianScreen} />
          <Stack.Screen name="JadwalShift" component={JadwalShiftScreen} />
          <Stack.Screen name="Pengumuman" component={PengumumanScreen} />
        </>
      ) : (
        <Stack.Screen name="Login" component={LoginScreen} />
      )}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F172A',
  },
});
