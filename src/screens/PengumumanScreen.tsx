import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
import client from '../api/client';
import { useThemeStore } from '../store/themeStore';
import { colors } from '../utils/colors';
import { formatTanggalIndo, getFileBaseUrl, stripHtml } from '../utils/format';

interface PengumumanItem {
  id_pengumuman: number | string;
  tanggal: string;
  kegiatan: string;
  lampiran?: string | null;
}

export default function PengumumanScreen({ navigation }: any) {
  const theme = useThemeStore((s) => s.theme);
  const c = colors[theme];

  const [list, setList] = useState<PengumumanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<PengumumanItem | null>(null);

  const fetchPengumuman = useCallback(async () => {
    try {
      const res = await client.post('/pengumuman/filters', {
        start_date: null,
        end_date: null,
      });
      const rows = Array.isArray(res.data) ? res.data : (res.data?.data ?? []);
      setList(rows);
    } catch (err) {
      console.warn('Error fetching pengumuman:', err);
      setList([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPengumuman();
  }, [fetchPengumuman]);

  const fileBase = getFileBaseUrl();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.background }]}>
      <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} />

      <View style={[styles.topBar, { borderBottomColor: c.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={c.text} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: c.text }]}>Pengumuman</Text>
          <Text style={[styles.headerSub, { color: c.textSecondary }]}>Informasi resmi perusahaan</Text>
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
                fetchPengumuman();
              }}
              tintColor={c.primary}
            />
          }
        >
          {list.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: c.card, borderColor: c.border }]}>
              <Ionicons name="megaphone-outline" size={44} color={c.textSecondary} />
              <Text style={[styles.emptyTitle, { color: c.text }]}>Belum Ada Pengumuman</Text>
              <Text style={[styles.emptyDesc, { color: c.textSecondary }]}>
                Pengumuman terbaru dari manajemen akan ditampilkan di sini.
              </Text>
            </View>
          ) : (
            list.map((item) => (
              <TouchableOpacity
                key={String(item.id_pengumuman)}
                onPress={() => setSelected(item)}
                activeOpacity={0.8}
                style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}
              >
                <View style={styles.cardHeader}>
                  <View style={[styles.badge, { backgroundColor: '#F43F5E22' }]}>
                    <Ionicons name="megaphone-outline" size={14} color="#F43F5E" />
                    <Text style={{ color: '#F43F5E', fontSize: 11, fontWeight: '700' }}>
                      {formatTanggalIndo(item.tanggal)}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={c.textSecondary} />
                </View>
                <Text style={[styles.bodyText, { color: c.text }]} numberOfLines={3}>
                  {stripHtml(item.kegiatan) || '-'}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}

      <Modal
        visible={!!selected}
        transparent
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.text }]}>Detail Pengumuman</Text>
              <TouchableOpacity onPress={() => setSelected(null)}>
                <Ionicons name="close" size={24} color={c.textSecondary} />
              </TouchableOpacity>
            </View>
            {selected ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={[styles.dateLabel, { color: c.primary }]}>
                  {formatTanggalIndo(selected?.tanggal)}
                </Text>
                <Text style={[styles.fullText, { color: c.text }]}>
                  {stripHtml(selected?.kegiatan) || '-'}
                </Text>
                {selected?.lampiran ? (
                  <Image
                    source={{ uri: `${fileBase}/${selected?.lampiran?.replace(/^\//, '')}` }}
                    style={styles.lampiranImg}
                    resizeMode="contain"
                  />
                ) : null}
              </ScrollView>
            ) : null}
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
  card: { borderRadius: 16, borderWidth: 1, padding: 16, gap: 10 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  bodyText: { fontSize: 14, lineHeight: 20 },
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
    marginBottom: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  dateLabel: { fontSize: 13, fontWeight: '700', marginBottom: 10 },
  fullText: { fontSize: 15, lineHeight: 23 },
  lampiranImg: { width: '100%', height: 220, borderRadius: 12, marginTop: 14 },
});
