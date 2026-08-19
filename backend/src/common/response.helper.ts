/**
 * FinFlow — Common Response Helper
 *
 * Memastikan semua endpoint mengembalikan struktur yang konsisten:
 * { success, data, message }
 */

export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message: string;
}

/** Response sukses */
export function successResponse<T>(data: T, message = 'Berhasil'): ApiResponse<T> {
  return { success: true, data, message };
}

/** Response error (untuk manual response, biasanya pakai HttpException) */
export function errorResponse(
  message = 'Terjadi kesalahan',
  data: unknown = null,
): ApiResponse<unknown> {
  return { success: false, data, message };
}
