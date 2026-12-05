import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import client from '../api/client';
import { useThemeStore } from '../store/themeStore';
import { colors } from '../utils/colors';
import { getNamaBulan } from '../utils/format';

interface JadwalItem {
  tanggal: number | string;
  bulan: number | string;
  tahun: number | string;
  nama?: string;
  nama_shift?: string;
  jam_masuk?: string;
  jam_pulang?: string;
}

const HARI_INDO = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export default function JadwalShiftScreen({ navigation }: any) {
  const theme = useThemeStore((s) => s.theme);
  const c = colors[theme];

  const [data, setData] = useState<JadwalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedWeek, setSelectedWeek] = useState<string>('all');

  const now = new Date();
  const bulanNum = now.getMonth() + 1;
  const tahunNum = now.getFullYear();
  const todayDay = now.getDate();

  const weeks = useMemo(() => {
    const lastDay = new Date(tahunNum, bulanNum, 0).getDate();
    const out: { value: string; label: string; start: number; end: number }[] = [];
    let start = 1;
    let idx = 1;
    while (start <= lastDay) {
      const end = Math.min(start + 6, lastDay);
      out.push({ value: `${start}-${end}`, label: `M${idx} (${start}-${end})`, start, end });
      start += 7;
      idx++;
    }
    return out;
  }, [bulanNum, tahunNum]);

  const removeDuplicates = (arr: JadwalItem[]): JadwalItem[] => {
    const map = new Map<string, JadwalItem>();
    arr.forEach((item) => {
      const key = `${item.tanggal}-${item.bulan}-${item.tahun}`;
      if (!map.has(key) || (item.jam_masuk && item.jam_masuk !== '00:00:00')) {
        map.set(key, item);
      }
    });
    return Array.from(map.values()).sort((a, b) => Number(a.tanggal) - Number(b.tanggal));
  };

  const fetchJadwal = useCallback(async () => {
    try {
      const idKaryawan = await SecureStore.getItemAsync('id_karyawan');
      if (!idKaryawan) return;
      const bulan = String(bulanNum).padStart(2, '0');
      const res = await client.post('/jadwal-shift/detail', {
        id_karyawan: idKaryawan,
        bulan,
        tahun: tahunNum,
      });
      if (res.data?.status === 'success' && Array.isArray(res.data?.data)) {
        setData(removeDuplicates(res.data?.data ?? []));
      } else {
        setData([]);
      }
    } catch (err) {
      console.warn('Error fetching jadwal:', err);
      setData([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [bulanNum, tahunNum]);

  useEffect(() => {
    fetchJadwal();
  }, [fetchJadwal]);

  const filtered = useMemo(() => {
    if (selectedWeek === 'all') return data;
    const [s, e] = selectedWeek.split('-').map(Number);
    return data.filter((item) => {
      const t = Number(item.tanggal);
      return t >= s && t <= e;
    });
  }, [data, selectedWeek]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.background }]}>
      <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} />

      <View style={[styles.topBar, { borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={c.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: c.text }]}>Jadwal Shift</Text>
          <Text style={[styles.headerSub, { color: c.textSecondary }]}>
            {getNamaBulan(bulanNum)} {tahunNum}
          </Text>
        </View>
      </View>

      {/* Week Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipScroll}
        contentContainerStyle={styles.chipRow}
      >
        <TouchableOpacity
          onPress={() => setSelectedWeek('all')}
          style={[
            styles.chip,
            {
              backgroundColor: selectedWeek === 'all' ? c.primary : c.card,
              borderColor: selectedWeek === 'all' ? c.primary : c.border,
            },
          ]}
        >
          <Text style={[styles.chipText, { color: selectedWeek === 'all' ? '#fff' : c.textSecondary }]}>
            Semua
          </Text>
        </TouchableOpacity>
        {weeks.map((w) => {
          const active = selectedWeek === w.value;
          return (
            <TouchableOpacity
              key={w.value}
              onPress={() => setSelectedWeek(w.value)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? c.primary : c.card,
                  borderColor: active ? c.primary : c.border,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? '#fff' : c.textSecondary }]}>
                {w.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={c.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchJadwal();
              }}
              tintColor={c.primary}
            />
          }
        >
          {filtered.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: c.card, borderColor: c.border }]}>
              <Ionicons name="calendar-outline" size={44} color={c.textSecondary} />
              <Text style={[styles.emptyTitle, { color: c.text }]}>Jadwal Belum Tersedia</Text>
              <Text style={[styles.emptyDesc, { color: c.textSecondary }]}>
                Jadwal shift Anda untuk periode ini belum diupload oleh admin.
              </Text>
            </View>
          ) : (
            filtered.map((item, idx) => {
              const tgl = Number(item.tanggal);
              const bln = Number(item.bulan);
              const thn = Number(item.tahun);
              const dateObj = new Date(thn, bln - 1, tgl);
              const dayName = HARI_INDO[dateObj.getDay()] || '';
              const isToday = tgl === todayDay && bln === bulanNum && thn === tahunNum;
              const isLibur = (item.nama_shift || '').toUpperCase().includes('LIBUR');

              return (
                <View
                  key={`${tgl}-${idx}`}
                  style={[
                    styles.card,
                    {
                      backgroundColor: c.card,
                      borderColor: isToday ? c.primary : c.border,
                      borderWidth: isToday ? 1.5 : 1,
                    },
                  ]}
                >
                  <View style={[styles.dateBox, { backgroundColor: isToday ? c.primary : c.background }]}>
                    <Text style={[styles.dateDayNum, { color: isToday ? '#fff' : c.text }]}>
                      {String(tgl).padStart(2, '0')}
                    </Text>
                    <Text style={[styles.dateDayName, { color: isToday ? '#E0E7FF' : c.textSecondary }]}>
                      {dayName.slice(0, 3)}
                    </Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <View style={styles.titleRow}>
                      <Text style={[styles.shiftTitle, { color: c.text }]}>
                        {item.nama_shift || 'Shift'}
                      </Text>
                      {isToday ? (
                        <View style={[styles.todayBadge, { backgroundColor: c.primary + '22' }]}>
                          <Text style={{ color: c.primary, fontSize: 10, fontWeight: '700' }}>
                            HARI INI
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <View style={styles.timeRow}>
                      <Ionicons
                        name="time-outline"
                        size={14}
                        color={isLibur ? '#F59E0B' : '#10B981'}
                      />
                      <Text style={[styles.timeText, { color: c.textSecondary }]}>
                        {isLibur ? 'Hari Libur' : `${item.jam_masuk || '-'} — ${item.jam_pulang || '-'}`}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  headerSub: { fontSize: 12 },
  chipScroll: { maxHeight: 54 },
  chipRow: { paddingHorizontal: 16, paddingVertical: 10, gap: 8, alignItems: 'center' },
  chip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  chipText: { fontSize: 12, fontWeight: '600' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { padding: 16, paddingBottom: 40, gap: 10 },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 32,
    alignItems: 'center',
    gap: 8,
    marginTop: 20,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginTop: 6 },
  emptyDesc: { fontSize: 13, textAlign: 'center', lineHeight: 20 },
  card: {
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  dateBox: {
    width: 52,
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateDayNum: { fontSize: 18, fontWeight: '800' },
  dateDayName: { fontSize: 11, fontWeight: '600' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  shiftTitle: { fontSize: 15, fontWeight: '700' },
  todayBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timeText: { fontSize: 13 },
});
