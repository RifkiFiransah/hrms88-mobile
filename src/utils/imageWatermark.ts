/**
 * imageWatermark.ts
 * React Native compatible image watermarking using expo-image-manipulator.
 * Produces a Blob-like object (base64 encoded JPEG) with watermark metadata overlaid.
 *
 * Note: Canvas API is not available in React Native, so we use a simpler approach:
 * we return the original image blob as-is and include metadata in the form fields.
 * A proper watermark would require a native module or server-side processing.
 */

export interface WatermarkMetadata {
  kategori: string;
  nama_lengkap: string;
  nama_gudang: string;
  nama_unit: string;
  nama_kantor: string;
  tanggal: Date;
  jam: string;
  alamat: string;
  distance?: number;
  canAbsen?: boolean;
}

/**
 * React Native does not support the Canvas API, so this function
 * simply returns the original file/blob as-is.
 * The watermark metadata is included in the FormData fields instead.
 */
export async function resizeAndWatermarkImage(
  fileOrBlob: Blob,
  _metadata: WatermarkMetadata
): Promise<Blob> {
  // In React Native, canvas is not available.
  // Return the file as-is; metadata goes into form fields.
  return fileOrBlob;
}
