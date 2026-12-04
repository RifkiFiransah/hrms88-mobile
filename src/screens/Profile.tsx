import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  // SafeAreaView,
  StatusBar,
  ScrollView,
  Alert,
  Platform,
  Modal,
  Linking,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import { useThemeStore } from '../store/themeStore';
import { useAuthStore } from '../store/authStore';
import { colors } from '../utils/colors';
import client from '../api/client';

// ─── Types ────────────────────────────────────────────────────────────────────
type ActiveModal = 'profil' | 'bantuan' | 'tentang' | 'tema' | null;

interface ProfileForm {
  id_karyawan: string;
  id_user: string;
  role: string;
  nip: string;
  nama: string;
  email: string;
  no_hp: string;
  alamat: string;
  nik: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  jenis_kelamin: string;
  status_pernikahan: string;
  kode_desa_kelurahan: string;
  dusun: string;
  rw: string;
  rt: string;
  username: string;
  id_gudang: string;
  status_karyawan: string;
  karyawan_sejak: string;
  nama_kantor: string;
  nama_gudang: string;
  nama_unit: string;
}

const EMPTY_FORM: ProfileForm = {
  id_karyawan: '', id_user: '', role: '', nip: '', nama: '', email: '',
  no_hp: '', alamat: '', nik: '', tempat_lahir: '', tanggal_lahir: '',
  jenis_kelamin: '', status_pernikahan: '', kode_desa_kelurahan: '',
  dusun: '', rw: '', rt: '', username: '', id_gudang: '', status_karyawan: '',
  karyawan_sejak: '', nama_kantor: '', nama_gudang: '', nama_unit: '',
};

// ─── Reusable input components ────────────────────────────────────────────────
function FieldInput({
  label, value, onChangeText, placeholder = '', keyboardType = 'default',
  editable = true, multiline = false,
}: {
  label: string; value: string; onChangeText?: (v: string) => void;
  placeholder?: string; keyboardType?: any; editable?: boolean; multiline?: boolean;
}) {
  return (
    <View style={formStyles.fieldWrap}>
      <Text style={formStyles.label}>{label}</Text>
      <TextInput
        style={[
          formStyles.input,
          !editable && formStyles.inputDisabled,
          multiline && formStyles.inputMulti,
        ]}
        value={value || ''}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#475569"
        keyboardType={keyboardType}
        editable={editable}
        multiline={multiline}
        numberOfLines={multiline ? 3 : 1}
      />
    </View>
  );
}

