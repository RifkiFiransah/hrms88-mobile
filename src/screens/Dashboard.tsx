import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import client from '../api/client';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { colors } from '../utils/colors';
import { getJakartaDateString } from '../utils/format';

interface MenuCardItem {
  key: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  target: string;
}

const MENU_ITEMS: MenuCardItem[] = [
  {
    key: 'absensi',
    title: 'Absensi',
    subtitle: 'Masuk & pulang GPS',
    icon: 'finger-print',
    color: '#2563EB',
    target: 'Absensi',
  },
  {
    key: 'cuti',
    title: 'Cuti / Izin',
    subtitle: 'Ajukan & cek status',
    icon: 'calendar-clear-outline',
    color: '#F59E0B',
    target: 'CutiIzin',
  },
  {
    key: 'gaji',
    title: 'Slip Gaji',
    subtitle: 'Rincian gaji bulanan',
    icon: 'wallet-outline',
    color: '#10B981',
    target: 'SlipGaji',
  },
  {
    key: 'laporan',
    title: 'Laporan Harian',
    subtitle: 'Catat aktivitas kerja',
    icon: 'document-text-outline',
    color: '#6366F1',
    target: 'LaporanHarian',
  },
  {
    key: 'jadwal',
    title: 'Jadwal Shift',
    subtitle: 'Jadwal kerja bulanan',
    icon: 'time-outline',
    color: '#06B6D4',
    target: 'JadwalShift',
  },
  {
    key: 'pengumuman',
    title: 'Pengumuman',
    subtitle: 'Info perusahaan',
    icon: 'megaphone-outline',
    color: '#F43F5E',
    target: 'Pengumuman',
  },
];

