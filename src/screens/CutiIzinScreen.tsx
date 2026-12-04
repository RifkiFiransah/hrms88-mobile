import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import * as ImagePicker from 'expo-image-picker';
import client from '../api/client';
import { useThemeStore } from '../store/themeStore';
import { colors } from '../utils/colors';
import { formatTanggalIndo, getFileBaseUrl, getJakartaDateString } from '../utils/format';

interface CutiIzinItem {
  id_cuti_izin: number | string;
  id_karyawan: number | string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  jenis: string;
  alasan: string;
  status: string;
  disetujui_oleh?: string | null;
  lampiran_cuti_izin?: string | null;
}

const addDaysStr = (dateStr: string, days: number): string => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
};

const isValidIsoDate = (val: string) => /^\d{4}-\d{2}-\d{2}$/.test(val.trim());

export default function CutiIzinScreen({ navigation }: any) {
  const theme = useThemeStore((s) => s.theme);
  const c = colors[theme];

  const [items, setItems] = useState<CutiIzinItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('SEMUA');

  // Detail modal
  const [selectedItem, setSelectedItem] = useState<CutiIzinItem | null>(null);

  // Add modal
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const minStart = addDaysStr(getJakartaDateString(), 3);
  const [jenis, setJenis] = useState<'CUTI' | 'IZIN'>('CUTI');
  const [tanggalMulai, setTanggalMulai] = useState(minStart);
  const [tanggalSelesai, setTanggalSelesai] = useState(minStart);
  const [alasan, setAlasan] = useState('');
  const [lampiranAsset, setLampiranAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const idKaryawan = await SecureStore.getItemAsync('id_karyawan');
      if (!idKaryawan) return;
      const res = await client.post('/cuti-izin/filters', {
        jenis: [],
        status: filterStatus === 'SEMUA' ? [] : [filterStatus],
        id_karyawan: [idKaryawan],
      });
      setItems(Array.isArray(res.data) ? res.data : res.data?.data || []);
    } catch (err) {
      console.warn('Error fetching cuti/izin:', err);
      Alert.alert('Gagal', 'Tidak dapat memuat data cuti/izin.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const pickLampiran = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Izin Diperlukan', 'Mohon izinkan akses galeri untuk memilih lampiran.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!result.canceled && result.assets?.[0]) {
      setLampiranAsset(result.assets[0]);
    }
  };

  const openAddModal = () => {
    const defaultStart = addDaysStr(getJakartaDateString(), 3);
    setJenis('CUTI');
    setTanggalMulai(defaultStart);
    setTanggalSelesai(defaultStart);
    setAlasan('');
    setLampiranAsset(null);
    setShowAdd(true);
  };

  const handleSubmit = async () => {
    const start = tanggalMulai.trim();
    const end = tanggalSelesai.trim();
    if (!isValidIsoDate(start) || !isValidIsoDate(end)) {
      Alert.alert('Format Tanggal Salah', 'Gunakan format YYYY-MM-DD (contoh: 2026-12-10).');
      return;
    }
    if (start < minStart) {
      Alert.alert('Tanggal Tidak Valid', `Tanggal mulai minimal 3 hari dari hari ini (${minStart}).`);
      return;
    }
    if (end < start) {
      Alert.alert('Tanggal Tidak Valid', 'Tanggal selesai tidak boleh sebelum tanggal mulai.');
      return;
    }
    if (end > addDaysStr(start, 7)) {
      Alert.alert('Tanggal Tidak Valid', 'Tanggal selesai maksimal 7 hari setelah tanggal mulai.');
      return;
    }
    if (!alasan.trim()) {
      Alert.alert('Alasan Wajib Diisi', 'Silakan tuliskan alasan pengajuan cuti/izin.');
      return;
    }

    setSaving(true);
    try {
      const token = await SecureStore.getItemAsync('token');
      const idKaryawan = (await SecureStore.getItemAsync('id_karyawan')) || '';

      const form = new FormData();
      form.append('id_karyawan', idKaryawan);
      form.append('tanggal_mulai', start);
      form.append('tanggal_selesai', end);
      form.append('jenis', jenis);
      form.append('alasan', alasan.trim());
      form.append('status', 'MENUNGGU APPROVAL');
      form.append('created_by', idKaryawan);
      form.append('updated_by', idKaryawan);
      form.append('is_deleted', '0');

      if (lampiranAsset) {
        const fileName = lampiranAsset.fileName || `lampiran-${Date.now()}.jpg`;
        form.append('lampiran_cuti_izin', {
          uri: lampiranAsset.uri,
          name: fileName,
          type: lampiranAsset.mimeType || 'image/jpeg',
        } as any);
      }

      const baseURL = (client.defaults.baseURL || '').replace(/\/$/, '');
      const res = await fetch(`${baseURL}/cuti-izin`, {
        method: 'POST',
        body: form,
        headers: { Authorization: token || '' },
      });

      const raw = await res.text();
      if (!res.ok) {
        let msg = 'Gagal mengirim pengajuan.';
        try {
          msg = JSON.parse(raw)?.message || msg;
        } catch {}
        throw new Error(msg);
      }

      Alert.alert('Berhasil', 'Pengajuan Cuti/Izin berhasil dikirim.');
      setShowAdd(false);
      fetchData();
    } catch (err: any) {
      Alert.alert('Gagal', err.message || 'Terjadi kesalahan saat menyimpan data.');
    } finally {
      setSaving(false);
    }
  };

  const getStatusStyle = (status: string) => {
    const s = (status || '').toUpperCase();
    if (s === 'DISETUJUI') return { bg: '#10B98122', text: '#10B981' };
    if (s === 'DITOLAK') return { bg: '#EF444422', text: '#EF4444' };
    return { bg: '#F59E0B22', text: '#F59E0B' };
  };

  const fileBase = getFileBaseUrl();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.background }]}>
      <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} />

      {/* Top Header */}
      <View style={[styles.topBar, { borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={c.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: c.text }]}>Cuti & Izin</Text>
          <Text style={[styles.headerSub, { color: c.textSecondary }]}>Kelola & ajukan permohonan</Text>
        </View>
        <TouchableOpacity onPress={openAddModal} style={[styles.addBtn, { backgroundColor: c.primary }]}>
          <Ionicons name="add" size={20} color="#fff" />
          <Text style={styles.addBtnText}>Ajukan</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Chips */}
      <View style={styles.chipRow}>
        {['SEMUA', 'MENUNGGU APPROVAL', 'DISETUJUI', 'DITOLAK'].map((st) => {
          const active = filterStatus === st;
          const label = st === 'MENUNGGU APPROVAL' ? 'Menunggu' : st === 'SEMUA' ? 'Semua' : st;
          return (
            <TouchableOpacity
              key={st}
              onPress={() => setFilterStatus(st)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? c.primary : c.card,
                  borderColor: active ? c.primary : c.border,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? '#fff' : c.textSecondary }]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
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
                fetchData();
              }}
              tintColor={c.primary}
            />
          }
        >
          {items.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: c.card, borderColor: c.border }]}>
              <Ionicons name="calendar-clear-outline" size={44} color={c.textSecondary} />
              <Text style={[styles.emptyTitle, { color: c.text }]}>Belum Ada Pengajuan</Text>
              <Text style={[styles.emptyDesc, { color: c.textSecondary }]}>
                Tap tombol Ajukan di pojok kanan atas untuk membuat pengajuan cuti atau izin.
              </Text>
            </View>
          ) : (
            items.map((item) => {
              const st = getStatusStyle(item.status);
              const isCuti = (item.jenis || '').toUpperCase() === 'CUTI';
              return (
                <TouchableOpacity
                  key={String(item.id_cuti_izin)}
                  onPress={() => setSelectedItem(item)}
                  activeOpacity={0.8}
                  style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}
                >
                  <View style={styles.cardTop}>
                    <View
                      style={[
                        styles.jenisBadge,
                        { backgroundColor: isCuti ? '#3B82F622' : '#10B98122' },
                      ]}
                    >
                      <Text style={{ color: isCuti ? '#3B82F6' : '#10B981', fontWeight: '700', fontSize: 12 }}>
                        {item.jenis}
                      </Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: st.bg }]}>
                      <Text style={{ color: st.text, fontWeight: '700', fontSize: 11 }}>
                        {item.status}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.dateRow}>
                    <Ionicons name="calendar-outline" size={16} color={c.primary} />
                    <Text style={[styles.dateText, { color: c.text }]}>
                      {formatTanggalIndo(item.tanggal_mulai)} — {formatTanggalIndo(item.tanggal_selesai)}
                    </Text>
                  </View>
                  <Text style={[styles.alasanText, { color: c.textSecondary }]} numberOfLines={2}>
                    {item.alasan || '-'}
                  </Text>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Detail Modal */}
      <Modal
        visible={!!selectedItem}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedItem(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.text }]}>Detail Pengajuan</Text>
              <TouchableOpacity onPress={() => setSelectedItem(null)}>
                <Ionicons name="close" size={24} color={c.textSecondary} />
              </TouchableOpacity>
            </View>
            {selectedItem ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={[styles.detailLabel, { color: c.textSecondary }]}>Jenis</Text>
                <Text style={[styles.detailVal, { color: c.text }]}>{selectedItem.jenis}</Text>

                <Text style={[styles.detailLabel, { color: c.textSecondary }]}>Status</Text>
                <Text style={[styles.detailVal, { color: getStatusStyle(selectedItem.status).text }]}>
                  {selectedItem.status}
                </Text>

                <Text style={[styles.detailLabel, { color: c.textSecondary }]}>Periode</Text>
                <Text style={[styles.detailVal, { color: c.text }]}>
                  {formatTanggalIndo(selectedItem.tanggal_mulai)} s.d. {formatTanggalIndo(selectedItem.tanggal_selesai)}
                </Text>

                <Text style={[styles.detailLabel, { color: c.textSecondary }]}>Alasan</Text>
                <Text style={[styles.detailVal, { color: c.text }]}>{selectedItem.alasan || '-'}</Text>

                {selectedItem.lampiran_cuti_izin ? (
                  <>
                    <Text style={[styles.detailLabel, { color: c.textSecondary }]}>Lampiran</Text>
                    <Image
                      source={{ uri: `${fileBase}/${selectedItem.lampiran_cuti_izin.replace(/^\//, '')}` }}
                      style={styles.lampiranImg}
                      resizeMode="contain"
                    />
                  </>
                ) : null}
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Add Modal */}
      <Modal
        visible={showAdd}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAdd(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.text }]}>Ajukan Cuti / Izin</Text>
              <TouchableOpacity onPress={() => setShowAdd(false)}>
                <Ionicons name="close" size={24} color={c.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <Text style={[styles.inputLabel, { color: c.textSecondary }]}>Jenis Permohonan</Text>
              <View style={styles.toggleRow}>
                {(['CUTI', 'IZIN'] as const).map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => setJenis(opt)}
                    style={[
                      styles.toggleBtn,
                      {
                        backgroundColor: jenis === opt ? c.primary : c.background,
                        borderColor: jenis === opt ? c.primary : c.border,
                      },
                    ]}
                  >
                    <Text style={{ color: jenis === opt ? '#fff' : c.text, fontWeight: '700' }}>{opt}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.inputLabel, { color: c.textSecondary }]}>
                Tanggal Mulai (min H+3: {minStart})
              </Text>
              <TextInput
                value={tanggalMulai}
                onChangeText={setTanggalMulai}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={c.textSecondary}
                style={[styles.input, { color: c.text, backgroundColor: c.background, borderColor: c.border }]}
              />

              <Text style={[styles.inputLabel, { color: c.textSecondary }]}>
                Tanggal Selesai (maks +7 hari)
              </Text>
              <TextInput
                value={tanggalSelesai}
                onChangeText={setTanggalSelesai}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={c.textSecondary}
                style={[styles.input, { color: c.text, backgroundColor: c.background, borderColor: c.border }]}
              />
              <View style={styles.quickDaysRow}>
                {[0, 1, 2, 3].map((d) => (
                  <TouchableOpacity
                    key={d}
                    onPress={() => {
                      if (isValidIsoDate(tanggalMulai)) {
                        setTanggalSelesai(addDaysStr(tanggalMulai, d));
                      }
                    }}
                    style={[styles.quickDayChip, { borderColor: c.border, backgroundColor: c.background }]}
                  >
                    <Text style={{ color: c.primary, fontSize: 12, fontWeight: '600' }}>
                      {d === 0 ? '1 Hari' : `+${d} Hari`}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.inputLabel, { color: c.textSecondary }]}>Alasan / Keterangan</Text>
              <TextInput
                value={alasan}
                onChangeText={setAlasan}
                placeholder="Jelaskan keperluan cuti/izin..."
                placeholderTextColor={c.textSecondary}
                multiline
                numberOfLines={3}
                style={[
                  styles.input,
                  styles.inputMulti,
                  { color: c.text, backgroundColor: c.background, borderColor: c.border },
                ]}
              />

              <TouchableOpacity
                onPress={pickLampiran}
                style={[styles.uploadBtn, { borderColor: c.border, backgroundColor: c.background }]}
              >
                <Ionicons name="attach-outline" size={20} color={c.primary} />
                <Text style={{ color: c.text, fontWeight: '600' }}>
                  {lampiranAsset ? 'Lampiran Dipilih ✓ (Ganti)' : 'Pilih Foto Lampiran (Opsional)'}
                </Text>
              </TouchableOpacity>
              {lampiranAsset ? (
                <Image source={{ uri: lampiranAsset.uri }} style={styles.thumbPreview} resizeMode="cover" />
              ) : null}

              <TouchableOpacity
                onPress={handleSubmit}
                disabled={saving}
                style={[styles.submitBtn, { backgroundColor: c.primary }, saving && { opacity: 0.6 }]}
              >
                {saving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.submitBtnText}>KIRIM PENGAJUAN</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 4,
  },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: { fontSize: 12, fontWeight: '600' },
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
    gap: 10,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  jenisBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateText: { fontSize: 14, fontWeight: '600' },
  alasanText: { fontSize: 13, lineHeight: 19 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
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
    marginBottom: 16,
  },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  detailLabel: { fontSize: 12, fontWeight: '600', marginTop: 12, marginBottom: 4 },
  detailVal: { fontSize: 15, fontWeight: '600', lineHeight: 22 },
  lampiranImg: { width: '100%', height: 220, borderRadius: 12, marginTop: 8 },
  inputLabel: { fontSize: 12.5, fontWeight: '600', marginTop: 12, marginBottom: 6 },
  toggleRow: { flexDirection: 'row', gap: 10 },
  toggleBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  inputMulti: { height: 88, textAlignVertical: 'top' },
  quickDaysRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  quickDayChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 12,
    marginTop: 14,
  },
  thumbPreview: { width: '100%', height: 140, borderRadius: 10, marginTop: 10 },
  submitBtn: {
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 12,
  },
  submitBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
