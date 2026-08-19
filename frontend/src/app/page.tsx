/**
 * Root page — middleware di src/middleware.ts menangani redirect:
 * - Belum login  → /auth/login
 * - Sudah login  → /dashboard
 *
 * Komponen ini tidak akan pernah di-render karena middleware
 * selalu redirect sebelum halaman ini dimuat.
 */
export default function HomePage() {
  return null;
}

