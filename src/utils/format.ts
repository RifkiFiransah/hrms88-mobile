import client from '../api/client';

export const BULAN_INDO = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const getNamaBulan = (bulan: number | string): string => {
  const idx = Number(bulan) - 1;
  return BULAN_INDO[idx] || String(bulan || '-');
};

export const formatRupiah = (value: number | string | null | undefined): string => {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return 'Rp 0';
  return 'Rp ' + Math.round(num).toLocaleString('id-ID');
};

export const formatTanggalIndo = (dateStr?: string | null): string => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

export const getJakartaDateString = (date: Date = new Date()): string =>
  date.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });

export const stripHtml = (raw?: string | null): string => {
  if (!raw) return '';
  return String(raw)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

export const getFileBaseUrl = (): string => {
  const envUrl =
    process.env.EXPO_PUBLIC_FILE_BASE_URL || process.env.VITE_FILE_BASE_URL;
  if (envUrl) return envUrl.replace(/\/$/, '');
  const api = client.defaults.baseURL || '';
  return api.replace(/\/v1\/api\/?$/, '').replace(/\/$/, '');
};
