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
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import client from '../api/client';
import { useThemeStore } from '../store/themeStore';
import { colors } from '../utils/colors';
import { formatTanggalIndo, getJakartaDateString, stripHtml } from '../utils/format';

interface KinerjaItem {
  id_rekap: number | string;
  id_karyawan?: number | string;
  tanggal: string;
  kegiatan?: string;
  laporan_harian?: string;
}

export default function LaporanHarianScreen({ navigation }: any) {
  const theme = useThemeStore((s) => s.theme);
  const c = colors[theme];

  const [list, setList] = useState<KinerjaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filledToday, setFilledToday] = useState(false);
  const [absenToday, setAbsenToday] = useState(false);

  // Add / Edit modal
  const [showEditor, setShowEditor] = useState(false);
  const [editingId, setEditingId] = useState<number | string | null>(null);
  const [kegiatanText, setKegiatanText] = useState('');
  const [saving, setSaving] = useState(false);

  // View modal
  const [viewingItem, setViewingItem] = useState<KinerjaItem | null>(null);

  const fetchAll = useCallback(async () => {
    try {
      const idKaryawan = await SecureStore.getItemAsync('id_karyawan');
      if (!idKaryawan) return;
      const today = getJakartaDateString();

      const [listRes, cekHariIniRes, absenRes] = await Promise.allSettled([
        client.get(`/kinerja/karyawan/${idKaryawan}`),
        client.get(`/kinerja/hari-ini/${idKaryawan}/${today}`),
        client.get(`/absensi-cek/${idKaryawan}/${today}`),
      ]);

      if (listRes.status === 'fulfilled') {
        const rows = Array.isArray(listRes.value.data)
          ? listRes.value.data
          : listRes.value.data?.data || [];
        const sorted = [...rows].sort(
          (a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime()
        );
        setList(sorted);
      }

      if (cekHariIniRes.status === 'fulfilled') {
        setFilledToday(Boolean(cekHariIniRes.value.data));
      }

      if (absenRes.status === 'fulfilled') {
        setAbsenToday(Boolean(absenRes.value.data?.data));
      }
    } catch (err) {
      console.warn('Error fetching laporan harian:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const openAdd = () => {
    if (!absenToday) {
      Alert.alert(
        'Belum Absen Masuk',
        'Anda harus melakukan absensi masuk hari ini terlebih dahulu sebelum mengisi laporan harian.'
      );
      return;
    }
    setEditingId(null);
    setKegiatanText('');
    setShowEditor(true);
  };

  const openDetail = async (item: KinerjaItem) => {
    setViewingItem(item);
    try {
      const res = await client.get(`/kinerja/${item.id_rekap}`);
      if (res.data) {
        setViewingItem({ ...item, kegiatan: res.data.kegiatan ?? item.kegiatan });
      }
    } catch {}
  };

  const openEditFromViewing = () => {
    if (!viewingItem) return;
    setEditingId(viewingItem.id_rekap);
    setKegiatanText(stripHtml(viewingItem.kegiatan || viewingItem.laporan_harian || ''));
    setViewingItem(null);
    setShowEditor(true);
  };

  const handleSave = async () => {
    if (!kegiatanText.trim()) {
      Alert.alert('Peringatan', 'Isi kegiatan laporan tidak boleh kosong.');
      return;
    }
    setSaving(true);
    try {
      const idKaryawan = await SecureStore.getItemAsync('id_karyawan');
      const idUser = await SecureStore.getItemAsync('id_user');
      const idKantor = await SecureStore.getItemAsync('id_kantor');
      const today = getJakartaDateString();

      const htmlKegiatan = kegiatanText
        .trim()
        .split('\n')
        .map((line) => `<p>${line}</p>`)
        .join('');

      if (editingId) {
        await client.put(`/kinerja/${editingId}`, {
          id_karyawan: idKaryawan,
          kegiatan: htmlKegiatan,
          tanggal: today,
          created_by: idUser,
          updated_by: idUser,
        });
        Alert.alert('Berhasil', 'Laporan harian berhasil diperbarui.');
      } else {
        await client.post('/kinerja', {
          id_karyawan: idKaryawan,
          kegiatan: htmlKegiatan,
          tanggal: today,
          id_kantor: idKantor,
          created_by: idUser,
          updated_by: idUser,
        });
        Alert.alert('Berhasil', 'Laporan harian berhasil disimpan.');
      }

      setShowEditor(false);
      fetchAll();
    } catch (err: any) {
      Alert.alert('Gagal', err.response?.data?.message || 'Gagal menyimpan laporan harian.');
    } finally {
      setSaving(false);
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
          <Text style={[styles.headerTitle, { color: c.text }]}>Laporan Harian</Text>
          <Text style={[styles.headerSub, { color: c.textSecondary }]}>Catatan aktivitas kinerja</Text>
        </View>
        {!filledToday ? (
          <TouchableOpacity onPress={openAdd} style={[styles.addBtn, { backgroundColor: c.primary }]}>
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.addBtnText}>Buat</Text>
          </TouchableOpacity>
        ) : (
          <View style={[styles.doneBadge, { backgroundColor: '#10B98122' }]}>
            <Ionicons name="checkmark-circle" size={16} color="#10B981" />
            <Text style={{ color: '#10B981', fontSize: 12, fontWeight: '700' }}>Hari Ini ✓</Text>
          </View>
        )}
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
                fetchAll();
              }}
              tintColor={c.primary}
            />
          }
        >
          {list.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: c.card, borderColor: c.border }]}>
              <Ionicons name="document-text-outline" size={44} color={c.textSecondary} />
              <Text style={[styles.emptyTitle, { color: c.text }]}>Belum Ada Laporan</Text>
              <Text style={[styles.emptyDesc, { color: c.textSecondary }]}>
                Setelah absen masuk, tap tombol Buat di pojok kanan atas untuk mengisi laporan hari ini.
              </Text>
            </View>
          ) : (
            list.map((item) => {
              const preview = stripHtml(item.kegiatan || item.laporan_harian || '');
              return (
                <TouchableOpacity
                  key={String(item.id_rekap)}
                  onPress={() => openDetail(item)}
                  activeOpacity={0.8}
                  style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}
                >
                  <View style={styles.cardHeader}>
                    <Ionicons name="calendar-outline" size={16} color={c.primary} />
                    <Text style={[styles.dateText, { color: c.text }]}>
                      {formatTanggalIndo(item.tanggal)}
                    </Text>
                    <Ionicons name="chevron-forward" size={18} color={c.textSecondary} />
                  </View>
                  <Text style={[styles.previewText, { color: c.textSecondary }]} numberOfLines={3}>
                    {preview || 'Klik untuk lihat detail laporan'}
                  </Text>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Detail Modal */}
      <Modal
        visible={!!viewingItem}
        transparent
        animationType="slide"
        onRequestClose={() => setViewingItem(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.text }]}>
                {viewingItem ? formatTanggalIndo(viewingItem.tanggal) : 'Detail Laporan'}
              </Text>
              <TouchableOpacity onPress={() => setViewingItem(null)}>
                <Ionicons name="close" size={24} color={c.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 380 }}>
              <Text style={[styles.fullContent, { color: c.text }]}>
                {stripHtml(viewingItem?.kegiatan || viewingItem?.laporan_harian || '') || '-'}
              </Text>
            </ScrollView>
            <TouchableOpacity
              onPress={openEditFromViewing}
              style={[styles.submitBtn, { backgroundColor: c.primary }]}
            >
              <Text style={styles.submitBtnText}>EDIT LAPORAN</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Add / Edit Modal */}
      <Modal
        visible={showEditor}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEditor(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.text }]}>
                {editingId ? 'Edit Laporan Harian' : 'Tambah Laporan Harian'}
              </Text>
              <TouchableOpacity onPress={() => setShowEditor(false)}>
                <Ionicons name="close" size={24} color={c.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={[styles.inputLabel, { color: c.textSecondary }]}>Uraian Kegiatan Hari Ini</Text>
            <TextInput
              value={kegiatanText}
              onChangeText={setKegiatanText}
              placeholder="Tuliskan pekerjaan / aktivitas yang Anda kerjakan hari ini..."
              placeholderTextColor={c.textSecondary}
              multiline
              numberOfLines={7}
              style={[
                styles.textArea,
                { color: c.text, backgroundColor: c.background, borderColor: c.border },
              ]}
            />

            <TouchableOpacity
              onPress={handleSave}
              disabled={saving}
              style={[styles.submitBtn, { backgroundColor: c.primary }, saving && { opacity: 0.6 }]}
            >
              {saving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitBtnText}>SIMPAN LAPORAN</Text>
              )}
            </TouchableOpacity>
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
  doneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
  },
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
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 8 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateText: { fontSize: 14, fontWeight: '700', flex: 1 },
  previewText: { fontSize: 13, lineHeight: 19 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  fullContent: { fontSize: 14.5, lineHeight: 22 },
  inputLabel: { fontSize: 13, fontWeight: '600', marginBottom: 8 },
  textArea: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    height: 160,
    textAlignVertical: 'top',
    fontSize: 14,
  },
  submitBtn: {
    height: 50,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 8,
  },
  submitBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
