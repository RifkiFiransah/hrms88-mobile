import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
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
import { formatRupiah, formatTanggalIndo, getNamaBulan } from '../utils/format';

interface GajiItem {
  id_gaji: number | string;
  id_karyawan: number | string;
  bulan_gaji: number;
  tahun_gaji: number;
  tanggal_gaji?: string;
  gaji_pokok?: number | string;
  gaji_bonus?: number | string;
  gaji_lembur?: number | string;
  potongan_telat?: number | string;
  total_gaji?: number | string;
  nip?: string;
  nama?: string;
  nama_kantor?: string;
  nama_gudang?: string;
  nama_unit?: string;
}

export default function SlipGajiScreen({ navigation }: any) {
  const theme = useThemeStore((s) => s.theme);
  const c = colors[theme];

  const [list, setList] = useState<GajiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedGaji, setSelectedGaji] = useState<GajiItem | null>(null);

  const fetchGajiList = useCallback(async () => {
    try {
      const idKaryawan = await SecureStore.getItemAsync('id_karyawan');
      if (!idKaryawan) return;
      const res = await client.get(`/gaji/karyawan/${idKaryawan}`);
      const rows = res.data?.data || res.data || [];
      setList(Array.isArray(rows) ? rows : []);
    } catch (err) {
      console.warn('Error fetching slip gaji:', err);
      Alert.alert('Gagal', 'Tidak dapat memuat daftar slip gaji.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchGajiList();
  }, [fetchGajiList]);

  const openDetail = async (item: GajiItem) => {
    setSelectedGaji(item);
    setDetailLoading(true);
    try {
      const res = await client.get(`/gaji/${item.id_gaji}`);
      if (res.data) {
        setSelectedGaji(res.data);
      }
    } catch (err) {
      console.warn('Error fetching gaji detail:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.background }]}>
      <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} />

      <View style={[styles.topBar, { borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={c.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: c.text }]}>Slip Gaji</Text>
          <Text style={[styles.headerSub, { color: c.textSecondary }]}>Riwayat penggajian bulanan</Text>
        </View>
      </View>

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
                fetchGajiList();
              }}
              tintColor={c.primary}
            />
          }
        >
          {list.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: c.card, borderColor: c.border }]}>
              <Ionicons name="wallet-outline" size={44} color={c.textSecondary} />
              <Text style={[styles.emptyTitle, { color: c.text }]}>Belum Ada Slip Gaji</Text>
              <Text style={[styles.emptyDesc, { color: c.textSecondary }]}>
                Data slip gaji Anda akan muncul di sini setelah diproses HR.
              </Text>
            </View>
          ) : (
            list.map((item) => (
              <TouchableOpacity
                key={String(item.id_gaji)}
                onPress={() => openDetail(item)}
                activeOpacity={0.8}
                style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}
              >
                <View style={styles.cardLeft}>
                  <View style={[styles.iconBox, { backgroundColor: '#10B98120' }]}>
                    <Ionicons name="cash-outline" size={22} color="#10B981" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.periodText, { color: c.text }]}>
                      {getNamaBulan(item.bulan_gaji)} {item.tahun_gaji}
                    </Text>
                    <Text style={[styles.subText, { color: c.textSecondary }]}>
                      Dibayarkan: {formatTanggalIndo(item.tanggal_gaji)}
                    </Text>
                  </View>
                </View>
                <View style={styles.cardRight}>
                  <Text style={styles.totalVal}>{formatRupiah(item.total_gaji)}</Text>
                  <Ionicons name="chevron-forward" size={18} color={c.textSecondary} />
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}

      {/* Detail Modal */}
      <Modal
        visible={!!selectedGaji}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedGaji(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.text }]}>
                Slip Gaji {selectedGaji ? `${getNamaBulan(selectedGaji.bulan_gaji)} ${selectedGaji.tahun_gaji}` : ''}
              </Text>
              <TouchableOpacity onPress={() => setSelectedGaji(null)}>
                <Ionicons name="close" size={24} color={c.textSecondary} />
              </TouchableOpacity>
            </View>

            {detailLoading ? (
              <View style={{ padding: 32, alignItems: 'center' }}>
                <ActivityIndicator size="large" color={c.primary} />
              </View>
            ) : selectedGaji ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={[styles.sectionBox, { backgroundColor: c.background, borderColor: c.border }]}>
                  <RowItem label="Nama" value={selectedGaji.nama || '-'} c={c} />
                  <RowItem label="NIP" value={selectedGaji.nip || '-'} c={c} />
                  <RowItem label="Kantor" value={selectedGaji.nama_kantor || '-'} c={c} />
                  <RowItem label="Unit" value={selectedGaji.nama_unit || '-'} c={c} />
                  <RowItem label="Tanggal Gaji" value={formatTanggalIndo(selectedGaji.tanggal_gaji)} c={c} />
                </View>

                <Text style={[styles.sectionLabel, { color: '#10B981' }]}>PENDAPATAN</Text>
                <View style={[styles.sectionBox, { backgroundColor: c.background, borderColor: c.border }]}>
                  <RowItem label="Gaji Pokok" value={formatRupiah(selectedGaji.gaji_pokok)} c={c} />
                  <RowItem label="Tunjangan Bonus" value={formatRupiah(selectedGaji.gaji_bonus)} c={c} />
                  <RowItem label="Tunjangan Lembur" value={formatRupiah(selectedGaji.gaji_lembur)} c={c} />
                </View>

                <Text style={[styles.sectionLabel, { color: '#EF4444' }]}>POTONGAN</Text>
                <View style={[styles.sectionBox, { backgroundColor: c.background, borderColor: c.border }]}>
                  <RowItem label="Potongan Telat" value={formatRupiah(selectedGaji.potongan_telat)} c={c} />
                </View>

                <View style={[styles.totalBanner, { backgroundColor: '#10B98120', borderColor: '#10B98155' }]}>
                  <Text style={[styles.totalBannerLabel, { color: c.text }]}>Total Gaji Diterima</Text>
                  <Text style={styles.totalBannerValue}>{formatRupiah(selectedGaji.total_gaji)}</Text>
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function RowItem({ label, value, c }: { label: string; value: string; c: any }) {
  return (
    <View style={styles.rowItem}>
      <Text style={[styles.rowLabel, { color: c.textSecondary }]}>{label}</Text>
      <Text style={[styles.rowVal, { color: c.text }]}>{value}</Text>
    </View>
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
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { padding: 16, paddingBottom: 40, gap: 12 },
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
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  iconBox: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  periodText: { fontSize: 15, fontWeight: '700' },
  subText: { fontSize: 12, marginTop: 2 },
  cardRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  totalVal: { fontSize: 14, fontWeight: '700', color: '#10B981' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 20,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  sectionLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, marginTop: 14, marginBottom: 6 },
  sectionBox: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 6 },
  rowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  rowLabel: { fontSize: 13 },
  rowVal: { fontSize: 13, fontWeight: '600', textAlign: 'right', flex: 1, marginLeft: 12 },
  totalBanner: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginTop: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalBannerLabel: { fontSize: 14, fontWeight: '700' },
  totalBannerValue: { fontSize: 18, fontWeight: '800', color: '#10B981' },
});
