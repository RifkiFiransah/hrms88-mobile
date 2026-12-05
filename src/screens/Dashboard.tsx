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

interface MenuItem {
  key: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  tone: 'primary' | 'amber' | 'green' | 'slate' | 'teal' | 'rose';
  target: string;
}

const MENU_ITEMS: MenuItem[] = [
  { key: 'absensi', title: 'Absensi', subtitle: 'Catat masuk dan pulang', icon: 'finger-print-outline', tone: 'primary', target: 'Absensi' },
  { key: 'cuti', title: 'Cuti / Izin', subtitle: 'Ajukan dan pantau status', icon: 'calendar-clear-outline', tone: 'amber', target: 'CutiIzin' },
  { key: 'gaji', title: 'Slip Gaji', subtitle: 'Lihat rincian bulanan', icon: 'wallet-outline', tone: 'green', target: 'SlipGaji' },
  { key: 'laporan', title: 'Laporan Harian', subtitle: 'Tulis aktivitas kerja', icon: 'document-text-outline', tone: 'slate', target: 'LaporanHarian' },
  { key: 'jadwal', title: 'Jadwal Shift', subtitle: 'Cek jadwal bulan ini', icon: 'time-outline', tone: 'teal', target: 'JadwalShift' },
  { key: 'pengumuman', title: 'Pengumuman', subtitle: 'Informasi dari kantor', icon: 'megaphone-outline', tone: 'rose', target: 'Pengumuman' },
];

