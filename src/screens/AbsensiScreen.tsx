import { AbsensiMap } from '../components/AbsensiMap';
import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  StatusBar,
  Platform,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';
import { CameraView, useCameraPermissions } from 'expo-camera';
import client from '../api/client';
import { calculateDistance } from '../utils/distance';
import LoadingOverlay from '../components/LoadingOverlay';
import { useThemeStore } from '../store/themeStore';
import { colors } from '../utils/colors';

interface AbsensiData {
  id_absensi?: string;
  jam_masuk?: string;
  jam_pulang?: string;
  foto_masuk?: string;
  foto_pulang?: string;
}

export default function AbsensiScreen() {
  const c = colors[useThemeStore((s) => s.theme)];
  const [loading, setLoading] = useState<boolean>(false);
  const [locLoading, setLocLoading] = useState<boolean>(true);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [distanceToOffice, setDistanceToOffice] = useState<number | null>(null);
  const [canAbsen, setCanAbsen] = useState<boolean>(false);
  const [userName, setUserName] = useState<string>('Karyawan');
  const [namaKantor, setNamaKantor] = useState<string>('');
  const [namaGudang, setNamaGudang] = useState<string>('');
  const [namaUnit, setNamaUnit] = useState<string>('');
  const [officeCoords, setOfficeCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [serverOffset, setServerOffset] = useState<number | null>(null);
  const [dataAbsensiHariIni, setDataAbsensiHariIni] = useState<AbsensiData | null>(null);
  const [keterangan, setKeterangan] = useState<string>('');

  // Camera state
  const [showCamera, setShowCamera] = useState<boolean>(false);
  const [cameraReady, setCameraReady] = useState<boolean>(false);
  const [captureType, setCaptureType] = useState<'IN' | 'OUT' | null>(null);
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const getServerNow = (): Date =>
    serverOffset !== null ? new Date(Date.now() + serverOffset) : new Date();

  // ------------------------------------------------------------------
  // Init: load SecureStore data, GPS, absensi hari ini
  // ------------------------------------------------------------------
  useEffect(() => {
    initAbsensiScreen();
    fetchServerTime();
  }, []);

  const fetchServerTime = async () => {
    try {
      const res = await client.get('/server-time');
      const epochMillis = res.data?.epochMillis;
      if (Number.isFinite(epochMillis)) {
        setServerOffset(epochMillis - Date.now());
      }
    } catch (err) {
      console.warn('Server time sync failed:', err);
    }
  };

  const initAbsensiScreen = async () => {
    setLocLoading(true);
    try {
      const storedName = await SecureStore.getItemAsync('nama_lengkap');
      const storedKantor = await SecureStore.getItemAsync('nama_kantor');
      const storedGudang = await SecureStore.getItemAsync('nama_gudang');
      const storedUnit = await SecureStore.getItemAsync('nama_unit');
      const storedLat = await SecureStore.getItemAsync('kantor_latitude');
      const storedLng = await SecureStore.getItemAsync('kantor_longitude');
      const idKaryawan = await SecureStore.getItemAsync('id_karyawan');

      if (storedName) setUserName(storedName);
      if (storedKantor) setNamaKantor(storedKantor);
      if (storedGudang) setNamaGudang(storedGudang);
      if (storedUnit) setNamaUnit(storedUnit);

      const offLat = storedLat ? parseFloat(storedLat) : null;
      const offLng = storedLng ? parseFloat(storedLng) : null;

      if (offLat !== null && offLng !== null && !isNaN(offLat) && !isNaN(offLng)) {
        setOfficeCoords({ lat: offLat, lng: offLng });
      }

      // Get GPS (dengan fallback lastKnownPosition jika sinyal indoor lambat)
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Izin Lokasi Diperlukan', 'Mohon izinkan akses lokasi (GPS) untuk absensi.');
        return;
      }

      let location: Location.LocationObject | null = null;
      try {
        location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      } catch {
        location = await Location.getLastKnownPositionAsync();
      }
      if (!location) {
        Alert.alert('GPS Tidak Terdeteksi', 'Pastikan GPS/Lokasi HP aktif lalu tekan tombol refresh.');
        return;
      }
      const currentLat = location.coords.latitude;
      const currentLng = location.coords.longitude;
      setUserLocation({ latitude: currentLat, longitude: currentLng });

      if (offLat !== null && offLng !== null && !isNaN(offLat) && !isNaN(offLng)) {
        const dist = calculateDistance(currentLat, currentLng, offLat, offLng);
        const rounded = Math.round(dist);
        setDistanceToOffice(rounded);
        setCanAbsen(rounded <= 60);
      }

      // Fetch absensi hari ini
      if (idKaryawan) {
        await fetchAbsensiHariIni(idKaryawan);
      }
    } catch (error) {
      console.warn('Init error:', error);
    } finally {
      setLocLoading(false);
    }
  };

  const fetchAbsensiHariIni = async (idKaryawan: string) => {
    try {
      const formattedDate = getServerNow().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
      const res = await client.get(`/absensi-cek/${idKaryawan}/${formattedDate}`);
      setDataAbsensiHariIni(res.data?.data || null);
    } catch (err) {
      console.warn('Fetch absensi error:', err);
    }
  };

  // ------------------------------------------------------------------
  // Camera: open → capture → submit
  // ------------------------------------------------------------------
  const openCamera = async (type: 'IN' | 'OUT') => {
    if (!userLocation) {
      Alert.alert('Lokasi Belum Terdeteksi', 'Silakan refresh lokasi Anda terlebih dahulu.');
      return;
    }
    if (!canAbsen) {
      Alert.alert(
        'Di Luar Radius',
        `Anda berada ${distanceToOffice} meter dari kantor.\nMaksimal jarak: 60 meter.`
      );
      return;
    }
    if (!cameraPermission?.granted) {
      const result = await requestCameraPermission();
      if (!result.granted) {
        Alert.alert('Izin Kamera Diperlukan', 'Mohon izinkan akses kamera untuk absensi.');
        return;
      }
    }
    setCaptureType(type);
    setCapturedUri(null);
    setCameraReady(false);
    setShowCamera(true);
  };

  const capturePhoto = async () => {
    if (!cameraRef.current || !cameraReady) {
      Alert.alert('Kamera Belum Siap', 'Tunggu sebentar hingga kamera siap.');
      return;
    }
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      if (photo?.uri) {
        setCapturedUri(photo.uri);
        setShowCamera(false);
        setCameraReady(false);
      } else {
        Alert.alert('Gagal', 'Foto tidak berhasil diambil.');
      }
    } catch (err) {
      console.error('Capture photo error:', err);
      Alert.alert('Gagal', 'Tidak dapat mengambil foto. Silakan coba lagi.');
    }
  };

  const submitAbsen = async () => {
    if (!capturedUri || !captureType || !userLocation) {
      Alert.alert('Data belum lengkap', 'Silakan ambil foto terlebih dahulu.');
      return;
    }

    setLoading(true);
    try {
      const token = await SecureStore.getItemAsync('token');
      const idKaryawan = await SecureStore.getItemAsync('id_karyawan');
      const now = getServerNow();

      // Format tanggal YYYY-MM-DD
      const tanggalFormatted = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
      // Format jam HH:mm:ss
      const jamFormatted = now.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        timeZone: 'Asia/Jakarta',
      });

      const isIN = captureType === 'IN';
      const fileName = isIN ? 'absensi-masuk.jpg' : 'absensi-pulang.jpg';
      const photoField = isIN ? 'foto_masuk' : 'foto_pulang';

      const formData = new FormData();
      formData.append(photoField, {
        uri: capturedUri,
        name: fileName,
        type: 'image/jpeg',
      } as any);
      formData.append('id_karyawan', idKaryawan || '');
      formData.append(isIN ? 'tanggal' : 'tanggal_pulang', tanggalFormatted);
      formData.append(isIN ? 'jam_masuk' : 'jam_pulang', jamFormatted);
      formData.append(isIN ? 'lokasi_masuk_lat' : 'lokasi_pulang_lat', userLocation.latitude.toString());
      formData.append(isIN ? 'lokasi_masuk_long' : 'lokasi_pulang_long', userLocation.longitude.toString());
      formData.append(isIN ? 'keterangan_masuk' : 'keterangan_pulang', canAbsen ? '' : keterangan.trim());
      formData.append('created_by', idKaryawan || '');

      const baseURL = (client.defaults.baseURL || '').replace(/\/$/, '');
      const endpoint = isIN
        ? `${baseURL}/absensi-masuk`
        : `${baseURL}/absensi-pulang/${dataAbsensiHariIni?.id_absensi || ''}`;

      const response = await fetch(endpoint, {
        method: isIN ? 'POST' : 'PUT',
        body: formData,
        headers: { Authorization: token || '' },
      });

      const rawText = await response.text();
      let result: any = {};
      try {
        result = rawText ? JSON.parse(rawText) : {};
      } catch {
        result = { message: rawText };
      }
      if (!response.ok) throw new Error(result.message || `Server error (${response.status})`);

      Alert.alert(
        'Berhasil! ✓',
        `Absensi ${isIN ? 'Masuk' : 'Pulang'} berhasil dicatat.`,
        [{ text: 'OK', onPress: () => initAbsensiScreen() }]
      );
      setCapturedUri(null);
      setCaptureType(null);
    } catch (err: any) {
      console.error('Absen submit error:', err);
      Alert.alert('Gagal', err.message || 'Terjadi kesalahan saat mengirim absensi.');
    } finally {
      setLoading(false);
    }
  };

  // ------------------------------------------------------------------
  // UI helpers
  // ------------------------------------------------------------------
  const sudahMasuk = !!dataAbsensiHariIni?.jam_masuk;
  const sudahPulang = !!dataAbsensiHariIni?.jam_pulang;

  // ------------------------------------------------------------------
  // Render: Camera view
  // ------------------------------------------------------------------
  if (showCamera) {
    return (
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <CameraView
          ref={cameraRef}
          style={{ flex: 1 }}
          facing="front"
          onCameraReady={() => setCameraReady(true)}
        />
        <View style={styles.cameraControls}>
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={() => {
              setShowCamera(false);
              setCameraReady(false);
            }}
          >
            <Ionicons name="close" size={28} color="#fff" />
            <Text style={styles.cancelBtnText}>Batal</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.captureBtn} onPress={capturePhoto}>
            <View style={styles.captureBtnInner} />
          </TouchableOpacity>
          <View style={{ width: 70 }} />
        </View>
      </View>
    );
  }

  // ------------------------------------------------------------------
  // Render: Preview photo (after capture, before submit)
  // ------------------------------------------------------------------
  if (capturedUri && captureType) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: c.background }]}>
        <StatusBar barStyle={useThemeStore.getState().theme === 'dark' ? 'light-content' : 'dark-content'} />
        <LoadingOverlay visible={loading} message="Mengirim absensi..." />
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Text style={[styles.headerTitle, { color: c.text }]}>Preview Foto Absensi</Text>
            <Text style={[styles.headerSubtitle, { color: c.textSecondary }]}>
              Absen {captureType === 'IN' ? 'Masuk' : 'Pulang'} – pastikan foto terlihat jelas
            </Text>
          </View>
          <Image source={{ uri: capturedUri }} style={styles.previewImage} resizeMode="cover" />
          <View style={styles.actionContainer}>
            <TouchableOpacity
              style={[styles.absenButton, { backgroundColor: '#64748B' }]}
              onPress={() => openCamera(captureType)}
            >
              <Ionicons name="camera-outline" size={22} color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.buttonText}>Ambil Ulang</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.absenButton, captureType === 'IN' ? styles.masukButton : styles.pulangButton]}
              onPress={submitAbsen}
              disabled={loading}
            >
              <Ionicons name="send-outline" size={22} color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.buttonText}>Kirim Absensi {captureType === 'IN' ? 'Masuk' : 'Pulang'}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ------------------------------------------------------------------
  // Render: Main screen
  // ------------------------------------------------------------------
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.background }]}>
      <StatusBar barStyle={useThemeStore.getState().theme === 'dark' ? 'light-content' : 'dark-content'} />
      <LoadingOverlay visible={loading} message="Memproses..." />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: c.text }]}>Absensi Kehadiran</Text>
          <Text style={[styles.headerSubtitle, { color: c.textSecondary }]}>Verifikasi lokasi GPS sebelum melakukan absen</Text>
        </View>

        {/* User & Office Info */}
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={styles.infoRow}>
            <Ionicons name="person-outline" size={20} color={c.primary} />
            <Text style={[styles.infoLabel, { color: c.textSecondary }]}>Karyawan:</Text>
            <Text style={[styles.infoValue, { color: c.text }]}>{userName}</Text>
          </View>
          {namaKantor ? (
            <View style={styles.infoRow}>
              <Ionicons name="business-outline" size={20} color={c.primary} />
              <Text style={[styles.infoLabel, { color: c.textSecondary }]}>Kantor:</Text>
              <Text style={[styles.infoValue, { color: c.text }]}>{namaKantor}</Text>
            </View>
          ) : null}
          {/* Absensi status hari ini */}
          {dataAbsensiHariIni ? (
            <View style={[styles.infoRow, { marginTop: 4 }]}>
              <Ionicons name="time-outline" size={20} color="#34D399" />
              <Text style={[styles.infoLabel, { color: c.textSecondary }]}>Jam Masuk:</Text>
              <Text style={[styles.infoValue, { color: '#34D399' }]}>{dataAbsensiHariIni.jam_masuk || '-'}</Text>
            </View>
          ) : null}
          {sudahMasuk && (
            <View style={styles.infoRow}>
              <Ionicons name="time-outline" size={20} color={sudahPulang ? '#34D399' : c.textSecondary} />
              <Text style={[styles.infoLabel, { color: c.textSecondary }]}>Jam Pulang:</Text>
              <Text style={[styles.infoValue, { color: sudahPulang ? '#34D399' : c.textSecondary }]}>
                {dataAbsensiHariIni?.jam_pulang || '-'}
              </Text>
            </View>
          )}
        </View>

        {/* GPS Status */}
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={styles.cardHeader}>
            <Ionicons name="location-outline" size={22} color={c.primary} />
            <Text style={[styles.cardTitle, { color: c.text }]}>Status Lokasi GPS</Text>
            <TouchableOpacity onPress={initAbsensiScreen} disabled={locLoading} style={styles.refreshBtn}>
              <Ionicons name="refresh-outline" size={18} color={c.primary} />
            </TouchableOpacity>
          </View>

          {locLoading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color={c.primary} />
              <Text style={[styles.loadingBoxText, { color: c.textSecondary }]}>Mendapatkan koordinat GPS...</Text>
            </View>
          ) : userLocation ? (
            <View style={styles.locDetails}>
              {officeCoords && (
                <AbsensiMap
                  userCoord={userLocation}
                  officeCoord={{ latitude: officeCoords.lat, longitude: officeCoords.lng }}
                />
              )}
              <Text style={[styles.locText, { color: c.text }]}>
                Lat: {userLocation.latitude.toFixed(6)}, Lng: {userLocation.longitude.toFixed(6)}
              </Text>
              {distanceToOffice !== null ? (
                <View style={[styles.distanceBadge, !canAbsen && styles.distanceBadgeDanger, { backgroundColor: c.primary + '10', borderColor: c.primary + '20' }]}>
                  <Ionicons
                    name="navigate-outline"
                    size={16}
                    color={canAbsen ? '#34D399' : '#EF4444'}
                  />
                  <Text style={[styles.distanceText, !canAbsen && { color: '#EF4444' }, canAbsen && { color: '#34D399' }]}>
                    Jarak ke kantor: ~{distanceToOffice} meter
                    {!canAbsen ? ' (Di luar radius 60m)' : ' ✓ Dalam radius'}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : (
            <Text style={styles.errorLocText}>Lokasi GPS tidak ditemukan.</Text>
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionContainer}>
          {/* Absen Masuk */}
          {!sudahMasuk ? (
            <TouchableOpacity
              style={[styles.absenButton, styles.masukButton, (!canAbsen || locLoading) && styles.buttonDisabled]}
              onPress={() => openCamera('IN')}
              disabled={!canAbsen || locLoading}
              activeOpacity={0.8}
            >
              <Ionicons name="log-in-outline" size={24} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.buttonText}>ABSEN MASUK</Text>
            </TouchableOpacity>
          ) : (
            <View style={[styles.absenButton, styles.doneButton]}>
              <Ionicons name="checkmark-circle-outline" size={24} color="#34D399" style={{ marginRight: 8 }} />
              <Text style={[styles.buttonText, { color: '#34D399' }]}>SUDAH ABSEN MASUK</Text>
            </View>
          )}

          {/* Absen Pulang */}
          {sudahMasuk && !sudahPulang ? (
            <TouchableOpacity
              style={[styles.absenButton, styles.pulangButton, (!canAbsen || locLoading) && styles.buttonDisabled]}
              onPress={() => openCamera('OUT')}
              disabled={!canAbsen || locLoading}
              activeOpacity={0.8}
            >
              <Ionicons name="log-out-outline" size={24} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.buttonText}>ABSEN PULANG</Text>
            </TouchableOpacity>
          ) : sudahPulang ? (
            <View style={[styles.absenButton, styles.doneButton]}>
              <Ionicons name="checkmark-circle-outline" size={24} color="#34D399" style={{ marginRight: 8 }} />
              <Text style={[styles.buttonText, { color: '#34D399' }]}>SUDAH ABSEN PULANG</Text>
            </View>
          ) : null}

          {!sudahMasuk && (
            <Text style={[styles.hintText, { color: c.textSecondary }]}>
              * Absen pulang hanya bisa dilakukan setelah absen masuk
            </Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  mapPreview: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginTop: 8,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 60,
  },
  header: {
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
  },
  card: {
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  infoLabel: {
    fontSize: 14,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: 'bold',
    flex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
    flex: 1,
  },
  refreshBtn: {
    padding: 4,
  },
  loadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  loadingBoxText: {
    fontSize: 14,
  },
  locDetails: {
    marginTop: 4,
  },
  locText: {
    fontSize: 13,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    marginBottom: 8,
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  distanceBadgeDanger: {
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderColor: 'rgba(239,68,68,0.2)',
  },
  distanceText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  errorLocText: {
    color: '#EF4444',
    fontSize: 14,
  },
  actionContainer: {
    marginTop: 10,
    gap: 14,
  },
  absenButton: {
    height: 56,
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  masukButton: {
    backgroundColor: '#2563EB',
  },
  pulangButton: {
    backgroundColor: '#DC2626',
  },
  doneButton: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderColor: 'rgba(16, 185, 129, 0.4)',
    borderWidth: 1,
    elevation: 0,
    shadowOpacity: 0,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  hintText: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: -4,
  },
  previewImage: {
    width: '100%',
    height: 400,
    borderRadius: 16,
    marginBottom: 20,
  },
  // Camera UI
  cameraControls: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  captureBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureBtnInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fff',
  },
  cancelBtn: {
    alignItems: 'center',
    gap: 4,
    width: 70,
  },
  cancelBtnText: {
    color: '#fff',
    fontSize: 12,
  },
});