function PickerRow({
  label, value, options, onSelect,
}: {
  label: string; value: string; options: { label: string; value: string }[];
  onSelect: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  return (
    <View style={formStyles.fieldWrap}>
      <Text style={formStyles.label}>{label}</Text>
      <TouchableOpacity style={formStyles.pickerBtn} onPress={() => setOpen(true)}>
        <Text style={selected ? formStyles.pickerValue : formStyles.pickerPlaceholder}>
          {selected?.label ?? `Pilih ${label}`}
        </Text>
        <Ionicons name="chevron-down" size={16} color="#64748B" />
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity style={formStyles.pickerOverlay} activeOpacity={1} onPress={() => setOpen(false)}>
          <View style={formStyles.pickerSheet}>
            <Text style={formStyles.pickerSheetTitle}>{label}</Text>
            {options.map((o) => (
              <TouchableOpacity
                key={o.value}
                style={[formStyles.pickerOption, o.value === value && formStyles.pickerOptionActive]}
                onPress={() => { onSelect(o.value); setOpen(false); }}
              >
                <Text style={[formStyles.pickerOptionText, o.value === value && { color: '#3B82F6', fontWeight: '700' }]}>
                  {o.label}
                </Text>
                {o.value === value && <Ionicons name="checkmark" size={18} color="#3B82F6" />}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

// ─── Profil Modal ─────────────────────────────────────────────────────────────
function ProfilModal({ idKaryawan }: { idKaryawan: string }) {
  const c = colors[useThemeStore((s) => s.theme)];
  const [form, setForm] = useState<ProfileForm>(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<'datadiri' | 'password'>('datadiri');
  const [passwordForm, setPasswordForm] = useState({ old: '', newPass: '', confirm: '' });
  const [savingPass, setSavingPass] = useState(false);

  const JENIS_KELAMIN = [
    { value: 'Laki-laki', label: 'Laki-laki' },
    { value: 'Perempuan', label: 'Perempuan' },
  ];
  const STATUS_NIKAH = [
    { value: 'Belum Menikah', label: 'Belum Menikah' },
    { value: 'Menikah', label: 'Menikah' },
  ];

  useEffect(() => {
    if (idKaryawan) fetchProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idKaryawan]);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await client.get(`/karyawan/${idKaryawan}`);
      const data = res.data || {};
      setForm({
        id_karyawan: data.id_karyawan ?? '',
        id_user: data.id_user ?? '',
        role: data.role ?? '',
        nip: data.nip ?? '',
        nama: data.nama ?? '',
        email: data.email ?? '',
        no_hp: data.no_hp ?? '',
        alamat: data.alamat ?? '',
        nik: data.nik ?? '',
        tempat_lahir: data.tempat_lahir ?? '',
        tanggal_lahir: data.tanggal_lahir ? data.tanggal_lahir.split('T')[0] : '',
        jenis_kelamin: data.jenis_kelamin ?? '',
        status_pernikahan: data.status_pernikahan ?? '',
        kode_desa_kelurahan: data.kode_desa_kelurahan ?? '',
        dusun: data.dusun ?? '',
        rw: data.rw ?? '',
        rt: data.rt ?? '',
        username: data.username ?? '',
        id_gudang: data.id_gudang ?? '',
        status_karyawan: data.status_karyawan ?? '',
        karyawan_sejak: data.karyawan_sejak ? data.karyawan_sejak.split('T')[0] : '',
        nama_kantor: data.nama_kantor ?? '',
        nama_gudang: data.nama_gudang ?? '',
        nama_unit: data.nama_unit ?? '',
      });
    } catch (err) {
      console.error('Fetch profile error:', err);
      Alert.alert('Gagal', 'Gagal memuat data profil.');
    } finally {
      setLoading(false);
    }
  };

  const field = (key: keyof ProfileForm) => (v: string) =>
    setForm((prev) => ({ ...prev, [key]: v }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        id_karyawan: form.id_karyawan,
        id_user: form.id_user,
        role: form.role,
        nip: form.nip,
        nama: form.nama,
        email: form.email,
        no_hp: form.no_hp,
        alamat: form.alamat,
        nik: form.nik,
        tempat_lahir: form.tempat_lahir,
        tanggal_lahir: form.tanggal_lahir || null,
        jenis_kelamin: form.jenis_kelamin || null,
        status_pernikahan: form.status_pernikahan || null,
        kode_desa_kelurahan: form.kode_desa_kelurahan || null,
        dusun: form.dusun,
        rw: form.rw,
        rt: form.rt,
        username: form.username,
        id_gudang: form.id_gudang || null,
        status_karyawan: form.status_karyawan || null,
        karyawan_sejak: form.karyawan_sejak || null,
      };
      await client.put(`/karyawan/${form.id_karyawan}`, payload);
      Alert.alert('Berhasil ✓', 'Data profil berhasil diperbarui.');
    } catch (err: any) {
      Alert.alert('Gagal', err.response?.data?.message || 'Gagal menyimpan data.');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!passwordForm.old || !passwordForm.newPass || !passwordForm.confirm) {
      Alert.alert('Peringatan', 'Semua field password wajib diisi.');
      return;
    }
    if (passwordForm.newPass !== passwordForm.confirm) {
      Alert.alert('Gagal', 'Password baru dan konfirmasi tidak sama.');
      return;
    }
    setSavingPass(true);
    try {
      await client.put(`/karyawan/${form.id_karyawan}/ganti-password`, {
        old_password: passwordForm.old,
        new_password: passwordForm.newPass,
      });
      Alert.alert('Berhasil ✓', 'Password berhasil diubah.');
      setPasswordForm({ old: '', newPass: '', confirm: '' });
    } catch (err: any) {
      Alert.alert('Gagal', err.response?.data?.message || 'Gagal mengubah password.');
    } finally {
      setSavingPass(false);
    }
  };

  if (loading) {
    return (
      <View style={{ padding: 40, alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text style={{
          color: c.textSecondary,
          marginTop: 12
        }}>Memuat data profil...</Text>
      </View>
    );
  }

  return (
    <View style={formStyles.body}>
      {/* Avatar */}
      <View style={formStyles.avatarContainer}>
        <View style={formStyles.avatarCircle}>
          <Text style={formStyles.avatarInitial}>{form.nama?.charAt(0)?.toUpperCase() ?? '?'}</Text>
        </View>
        <Text style={formStyles.profileName}>{form.nama || '-'}</Text>
        <Text style={formStyles.profileSub}>{form.nama_kantor || ''}</Text>
        {form.nama_unit ? <Text style={formStyles.profileSub}>{form.nama_unit}</Text> : null}
      </View>

      {/* Tab bar */}
      <View style={formStyles.tabRow}>
        <TouchableOpacity
          style={[formStyles.tabBtn, tab === 'datadiri' && formStyles.tabBtnActive]}
          onPress={() => setTab('datadiri')}
        >
          <Ionicons name="person-outline" size={15} color={tab === 'datadiri' ? '#3B82F6' : '#64748B'} />
          <Text style={[formStyles.tabLabel, tab === 'datadiri' && formStyles.tabLabelActive]}>
            Data Diri
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[formStyles.tabBtn, tab === 'password' && formStyles.tabBtnActive]}
          onPress={() => setTab('password')}
        >
          <Ionicons name="lock-closed-outline" size={15} color={tab === 'password' ? '#3B82F6' : '#64748B'} />
          <Text style={[formStyles.tabLabel, tab === 'password' && formStyles.tabLabelActive]}>
            Ganti Password
          </Text>
        </TouchableOpacity>
      </View>

      {/* ── Tab: Data Diri ── */}
      {tab === 'datadiri' && (
        <>
          <Text style={formStyles.sectionHeader}>Data Diri</Text>

          <FieldInput label="NIP" value={form.nip} onChangeText={field('nip')}
            placeholder="Nomor Induk Karyawan" />
          <FieldInput label="NIK" value={form.nik} onChangeText={field('nik')}
            placeholder="Nomor Induk Kependudukan" keyboardType="numeric" />
          <FieldInput label="Nama Lengkap" value={form.nama} onChangeText={field('nama')}
            placeholder="Nama Lengkap" />
          <FieldInput label="Tempat Lahir" value={form.tempat_lahir} onChangeText={field('tempat_lahir')}
            placeholder="Tempat Lahir" />
          <FieldInput label="Tanggal Lahir (YYYY-MM-DD)" value={form.tanggal_lahir}
            onChangeText={field('tanggal_lahir')} placeholder="YYYY-MM-DD" />

          <PickerRow label="Jenis Kelamin" value={form.jenis_kelamin}
            options={JENIS_KELAMIN} onSelect={field('jenis_kelamin')} />
          <PickerRow label="Status Pernikahan" value={form.status_pernikahan}
            options={STATUS_NIKAH} onSelect={field('status_pernikahan')} />

          {/* Read-only fields */}
          <FieldInput label="Kantor" value={form.nama_kantor} editable={false} />
          <FieldInput label="Gudang" value={form.nama_gudang} editable={false} />
          <FieldInput label="Status Karyawan" value={form.status_karyawan} editable={false} />
          <FieldInput label="Karyawan Sejak" value={form.karyawan_sejak} editable={false} />

          <Text style={formStyles.sectionHeader}>Informasi Kontak & Alamat</Text>

          <FieldInput label="Email" value={form.email} onChangeText={field('email')}
            placeholder="email@example.com" keyboardType="email-address" />
          <FieldInput label="Username" value={form.username} onChangeText={field('username')}
            placeholder="Username" />
          <FieldInput label="Nomor Telepon" value={form.no_hp} onChangeText={field('no_hp')}
            placeholder="08xxxxxxxxxx" keyboardType="phone-pad" />
          <FieldInput label="Dusun" value={form.dusun} onChangeText={field('dusun')}
            placeholder="Dusun" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <FieldInput label="RW" value={form.rw} onChangeText={field('rw')} placeholder="RW" />
            </View>
            <View style={{ flex: 1 }}>
              <FieldInput label="RT" value={form.rt} onChangeText={field('rt')} placeholder="RT" />
            </View>
          </View>
          <FieldInput label="Alamat Lengkap" value={form.alamat} onChangeText={field('alamat')}
            placeholder="Alamat lengkap..." multiline />

          <TouchableOpacity
            style={[formStyles.saveBtn, saving && { opacity: 0.6 }]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="save-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
                <Text style={formStyles.saveBtnText}>SIMPAN DATA</Text>
              </>
            )}
          </TouchableOpacity>
        </>
      )}

      {/* ── Tab: Ganti Password ── */}
      {tab === 'password' && (
        <>
          <Text style={formStyles.sectionHeader}>Ganti Password</Text>

          <PasswordField
            label="Password Lama"
            value={passwordForm.old}
            onChangeText={(v) => setPasswordForm((p) => ({ ...p, old: v }))}
            placeholder="Masukkan password lama"
          />
          <PasswordField
            label="Password Baru"
            value={passwordForm.newPass}
            onChangeText={(v) => setPasswordForm((p) => ({ ...p, newPass: v }))}
            placeholder="Masukkan password baru"
          />
          <PasswordField
            label="Konfirmasi Password Baru"
            value={passwordForm.confirm}
            onChangeText={(v) => setPasswordForm((p) => ({ ...p, confirm: v }))}
            placeholder="Ulangi password baru"
          />

          <TouchableOpacity
            style={[formStyles.saveBtn, savingPass && { opacity: 0.6 }]}
            onPress={handleChangePassword}
            disabled={savingPass}
          >
            {savingPass ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="lock-closed-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
                <Text style={formStyles.saveBtnText}>GANTI PASSWORD</Text>
              </>
            )}
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

function PasswordField({ label, value, onChangeText, placeholder }: {
  label: string; value: string; onChangeText: (v: string) => void; placeholder: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <View style={formStyles.fieldWrap}>
      <Text style={formStyles.label}>{label}</Text>
      <View style={formStyles.passWrap}>
        <TextInput
          style={formStyles.passInput}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#475569"
          secureTextEntry={!show}
        />
        <TouchableOpacity onPress={() => setShow((s) => !s)} style={{ padding: 4 }}>
          <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color="#64748B" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Bantuan Modal ────────────────────────────────────────────────────────────
function BantuanModal() {
  const c = colors[useThemeStore((s) => s.theme)];
  const fitur = [
    { icon: 'log-in-outline', title: 'Login', desc: 'Masuk ke sistem dengan username dan password' },
    { icon: 'person-outline', title: 'Profil Pribadi', desc: 'Melihat dan mengelola data pribadi Anda' },
    { icon: 'finger-print-outline', title: 'Absensi Harian', desc: 'Lakukan absen masuk dan pulang setiap hari dengan kamera' },
    { icon: 'calendar-outline', title: 'Jadwal Kerja', desc: 'Melihat jadwal shift dan waktu kerja Anda' },
    { icon: 'calendar-clear-outline', title: 'Cuti / Izin', desc: 'Mengajukan permohonan cuti atau izin kepada atasan' },
    { icon: 'cash-outline', title: 'Slip Gaji', desc: 'Melihat slip gaji bulanan secara transparan' },
    { icon: 'document-text-outline', title: 'Laporan Kinerja', desc: 'Mengirimkan laporan aktivitas harian' },
  ];
  const langkah = [
    { no: 1, judul: 'Login ke Sistem', desc: 'Masukkan username dan password Anda di halaman login' },
    { no: 2, judul: 'Dashboard Utama', desc: 'Lihat ringkasan informasi penting Anda' },
    { no: 3, judul: 'Absensi Harian', desc: "Tekan 'Absen Masuk' atau 'Absen Pulang', ambil foto, lalu kirim" },
    { no: 4, judul: 'Cek Jadwal', desc: 'Lihat jadwal kerja Anda di menu Jadwal Shift' },
    { no: 5, judul: 'Ajukan Cuti/Izin', desc: 'Klik menu Cuti/Izin dan isi form pengajuan' },
    { no: 6, judul: 'Lihat Slip Gaji', desc: 'Akses slip gaji bulanan di menu Slip Gaji' },
  ];
  return (
    <View style={modalStyles.body}>
      <View style={[modalStyles.infoCard, { backgroundColor: c.card, borderColor: c.border }]}>
        <Text style={[modalStyles.sectionTitle, { color: c.text }]}>📋 Panduan Karyawan</Text>
        <Text style={[modalStyles.overviewText, { color: c.textSecondary }]}>
          Karyawan memiliki akses untuk melakukan login, melihat data pribadi, melakukan absensi harian,
          melihat jadwal kerja, mengajukan cuti/izin, dan melihat slip gaji bulanan.
        </Text>
      </View>
      <Text style={[modalStyles.groupLabel, { color: c.textSecondary }]}>Fitur yang Tersedia</Text>
      {fitur.map((f) => (
        <View key={f.title} style={[modalStyles.featureRow, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={modalStyles.featureIconWrap}>
            <Ionicons name={f.icon as any} size={20} color="#3B82F6" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[modalStyles.featureTitle, { color: c.text }]}>{f.title}</Text>
            <Text style={[modalStyles.featureDesc, { color: c.textSecondary }]}>{f.desc}</Text>
          </View>
        </View>
      ))}
      <Text style={[modalStyles.groupLabel, { marginTop: 16, color: c.textSecondary }]}>Cara Penggunaan</Text>
      {langkah.map((l) => (
        <View key={l.no} style={modalStyles.stepRow}>
          <View style={modalStyles.stepBadge}>
            <Text style={modalStyles.stepNo}>{l.no}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[modalStyles.featureTitle, { color: c.text }]}>{l.judul}</Text>
            <Text style={[modalStyles.featureDesc, { color: c.textSecondary }]}>{l.desc}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

// ─── Tentang Modal ────────────────────────────────────────────────────────────
function TentangModal() {
  const c = colors[useThemeStore((s) => s.theme)];
  const fitur = [
    { icon: 'calendar-outline', title: 'Manajemen Karyawan & Shift', desc: 'Kelola data karyawan, departemen, dan jadwal kerja', color: '#6366F1' },
    { icon: 'cash-outline', title: 'Sistem Penggajian', desc: 'Otomatisasi perhitungan gaji berdasarkan absensi dan lembur', color: '#06B6D4' },
    { icon: 'finger-print-outline', title: 'Sistem Absensi', desc: 'Pencatatan absensi real-time dengan tracking lokasi GPS', color: '#F43F5E' },
  ];
  const keunggulan = [
    'Dashboard yang intuitif dan mudah digunakan',
    'Real-time tracking absensi dengan fitur geolocation',
    'Laporan komprehensif dengan transparansi data',
    'Mobile responsive design',
    'Support multi-cabang, gudang, dan kantor',
  ];
  return (
    <View style={modalStyles.body}>
      <View style={[modalStyles.infoCard, { alignItems: 'center', paddingVertical: 24, backgroundColor: c.card, borderColor: c.border }]}>
        <View style={modalStyles.appLogoCircle}>
          <Ionicons name="people-outline" size={40} color="#3B82F6" />
        </View>
        <Text style={[modalStyles.appName, { color: c.text }]}>HRM System</Text>
        <Text style={modalStyles.appVersion}>Versi v1.0.0</Text>
        <Text style={[modalStyles.appDesc, { color: c.textSecondary }]}>Human Resource Management System — Solusi Manajemen SDM Terintegrasi</Text>
      </View>
      <Text style={[modalStyles.groupLabel, { color: c.textSecondary }]}>Fitur Utama</Text>
      {fitur.map((f) => (
        <View key={f.title} style={[modalStyles.featureRow, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={[modalStyles.featureIconWrap, { backgroundColor: f.color + '22' }]}>
            <Ionicons name={f.icon as any} size={20} color={f.color} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[modalStyles.featureTitle, { color: c.text }]}>{f.title}</Text>
            <Text style={[modalStyles.featureDesc, { color: c.textSecondary }]}>{f.desc}</Text>
          </View>
        </View>
      ))}
      <Text style={[modalStyles.groupLabel, { marginTop: 16, color: c.textSecondary }]}>Keunggulan</Text>
      <View style={[modalStyles.infoCard, { backgroundColor: c.card, borderColor: c.border }]}>
        {keunggulan.map((k) => (
          <View key={k} style={modalStyles.checkRow}>
            <Ionicons name="checkmark-circle" size={18} color="#34D399" style={{ marginRight: 10 }} />
            <Text style={[modalStyles.checkText, { color: c.text }]}>{k}</Text>
          </View>
        ))}
      </View>
      <Text style={[modalStyles.groupLabel, { marginTop: 16, color: c.textSecondary }]}>Informasi</Text>
      <View style={[modalStyles.infoCard, { backgroundColor: c.card, borderColor: c.border }]}>
        {[
          { label: 'Versi Aplikasi', value: 'v1.0.0' },
          { label: 'Release', value: 'Desember 2025' },
          { label: 'Mitra', value: 'PT. Delapan Delapan Logistics' },
        ].map((row) => (
          <View key={row.label} style={[modalStyles.infoRow, { borderBottomWidth: 0, borderBottomColor: c.border }]}>
            <Text style={[modalStyles.infoLabel, { flex: 1, color: c.textSecondary }]}>{row.label}</Text>
            <Text style={[modalStyles.infoValue, { color: c.text }]}>{row.value}</Text>
          </View>
        ))}
      </View>
      <TouchableOpacity
        style={modalStyles.contactButton}
        onPress={() => Linking.openURL('mailto:muhammadrifkifiransah@gmail.com')}
      >
        <Ionicons name="mail-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
        <Text style={modalStyles.contactButtonText}>Hubungi Dukungan</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function Profile() {
  const [userName, setUserName] = useState<string>('Karyawan');
  const [userRole, setUserRole] = useState<string>('');
  const [namaKantor, setNamaKantor] = useState<string>('');
  const [idKaryawan, setIdKaryawan] = useState<string>('');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  const theme = useThemeStore((s) => s.theme);
  const c = colors[theme];

  const logout = useAuthStore((state) => state.setLogout || state.logout);
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    const loadUserData = async () => {
      const storedName = await SecureStore.getItemAsync('nama_lengkap');
      const storedRole = await SecureStore.getItemAsync('id_role');
      const storedKantor = await SecureStore.getItemAsync('nama_kantor');
      const storedId = await SecureStore.getItemAsync('id_karyawan');

      if (storedName) setUserName(storedName);
      else if (user?.nama) setUserName(user.nama);
      if (storedRole) setUserRole(storedRole);
      if (storedKantor) setNamaKantor(storedKantor);
      if (storedId) setIdKaryawan(storedId);
    };
    loadUserData();
  }, []);

  const handleLogout = () => {
    Alert.alert('Konfirmasi Logout', 'Apakah Anda yakin ingin keluar?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: async () => { await logout(); } },
    ]);
  };

  const menuSections = [
    {
      label: 'Akun',
      items: [
        {
          id: 'profil' as ActiveModal,
          icon: 'person-outline',
          iconColor: '#3B82F6',
          iconBg: '#1E3A8A',
          title: 'Profil Karyawan',
          subtitle: 'Edit data diri & ganti password',
        },
      ],
    },
    {
      label: 'Informasi',
      items: [
        {
          id: 'bantuan' as ActiveModal,
          icon: 'help-circle-outline',
          iconColor: '#10B981',
          iconBg: '#064E3B',
          title: 'Panduan & Bantuan',
          subtitle: 'Cara penggunaan aplikasi',
        },
        {
          id: 'tentang' as ActiveModal,
          icon: 'information-circle-outline',
          iconColor: '#F59E0B',
          iconBg: '#78350F',
          title: 'Tentang Aplikasi',
          subtitle: 'Versi, tim, dan fitur HRM System',
        },
        {
          id: 'tema' as ActiveModal,
          icon: 'moon-outline',
          iconColor: '#A855F7',
          iconBg: '#581C87',
          title: 'Tema Aplikasi',
          subtitle: 'Ubah ke mode gelap atau terang',
        },
      ],
    },
  ];

  const modalTitles: Record<string, string> = {
    profil: 'Profil Karyawan',
    bantuan: 'Panduan & Bantuan',
    tentang: 'Tentang Aplikasi',
    tema: 'Pengaturan Tema',
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.background }]}>
      <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Profile Header */}
        <View style={[styles.profileHeader, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitial}>{userName.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.nameText, { color: c.text }]}>{userName}</Text>
            {namaKantor ? (
              <Text style={[styles.officeText, { color: c.textSecondary }]}>
                <Ionicons name="business-outline" size={12} color={c.textSecondary} /> {namaKantor}
              </Text>
            ) : null}
            {userRole ? (
              <View style={styles.roleBadge}>
                <Text style={styles.roleBadgeText}>Role {userRole}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Menu Sections */}
        {menuSections.map((section) => (
          <View key={section.label} style={{ marginBottom: 20 }}>
            <Text style={styles.sectionLabel}>{section.label}</Text>
            <View style={[styles.menuCard, { backgroundColor: c.card, borderColor: c.border }]}>
              {section.items.map((item, idx) => (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.menuItem, idx < section.items.length - 1 && { borderBottomWidth: 1, borderBottomColor: c.border }]}
                  onPress={() => setActiveModal(item.id)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.menuIconWrap, { backgroundColor: item.iconBg }]}>
                    <Ionicons name={item.icon as any} size={20} color={item.iconColor} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.menuTitle, { color: c.text }]}>{item.title}</Text>
                    <Text style={[styles.menuSubtitle, { color: c.textSecondary }]}>{item.subtitle}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={c.textSecondary} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* Logout */}
        <TouchableOpacity style={[styles.logoutButton, { backgroundColor: c.card, borderColor: '#EF4444' }]} onPress={handleLogout} activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={20} color="#EF4444" style={{ marginRight: 10 }} />
          <Text style={styles.logoutText}>Keluar dari Aplikasi</Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>HRM System v1.0.0</Text>
      </ScrollView>

      {/* Detail Modal (in-screen overlay, tab bar tetap terlihat) */}
      {activeModal && (
        <View style={[modalStyles.overlay, { backgroundColor: c.background }]}>
          <View style={[modalStyles.header, { borderBottomColor: c.border }]}>
            <Text style={[modalStyles.headerTitle, { color: c.text }]}>{modalTitles[activeModal]}</Text>
            <TouchableOpacity onPress={() => setActiveModal(null)} style={modalStyles.closeBtn}>
              <Ionicons name="close" size={24} color={c.textSecondary} />
            </TouchableOpacity>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={modalStyles.body}>
            {activeModal === 'profil' && <ProfilModal idKaryawan={idKaryawan} />}
            {activeModal === 'bantuan' && <BantuanModal />}
            {activeModal === 'tentang' && <TentangModal />}
            {activeModal === 'tema' && (
              <View>
                <Text style={[modalStyles.sectionTitle, { color: c.text }]}>Pilih Mode Tampilan</Text>
                <Text style={[modalStyles.overviewText, { color: c.textSecondary }]}>
                  Sesuaikan tampilan aplikasi sesuai kenyamanan Anda.
                </Text>

                <TouchableOpacity
                  style={[
                    modalStyles.themeOption,
                    theme === 'light' && modalStyles.themeOptionActive,
                    { backgroundColor: c.card, borderColor: theme === 'light' ? c.primary : c.border },
                  ]}
                  onPress={() => useThemeStore.getState().setTheme('light')}
                  activeOpacity={0.8}
                >
                  <View style={[modalStyles.themeIconWrap, { backgroundColor: '#FBBF24' + '22' }]}>
                    <Ionicons name="sunny" size={26} color="#FBBF24" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[modalStyles.themeOptionTitle, { color: c.text }]}>Mode Terang</Text>
                    <Text style={[modalStyles.themeOptionDesc, { color: c.textSecondary }]}>
                      Latar belakang cerah, nyaman untuk siang hari.
                    </Text>
                  </View>
                  {theme === 'light' && (
                    <Ionicons name="checkmark-circle" size={24} color={c.primary} />
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    modalStyles.themeOption,
                    theme === 'dark' && modalStyles.themeOptionActive,
                    { backgroundColor: c.card, borderColor: theme === 'dark' ? c.primary : c.border },
                  ]}
                  onPress={() => useThemeStore.getState().setTheme('dark')}
                  activeOpacity={0.8}
                >
                  <View style={[modalStyles.themeIconWrap, { backgroundColor: '#6366F1' + '22' }]}>
                    <Ionicons name="moon" size={26} color="#818CF8" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[modalStyles.themeOptionTitle, { color: c.text }]}>Mode Gelap</Text>
                    <Text style={[modalStyles.themeOptionDesc, { color: c.textSecondary }]}>
                      Latar belakang gelap, hemat baterai dan nyaman di malam hari.
                    </Text>
                  </View>
                  {theme === 'dark' && (
                    <Ionicons name="checkmark-circle" size={24} color={c.primary} />
                  )}
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      )}
    </SafeAreaView>
  );
}

// ─── Main Styles ──────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    paddingTop: 16,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 0,
    paddingBottom: 60,
  },
  profileHeader: {
    backgroundColor: '#1E293B',
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: '#334155',
  },
  avatarCircle: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: '#1E3A8A', justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: '#3B82F6',
  },
  avatarInitial: { fontSize: 26, fontWeight: 'bold', color: '#60A5FA' },
  nameText: {
    fontSize: 18, fontWeight: 'bold', color: '#F8FAFC',
    marginBottom: 2
  },
  officeText: {
    fontSize: 13, color: '#94A3B8',
    marginBottom: 6
  },
  roleBadge: {
    alignSelf: 'flex-start', backgroundColor: '#1E3A8A',
    paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10,
  },
  roleBadgeText: { color: '#60A5FA', fontSize: 12, fontWeight: '600' },
  sectionLabel: {
    fontSize: 12, fontWeight: '700', color: '#64748B',
    textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8, marginLeft: 4,
  },
  menuCard: {
    backgroundColor: '#1E293B', borderRadius: 16,
    borderWidth: 1, borderColor: '#334155', overflow: 'hidden',
  },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 14 },
  menuItemBorder: { borderBottomWidth: 1, borderBottomColor: '#334155' },
  menuIconWrap: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  menuTitle: { fontSize: 15, fontWeight: '600', color: '#F1F5F9', marginBottom: 2 },
  menuSubtitle: { fontSize: 12, color: '#64748B' },
  logoutButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#1E293B', borderRadius: 14, height: 52,
    borderWidth: 1, borderColor: '#EF4444', marginBottom: 16,
  },
  logoutText: { color: '#EF4444', fontSize: 16, fontWeight: 'bold' },
  versionText: { textAlign: 'center', color: '#334155', fontSize: 12 },
});

// ─── Modal Styles ─────────────────────────────────────────────────────────────
const modalStyles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#0F172A',
    zIndex: 10,
  },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 20, paddingTop: 45,
    borderBottomWidth: 1, borderBottomColor: '#1E293B',
  },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#F8FAFC' },
  closeBtn: { padding: 4 },
  body: { padding: 20, paddingBottom: 40 },
  themeOption: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    borderRadius: 16, borderWidth: 1.5, padding: 16,
    marginBottom: 14,
  },
  themeOptionActive: {
    borderWidth: 2,
  },
  themeIconWrap: {
    width: 52, height: 52, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  themeOptionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 3 },
  themeOptionDesc: { fontSize: 12.5, lineHeight: 18 },
  infoCard: {
    backgroundColor: '#1E293B', borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: '#334155', marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#334155',
  },
  infoLabel: { fontSize: 12, color: '#64748B', marginBottom: 2 },
  infoValue: { fontSize: 14, fontWeight: '600', color: '#E2E8F0' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#F1F5F9', marginBottom: 10 },
  overviewText: {
    fontSize: 13, color: '#94A3B8',
    lineHeight: 20
  },
  groupLabel: {
    fontSize: 12, fontWeight: '700', color: '#64748B',
    textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10, marginLeft: 2,
  },
  featureRow: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    backgroundColor: '#1E293B', borderRadius: 12, padding: 14,
    marginBottom: 8, borderWidth: 1, borderColor: '#334155',
  },
  featureIconWrap: {
    width: 38, height: 38, borderRadius: 10,
    backgroundColor: '#1E3A8A', justifyContent: 'center', alignItems: 'center',
  },
  featureTitle: { fontSize: 14, fontWeight: '600', color: '#F1F5F9', marginBottom: 2 },
  featureDesc: { fontSize: 12, color: '#64748B', lineHeight: 18 },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 10 },
  stepBadge: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#1E3A8A', justifyContent: 'center', alignItems: 'center',
  },
  stepNo: { fontSize: 14, fontWeight: 'bold', color: '#60A5FA' },
  appLogoCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#1E3A8A', justifyContent: 'center', alignItems: 'center', marginBottom: 12,
  },
  appName: {
    fontSize: 22, fontWeight: 'bold', color: '#F8FAFC',
    marginBottom: 4
  },
  appVersion: { fontSize: 13, color: '#6366F1', fontWeight: '600', marginBottom: 8 },
  appDesc: {
    fontSize: 13, color: '#94A3B8',
    textAlign: 'center', lineHeight: 20
  },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 },
  checkText: { fontSize: 13, color: '#CBD5E1', flex: 1, lineHeight: 20 },
  contactButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#2563EB', borderRadius: 14, height: 50, marginTop: 20,
  },
  contactButtonText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
});