export default function Dashboard({ navigation }: any) {
  const theme = useThemeStore((s) => s.theme);
  const c = colors[theme];
  const user = useAuthStore((state) => state.user);

  const [absenToday, setAbsenToday] = useState<any>(null);
  const [jadwalToday, setJadwalToday] = useState<any>(null);
  const [monthStats, setMonthStats] = useState({ tepatWaktu: 0, telat: 0, izinCuti: 0, alpha: 0 });
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [userName, setUserName] = useState<string>('Karyawan');
  const [namaKantor, setNamaKantor] = useState<string>('');
  const [namaUnit, setNamaUnit] = useState<string>('');
  const [clockText, setClockText] = useState<string>('--:--:--');
  const [dateLabel, setDateLabel] = useState<string>('');
  const [greeting, setGreeting] = useState<string>('Selamat datang');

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
        now.toLocaleTimeString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' })
      );
      if (hour < 11) setGreeting('Selamat pagi');
      else if (hour < 15) setGreeting('Selamat siang');
      else if (hour < 18) setGreeting('Selamat sore');
      else setGreeting('Selamat malam');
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
      else if (user?.nama) setUserName(user?.nama || 'Karyawan');
      if (storedKantor) setNamaKantor(storedKantor);
      else if (user?.nama_kantor) setNamaKantor(user?.nama_kantor || '');
      if (storedUnit) setNamaUnit(storedUnit);
      else if (user?.nama_unit) setNamaUnit(user?.nama_unit || '');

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

      if (absenRes.status === 'fulfilled') setAbsenToday(absenRes.value?.data?.data ?? null);
      if (jadwalRes.status === 'fulfilled') setJadwalToday(jadwalRes.value?.data?.data ?? null);
      if (bulanRes.status === 'fulfilled') {
        const list = bulanRes.value?.data?.data ?? [];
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

  useFocusEffect(useCallback(() => { fetchDashboardData(); }, [fetchDashboardData]));

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const sudahMasuk = Boolean(absenToday?.jam_masuk);
  const sudahPulang = Boolean(absenToday?.jam_pulang);
  const initial = userName.trim().charAt(0).toUpperCase() || 'K';

  const toneColor = (tone: MenuItem['tone']) => {
    const map: Record<MenuItem['tone'], { fg: string; bg: string }> = {
      primary: { fg: c.primary, bg: c.primarySoft },
      amber: { fg: '#B7791F', bg: theme === 'dark' ? '#3A2E16' : '#FBF3E3' },
      green: { fg: c.success, bg: theme === 'dark' ? '#183226' : '#ECF6F1' },
      slate: { fg: '#5B6B80', bg: theme === 'dark' ? '#273241' : '#F0F3F6' },
      teal: { fg: '#2C8A96', bg: theme === 'dark' ? '#183237' : '#EDF7F8' },
      rose: { fg: '#C45E6D', bg: theme === 'dark' ? '#3A2328' : '#FAF0F2' },
    };
    return map[tone];
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: c.background }]}>
        <ActivityIndicator size="large" color={c.primary} />
        <Text style={[styles.loadingText, { color: c.textSecondary }]}>Memuat dashboard</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.background }]}>
      <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.primary} />}
      >
        <View style={styles.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.greeting, { color: c.textSecondary }]}>{greeting}</Text>
            <Text style={[styles.userName, { color: c.text }]} numberOfLines={1}>{userName}</Text>
            <Text style={[styles.workplace, { color: c.textSecondary }]} numberOfLines={1}>
              {[namaKantor, namaUnit].filter(Boolean).join('  ') || 'PT. Delapan Delapan Logistics'}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate('Profil')}
            activeOpacity={0.8}
            style={[styles.avatarCircle, { backgroundColor: c.primarySoft, borderColor: c.border }]}
            accessibilityRole="button"
            accessibilityLabel="Buka profil"
          >
            <Text style={[styles.avatarInitial, { color: c.primary }]}>{initial}</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.attendanceCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={styles.attendanceHead}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardLabel, { color: c.textSecondary }]}>Kehadiran hari ini</Text>
              <Text style={[styles.dateLabel, { color: c.text }]}>{dateLabel}</Text>
            </View>
            <View style={[styles.clockPill, { backgroundColor: c.background, borderColor: c.border }]}>
              <Ionicons name="time-outline" size={14} color={c.textSecondary} />
              <Text style={[styles.clockText, { color: c.text }]}>{clockText} WIB</Text>
            </View>
          </View>

          <View style={[styles.shiftRow, { borderColor: c.border }]}>
            <View style={styles.shiftMeta}>
              <Ionicons name="calendar-outline" size={15} color={c.textSecondary} />
              <Text style={[styles.shiftText, { color: c.textSecondary }]}>
                {jadwalToday?.nama_shift ? 'Shift ' + jadwalToday.nama_shift : 'Jadwal shift belum ditampilkan'}
              </Text>
            </View>
            {jadwalToday?.jam_masuk && jadwalToday?.jam_pulang ? (
              <Text style={[styles.shiftHours, { color: c.textSecondary }]}>
                {jadwalToday?.jam_masuk} - {jadwalToday?.jam_pulang}
              </Text>
            ) : null}
          </View>

          <View style={styles.timeRow}>
            <View style={styles.timeBlock}>
              <Text style={[styles.timeLabel, { color: c.textSecondary }]}>Masuk</Text>
              <Text style={[styles.timeValue, { color: sudahMasuk ? c.success : c.text }]}>{absenToday?.jam_masuk || '--:--'}</Text>
              <Text style={[styles.timeHint, { color: sudahMasuk ? c.success : c.textSecondary }]}>
                {sudahMasuk ? 'Tercatat' : 'Belum absen'}
              </Text>
            </View>
            <View style={[styles.timeDivider, { backgroundColor: c.border }]} />
            <View style={styles.timeBlock}>
              <Text style={[styles.timeLabel, { color: c.textSecondary }]}>Pulang</Text>
              <Text style={[styles.timeValue, { color: sudahPulang ? c.success : c.text }]}>{absenToday?.jam_pulang || '--:--'}</Text>
              <Text style={[styles.timeHint, { color: sudahPulang ? c.success : c.textSecondary }]}>
                {sudahPulang ? 'Tercatat' : sudahMasuk ? 'Belum absen' : 'Menunggu absen masuk'}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.absenCta,
              sudahMasuk && sudahPulang
                ? { backgroundColor: c.background, borderColor: c.border, borderWidth: 1 }
                : { backgroundColor: c.primary },
            ]}
            onPress={() => navigation.navigate('Absensi')}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={!sudahMasuk ? 'Buka halaman absen masuk' : !sudahPulang ? 'Buka halaman absen pulang' : 'Lihat detail absensi'}
          >
            <Ionicons
              name={sudahMasuk && sudahPulang ? 'checkmark-circle-outline' : 'finger-print-outline'}
              size={18}
              color={sudahMasuk && sudahPulang ? c.success : '#FFFFFF'}
            />
            <Text style={[styles.absenCtaText, { color: sudahMasuk && sudahPulang ? c.text : '#FFFFFF' }]}>
              {!sudahMasuk ? 'Catat absen masuk' : !sudahPulang ? 'Catat absen pulang' : 'Lihat detail absensi'}
            </Text>
            <Ionicons name="chevron-forward" size={16} color={sudahMasuk && sudahPulang ? c.textSecondary : '#FFFFFF'} />
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: c.text }]}>Rekap bulan ini</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <SummaryItem label="Hadir" value={monthStats.tepatWaktu} color={c.success} c={c} />
          <View style={[styles.summaryDivider, { backgroundColor: c.border }]} />
          <SummaryItem label="Telat" value={monthStats.telat} color={c.warning} c={c} />
          <View style={[styles.summaryDivider, { backgroundColor: c.border }]} />
          <SummaryItem label="Cuti/Izin" value={monthStats.izinCuti} color={c.primary} c={c} />
          <View style={[styles.summaryDivider, { backgroundColor: c.border }]} />
          <SummaryItem label="Alpha" value={monthStats.alpha} color={c.danger} c={c} />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: c.text }]}>Menu</Text>
        </View>
        <View style={styles.menuGrid}>
          {MENU_ITEMS.map((item) => {
            const tone = toneColor(item.tone);
            return (
              <TouchableOpacity
                key={item.key}
                style={[styles.menuItem, { backgroundColor: c.card, borderColor: c.border }]}
                onPress={() => navigation.navigate(item.target)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={`${item.title}. ${item.subtitle}`}
              >
                <View style={[styles.menuIconBg, { backgroundColor: tone.bg }]}>
                  <Ionicons name={item.icon} size={22} color={tone.fg} />
                </View>
                <Text style={[styles.menuText, { color: c.text }]}>{item.title}</Text>
                <Text style={[styles.menuSub, { color: c.textSecondary }]} numberOfLines={2}>{item.subtitle}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryItem({ label, value, color, c }: { label: string; value: number; color: string; c: any }) {
  return (
    <View style={styles.summaryItem}>
      <Text style={[styles.summaryVal, { color }]}>{value}</Text>
      <Text style={[styles.summaryLbl, { color: c.textSecondary }]}>{label}</Text>
    </View>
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
  scrollContent: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 32 },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 22, gap: 12 },
  greeting: { fontSize: 13, fontWeight: '500', marginBottom: 4, textTransform: 'capitalize' },
  userName: { fontSize: 24, fontWeight: '700', letterSpacing: -0.3 },
  workplace: { fontSize: 13, marginTop: 4 },
  avatarCircle: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { fontSize: 18, fontWeight: '700' },
  attendanceCard: { borderRadius: 16, padding: 18, borderWidth: 1, marginBottom: 24 },
  attendanceHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 14 },
  cardLabel: { fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 6 },
  dateLabel: { fontSize: 15, fontWeight: '600', lineHeight: 22, textTransform: 'capitalize' },
  clockPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  clockText: { fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  shiftRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, paddingBottom: 14, borderTopWidth: 1, gap: 8 },
  shiftMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  shiftText: { fontSize: 13, flex: 1 },
  shiftHours: { fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  timeRow: { flexDirection: 'row', alignItems: 'stretch', marginBottom: 16 },
  timeBlock: { flex: 1, paddingVertical: 4 },
  timeDivider: { width: 1, marginHorizontal: 16 },
  timeLabel: { fontSize: 12, marginBottom: 6 },
  timeValue: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  timeHint: { fontSize: 12, marginTop: 4, fontWeight: '500' },
  absenCta: { minHeight: 48, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16 },
  absenCtaText: { fontSize: 14, fontWeight: '700', flex: 1, textAlign: 'center' },
  sectionHeader: { marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  summaryCard: { flexDirection: 'row', borderRadius: 14, borderWidth: 1, paddingVertical: 14, paddingHorizontal: 6, marginBottom: 24 },
  summaryItem: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  summaryVal: { fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] },
  summaryLbl: { fontSize: 11, fontWeight: '600', marginTop: 4 },
  summaryDivider: { width: 1, alignSelf: 'stretch', marginVertical: 4 },
  menuGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  menuItem: { width: '48%', padding: 16, borderRadius: 14, borderWidth: 1, minHeight: 118, flexGrow: 1, flexBasis: '47%' },
  menuIconBg: { width: 42, height: 42, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 14 },
  menuText: { fontSize: 15, fontWeight: '700', marginBottom: 4 },
  menuSub: { fontSize: 12, lineHeight: 17 },
});