export default function Dashboard({ navigation }: any) {
  const theme = useThemeStore((s) => s.theme);
  const c = colors[theme];
  const user = useAuthStore((state) => state.user);

  const [absenToday, setAbsenToday] = useState<any>(null);
  const [jadwalToday, setJadwalToday] = useState<any>(null);
  const [monthStats, setMonthStats] = useState({
    tepatWaktu: 0,
    telat: 0,
    izinCuti: 0,
    alpha: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [userName, setUserName] = useState<string>('Karyawan');
  const [namaKantor, setNamaKantor] = useState<string>('');
  const [namaUnit, setNamaUnit] = useState<string>('');
  const [clockText, setClockText] = useState<string>('--:--:--');
  const [dateLabel, setDateLabel] = useState<string>('');
  const [greeting, setGreeting] = useState<string>('Selamat Datang');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        timeZone: 'Asia/Jakarta',
      });
      setClockText(timeStr.replace(/\./g, ':'));

      setDateLabel(
        now.toLocaleDateString('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          timeZone: 'Asia/Jakarta',
        })
      );

      const hour = Number(
        now.toLocaleTimeString('en-GB', {
          hour: '2-digit',
          hour12: false,
          timeZone: 'Asia/Jakarta',
        })
      );
      if (hour < 11) setGreeting('Selamat Pagi');
      else if (hour < 15) setGreeting('Selamat Siang');
      else if (hour < 18) setGreeting('Selamat Sore');
      else setGreeting('Selamat Malam');
    };

    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchDashboardData = useCallback(async () => {
    try {
      const storedName = await SecureStore.getItemAsync('nama_lengkap');
      const storedKantor = await SecureStore.getItemAsync('nama_kantor');
      const storedUnit = await SecureStore.getItemAsync('nama_unit');

      if (storedName) setUserName(storedName);
      else if (user?.nama) setUserName(user.nama);

      if (storedKantor) setNamaKantor(storedKantor);
      else if (user?.nama_kantor) setNamaKantor(user.nama_kantor);

      if (storedUnit) setNamaUnit(storedUnit);
      else if (user?.nama_unit) setNamaUnit(user.nama_unit);

      const idKaryawan = (await SecureStore.getItemAsync('id_karyawan')) || user?.id_karyawan;
      if (!idKaryawan) return;

      const now = new Date();
      const todayDate = getJakartaDateString(now);
      const [yyyy, mm, dd] = todayDate.split('-');
      const bulanNum = Number(mm);
      const tahunNum = Number(yyyy);

      const [absenRes, jadwalRes, bulanRes] = await Promise.allSettled([
        client.get(`/absensi-cek/${idKaryawan}/${todayDate}`),
        client.get(`/jadwal-shift/${idKaryawan}/${dd}/${mm}/${yyyy}`),
        client.get(`/absensi-bulan/${idKaryawan}/${bulanNum}/${tahunNum}`),
      ]);

      if (absenRes.status === 'fulfilled') {
        setAbsenToday(absenRes.value.data?.data || null);
      }

      if (jadwalRes.status === 'fulfilled') {
        setJadwalToday(jadwalRes.value.data?.data || null);
      }

      if (bulanRes.status === 'fulfilled') {
        const list = bulanRes.value.data?.data || [];
        const stats = { tepatWaktu: 0, telat: 0, izinCuti: 0, alpha: 0 };
        if (Array.isArray(list)) {
          list.forEach((item: any) => {
            const st = String(item.status || '').toLowerCase();
            if (st === 'telat') stats.telat++;
            else if (['izin', 'cuti', 'cuti/izin'].includes(st)) stats.izinCuti++;
            else if (['tidak absen', 'alpha'].includes(st)) stats.alpha++;
            else if (['hadir', 'tepat waktu'].includes(st)) stats.tepatWaktu++;
          });
        }
        setMonthStats(stats);
      }
    } catch (err) {
      console.warn('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      fetchDashboardData();
    }, [fetchDashboardData])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const sudahMasuk = Boolean(absenToday?.jam_masuk);
  const sudahPulang = Boolean(absenToday?.jam_pulang);
  const initial = userName.trim().charAt(0).toUpperCase() || 'K';

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: c.background }]}>
        <ActivityIndicator size="large" color={c.primary} />
        <Text style={[styles.loadingText, { color: c.textSecondary }]}>Memuat Dashboard...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.background }]}>
      <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} />
        }
      >
        {/* Hero Header */}
        <View style={[styles.heroCard, { backgroundColor: c.primary }]}>
          <View style={styles.heroTopRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.greeting}>{greeting},</Text>
              <Text style={styles.userName} numberOfLines={1}>
                {userName}
              </Text>
              <View style={styles.badgeRow}>
                {namaKantor ? (
                  <View style={styles.heroBadge}>
                    <Ionicons name="business-outline" size={12} color="#E0E7FF" />
                    <Text style={styles.heroBadgeText}>{namaKantor}</Text>
                  </View>
                ) : null}
                {namaUnit ? (
                  <View style={styles.heroBadge}>
                    <Ionicons name="briefcase-outline" size={12} color="#E0E7FF" />
                    <Text style={styles.heroBadgeText}>{namaUnit}</Text>
                  </View>
                ) : null}
              </View>
            </View>
            <TouchableOpacity
              onPress={() => navigation.navigate('Profil')}
              activeOpacity={0.8}
              style={styles.avatarCircle}
            >
              <Text style={styles.avatarInitial}>{initial}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.clockStrip}>
            <View style={{ flex: 1 }}>
              <Text style={styles.dateLabel}>{dateLabel}</Text>
            </View>
            <View style={styles.clockPill}>
              <Ionicons name="time-outline" size={14} color="#FFFFFF" />
              <Text style={styles.clockText}>{clockText} WIB</Text>
            </View>
          </View>
        </View>

        {/* Status Absensi & Shift Hari Ini */}
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={[styles.cardHeader, { borderBottomColor: c.border }]}>
            <View style={styles.cardHeaderLeft}>
              <Ionicons name="today-outline" size={20} color={c.primary} />
              <Text style={[styles.cardTitle, { color: c.text }]}>Kehadiran Hari Ini</Text>
            </View>
            {jadwalToday?.nama_shift ? (
              <View style={[styles.shiftBadge, { backgroundColor: c.primary + '1A' }]}>
                <Text style={[styles.shiftBadgeText, { color: c.primary }]}>
                  {jadwalToday.nama_shift}
                </Text>
              </View>
            ) : null}
          </View>

          {jadwalToday?.jam_masuk && jadwalToday?.jam_pulang ? (
            <Text style={[styles.shiftHours, { color: c.textSecondary }]}>
              Jam Shift: {jadwalToday.jam_masuk} — {jadwalToday.jam_pulang}
            </Text>
          ) : null}

          <View style={styles.statsRow}>
            <View style={[styles.statBox, { backgroundColor: c.background, borderColor: c.border }]}>
              <Text style={[styles.statLabel, { color: c.textSecondary }]}>Jam Masuk</Text>
              <Text style={[styles.statValue, { color: sudahMasuk ? '#10B981' : c.textSecondary }]}>
                {absenToday?.jam_masuk || '--:--'}
              </Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: c.background, borderColor: c.border }]}>
              <Text style={[styles.statLabel, { color: c.textSecondary }]}>Jam Pulang</Text>
              <Text style={[styles.statValue, { color: sudahPulang ? '#10B981' : c.textSecondary }]}>
                {absenToday?.jam_pulang || '--:--'}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.absenCta,
              {
                backgroundColor: sudahMasuk && sudahPulang ? '#10B9811A' : c.primary,
                borderColor: sudahMasuk && sudahPulang ? '#10B981' : c.primary,
                borderWidth: sudahMasuk && sudahPulang ? 1 : 0,
              },
            ]}
            onPress={() => navigation.navigate('Absensi')}
            activeOpacity={0.85}
          >
            <Ionicons
              name={sudahMasuk && sudahPulang ? 'checkmark-circle' : 'finger-print'}
              size={18}
              color={sudahMasuk && sudahPulang ? '#10B981' : '#FFFFFF'}
            />
            <Text
              style={[
                styles.absenCtaText,
                { color: sudahMasuk && sudahPulang ? '#10B981' : '#FFFFFF' },
              ]}
            >
              {!sudahMasuk
                ? 'Absen Masuk Sekarang'
                : !sudahPulang
                ? 'Absen Pulang Sekarang'
                : 'Absensi Hari Ini Selesai'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Ringkasan Bulan Ini */}
        <Text style={[styles.sectionTitle, { color: c.text }]}>Rekap Bulan Ini</Text>
        <View style={styles.summaryGrid}>
          <StatPill label="Hadir" value={monthStats.tepatWaktu} color="#10B981" c={c} />
          <StatPill label="Telat" value={monthStats.telat} color="#F59E0B" c={c} />
          <StatPill label="Cuti/Izin" value={monthStats.izinCuti} color="#3B82F6" c={c} />
          <StatPill label="Alpha" value={monthStats.alpha} color="#EF4444" c={c} />
        </View>

        {/* Menu Utama */}
        <Text style={[styles.sectionTitle, { color: c.text }]}>Menu Utama</Text>
        <View style={styles.menuGrid}>
          {MENU_ITEMS.map((item) => (
            <TouchableOpacity
              key={item.key}
              style={[styles.menuItem, { backgroundColor: c.card, borderColor: c.border }]}
              onPress={() => navigation.navigate(item.target)}
              activeOpacity={0.78}
            >
              <View style={styles.menuItemTop}>
                <View style={[styles.menuIconBg, { backgroundColor: item.color + '1F' }]}>
                  <Ionicons name={item.icon} size={24} color={item.color} />
                </View>
                <Ionicons name="chevron-forward" size={16} color={c.textSecondary} />
              </View>
              <Text style={[styles.menuText, { color: c.text }]}>{item.title}</Text>
              <Text style={[styles.menuSub, { color: c.textSecondary }]} numberOfLines={1}>
                {item.subtitle}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatPill({
  label,
  value,
  color,
  c,
}: {
  label: string;
  value: number;
  color: string;
  c: any;
}) {
  return (
    <View style={[styles.summaryItem, { backgroundColor: c.card, borderColor: c.border }]}>
      <Text style={[styles.summaryVal, { color }]}>{value}</Text>
      <Text style={[styles.summaryLbl, { color: c.textSecondary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 14 },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 36,
  },
  heroCard: {
    borderRadius: 20,
    padding: 18,
    marginBottom: 18,
    elevation: 6,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  greeting: {
    fontSize: 13,
    color: '#DBEAFE',
    fontWeight: '500',
  },
  userName: {
    fontSize: 21,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  heroBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  avatarCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  clockStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.18)',
    gap: 8,
  },
  dateLabel: {
    color: '#EFF6FF',
    fontSize: 12.5,
    fontWeight: '500',
  },
  clockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15,23,42,0.28)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  clockText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  card: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    borderBottomWidth: 1,
    paddingBottom: 10,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  shiftBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  shiftBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  shiftHours: {
    fontSize: 12.5,
    marginBottom: 10,
    fontWeight: '500',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  absenCta: {
    marginTop: 12,
    height: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  absenCtaText: {
    fontSize: 14,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 22,
  },
  summaryItem: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  summaryVal: {
    fontSize: 18,
    fontWeight: '800',
  },
  summaryLbl: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  menuItem: {
    width: '48%',
    padding: 15,
    borderRadius: 16,
    borderWidth: 1,
  },
  menuItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  menuIconBg: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuText: {
    fontSize: 15,
    fontWeight: '700',
  },
  menuSub: {
    fontSize: 11.5,
    marginTop: 3,
  },
});