// ─── Form Styles ──────────────────────────────────────────────────────────────
const formStyles = StyleSheet.create({
  body: { padding: 20, paddingBottom: 40 },
  avatarContainer: { alignItems: 'center', marginBottom: 24 },
  avatarCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: '#1E3A8A', justifyContent: 'center', alignItems: 'center',
    borderWidth: 3, borderColor: '#3B82F6', marginBottom: 12,
  },
  avatarInitial: { fontSize: 32, fontWeight: 'bold', color: '#60A5FA' },
  profileName: {
    fontSize: 20, fontWeight: 'bold', color: '#F8FAFC',
    marginBottom: 4
  },
  profileSub: { fontSize: 13, color: '#64748B' },
  tabRow: {
    flexDirection: 'row', backgroundColor: '#1E293B',
    borderRadius: 12, padding: 4, marginBottom: 20,
    borderWidth: 1, borderColor: '#334155',
  },
  tabBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 10, gap: 6, borderRadius: 10,
  },
  tabBtnActive: { backgroundColor: '#0F172A' },
  tabLabel: { fontSize: 13, color: '#64748B', fontWeight: '600' },
  tabLabelActive: { color: '#3B82F6' },
  sectionHeader: {
    fontSize: 13, fontWeight: '700', color: '#94A3B8',

    textTransform: 'uppercase', letterSpacing: 0.8,
    marginTop: 16, marginBottom: 12, marginLeft: 2,
  },
  fieldWrap: { marginBottom: 14 },
  label: {
    fontSize: 13, color: '#94A3B8',
    marginBottom: 6, fontWeight: '500'
  },
  input: {
    backgroundColor: '#1E293B', borderRadius: 10, borderWidth: 1,
    borderColor: '#334155', paddingHorizontal: 14, paddingVertical: 12,
    color: '#F1F5F9', fontSize: 14,
  },
  inputDisabled: { backgroundColor: '#0F172A', color: '#475569' },
  inputMulti: { height: 90, textAlignVertical: 'top' },
  pickerBtn: {
    backgroundColor: '#1E293B', borderRadius: 10, borderWidth: 1,
    borderColor: '#334155', paddingHorizontal: 14, paddingVertical: 13,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  pickerValue: { color: '#F1F5F9', fontSize: 14 },
  pickerPlaceholder: { color: '#475569', fontSize: 14 },
  pickerOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  pickerSheet: {
    backgroundColor: '#1E293B', borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 20, paddingBottom: 36,
  },
  pickerSheetTitle: {
    fontSize: 16, fontWeight: '700', color: '#F8FAFC',

    marginBottom: 16, textAlign: 'center',
  },
  pickerOption: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 14, paddingHorizontal: 8,
    borderBottomWidth: 1, borderBottomColor: '#334155',
  },
  pickerOptionActive: { backgroundColor: 'rgba(59,130,246,0.08)', borderRadius: 10 },
  pickerOptionText: { fontSize: 15, color: '#E2E8F0' },
  saveBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#2563EB', borderRadius: 14, height: 52, marginTop: 20,
  },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  passWrap: {
    backgroundColor: '#1E293B', borderRadius: 10, borderWidth: 1,
    borderColor: '#334155', paddingHorizontal: 14, paddingVertical: 4,
    flexDirection: 'row', alignItems: 'center',
  },
  passInput: { flex: 1, color: '#F1F5F9', fontSize: 14, paddingVertical: 10 },
});
