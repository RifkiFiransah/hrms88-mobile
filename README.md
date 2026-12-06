# HRMS Mobile

Aplikasi mobile **HRMS (Human Resource Management System)**. Dibangun dengan React Native, aplikasi ini memudahkan karyawan melakukan absensi berbasis GPS dan kamera, mengajukan cuti/izin, melihat slip gaji, mengisi laporan harian, mengecek jadwal shift, dan membaca pengumuman kantor.

## Fitur

- **Dashboard** berisi sapaan, jam realtime WIB, status kehadiran hari ini, jadwal shift hari ini, dan rekap bulanan (hadir, telat, cuti/izin, alpha).
- **Absensi kehadiran**:
  - Validasi lokasi GPS dengan radius maksimal **60 meter** dari kantor (rumus Haversine).
  - Peta interaktif (Leaflet + OpenStreetMap) via WebView untuk melihat posisi kantor, posisi user, dan radius absensi.
  - Foto selfie kamera depan sebagai bukti absen masuk/pulang.
  - Sinkronisasi waktu server (`/server-time`) agar jam absensi akurat.
  - Absen pulang hanya aktif setelah absen masuk.
- **Cuti / Izin**: lihat riwayat, filter status, ajukan cuti/izin dengan lampiran foto.
- **Slip Gaji**: daftar gaji per periode dan rincian gaji pokok, bonus, lembur, potongan, dan total.
- **Laporan Harian**: tulis, ubah, dan lihat laporan aktivitas kerja harian.
- **Jadwal Shift**: jadwal bulanan per minggu beserta jam masuk dan pulang.
- **Pengumuman**: daftar informasi kantor lengkap dengan lampiran gambar.
- **Profil**: lihat/ubah data karyawan, ganti password, panduan & bantuan, tentang aplikasi.
- **Tema gelap/terang** yang tersimpan otomatis.

## Tech Stack

| Kategori         | Teknologi                                                        |
| ---------------- | ---------------------------------------------------------------- |
| Framework        | Expo SDK 58, React Native 0.88                                   |
| Bahasa           | TypeScript / JavaScript                                          |
| UI & Navigasi    | React Navigation (Native Stack + Bottom Tabs), Expo Vector Icons |
| State Management | Zustand                                                          |
| HTTP Client      | Axios                                                            |
| Penyimpanan      | Expo SecureStore                                                 |
| Lokasi           | Expo Location                                                    |
| Kamera & Galeri  | Expo Camera, Expo Image Picker                                   |
| Peta             | react-native-webview + Leaflet + OpenStreetMap                   |

## Prasyarat

- **Node.js** 20+ dan npm.
- **Expo Go** di HP (untuk development cepat) atau Android Studio/Xcode (untuk native build).
- HP dan komputer berada di **jaringan Wi-Fi yang sama** jika memakai API server lokal.

## Instalasi

```bash
npm install
```

## Konfigurasi Environment

Buat file `.env` di root project (file ini sudah masuk `.gitignore`):

```env
# Gunakan IP LAN komputer/server, bukan localhost atau 10.0.2.2 untuk HP fisik
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.23:9090/v1/api
EXPO_PUBLIC_FILE_BASE_URL=http://192.168.1.23:9090

# Opsional, fallback kompatibilitas versi web
VITE_API_BASE_URL=http://192.168.1.23:9090/v1/api
VITE_FILE_BASE_URL=http://192.168.1.23:9090
```

- `EXPO_PUBLIC_API_BASE_URL`: base URL endpoint API.
- `EXPO_PUBLIC_FILE_BASE_URL`: base URL untuk file/gambar lampiran (gaji, pengumuman, cuti).

Jika `.env` tidak diisi, aplikasi memakai default `http://192.168.1.23:9090/v1/api`.

## Menjalankan Aplikasi

```bash
npm start          # Metro bundler (Expo Go / dev client)
npm run android    # Build & jalan di Android
npm run ios        # Build & jalan di iOS (butuh macOS/Xcode)
npm run web        # Jalan di browser
```

Untuk HP fisik via Expo Go:

1. Jalankan `npm start`.
2. Pastikan HP dan komputer satu jaringan.
3. Scan QR code dari Expo Go.
4. Pastikan `EXPO_PUBLIC_API_BASE_URL` memakai IP LAN komputer, bukan `localhost`.

## Endpoint API yang Digunakan

| Method | Endpoint                                    | Keterangan                                   |
| ------ | ------------------------------------------- | -------------------------------------------- |
| POST   | `/login`                                    | Autentikasi, mengembalikan token & data user |
| GET    | `/server-time`                              | Sinkronisasi jam server                      |
| GET    | `/absensi-cek/:id_karyawan/:tanggal`        | Cek absensi pada tanggal tertentu            |
| GET    | `/absensi-bulan/:id_karyawan/:bulan/:tahun` | Rekap absensi bulanan                        |
| POST   | `/absensi-masuk`                            | Kirim absen masuk (multipart/foto)           |
| PUT    | `/absensi-pulang/:id_absensi`               | Kirim absen pulang (multipart/foto)          |
| POST   | `/cuti-izin/filters`                        | Daftar cuti/izin dengan filter               |
| POST   | `/cuti-izin`                                | Ajukan cuti/izin (multipart/lampiran)        |
| GET    | `/gaji/karyawan/:id_karyawan`               | Daftar slip gaji karyawan                    |
| GET    | `/gaji/:id_gaji`                            | Detail slip gaji                             |
| GET    | `/kinerja/karyawan/:id_karyawan`            | Daftar laporan harian                        |
| GET    | `/kinerja/hari-ini/:id_karyawan/:tanggal`   | Laporan hari ini                             |
| GET    | `/kinerja/:id_rekap`                        | Detail laporan                               |
| POST   | `/kinerja`                                  | Buat laporan harian                          |
| PUT    | `/kinerja/:id_rekap`                        | Ubah laporan harian                          |
| GET    | `/jadwal-shift/:id/:dd/:mm/:yyyy`           | Jadwal shift harian                          |
| POST   | `/jadwal-shift/detail`                      | Jadwal shift bulanan                         |
| POST   | `/pengumuman/filters`                       | Daftar pengumuman                            |
| GET    | `/karyawan/:id_karyawan`                    | Detail profil karyawan                       |
| PUT    | `/karyawan/:id_karyawan`                    | Ubah profil                                  |
| PUT    | `/karyawan/:id_karyawan/ganti-password`     | Ganti password                               |

## Alur Absensi

1. Aplikasi memuat data karyawan dan koordinat kantor dari SecureStore.
2. GPS mengambil posisi user, lalu menghitung jarak ke kantor.
3. Tombol absen aktif hanya jika jarak **≤ 60 meter**.
4. Kamera depan mengambil foto, lalu dikirim sebagai `multipart/form-data`.
5. Jam dan tanggal memakai waktu server (`Asia/Jakarta`).

## License

This project is licensed under the [MIT License](LICENSE).

Happy coding!
