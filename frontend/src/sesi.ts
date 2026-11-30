// Sesi login (token JWT dari /api/auth/login) disimpan di localStorage.
// Fungsi murni (inisial, tujuanAman, validasiAkun) dites di sesi.test.ts.

export type Pengguna = { id: number; nama: string; email: string; role: 'user' | 'admin' };
export type Sesi = { token: string; user: Pengguna };

const KUNCI = 'foundit_sesi';

export function ambilSesi(): Sesi | null {
  try {
    const s = JSON.parse(localStorage.getItem(KUNCI) ?? 'null');
    return s?.token && s?.user ? s : null;
  } catch {
    return null;
  }
}

export const simpanSesi = (s: Sesi) => localStorage.setItem(KUNCI, JSON.stringify(s));
export const hapusSesi = () => localStorage.removeItem(KUNCI);

export function inisial(nama: string) {
  const kata = nama.trim().split(/\s+/).filter(Boolean);
  if (kata.length === 0) return '?';
  return (kata[0][0] + (kata.length > 1 ? kata[kata.length - 1][0] : '')).toUpperCase();
}

// Hanya path di situs ini, supaya ?lanjut= tidak bisa dipakai buat redirect ke situs lain.
export function tujuanAman(lanjut: string | null, cadangan = '/') {
  return lanjut && lanjut.startsWith('/') && !lanjut.startsWith('//') && !lanjut.startsWith('/\\') ? lanjut : cadangan;
}

export type ModeAkun = 'masuk' | 'daftar';
export type IsianAkun = { nama: string; email: string; password: string };

// Aturan sama dengan backend/routes/auth.js, supaya error ketahuan sebelum kirim.
export function validasiAkun(mode: ModeAkun, v: IsianAkun): string | null {
  if (mode === 'daftar' && !v.nama.trim()) return 'Nama wajib diisi.';
  if (mode === 'daftar' && v.nama.trim().length > 100) return 'Nama maksimal 100 karakter.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) return 'Format email tidak valid.';
  if (!v.password) return 'Password wajib diisi.';
  if (mode === 'daftar' && v.password.length < 8) return 'Password minimal 8 karakter.';
  if (new TextEncoder().encode(v.password).length > 72) return 'Password terlalu panjang.';
  return null;
}

export function keMasuk() {
  location.assign('/masuk?lanjut=' + encodeURIComponent(location.pathname + location.search));
}

// fetch dengan header Authorization. Tanpa sesi atau token kedaluwarsa (401) -> ke halaman masuk.
export async function fetchAuth(url: string, init: RequestInit = {}) {
  const s = ambilSesi();
  if (!s) {
    keMasuk();
    throw new Error('Silakan login terlebih dahulu.');
  }
  const headers = new Headers(init.headers);
  headers.set('Authorization', 'Bearer ' + s.token);
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401) {
    hapusSesi();
    keMasuk();
    throw new Error('Sesi habis, silakan login lagi.');
  }
  return res;
}

// Ambil JSON, atau lempar pesan error dari backend ({ error }).
export async function bacaJson<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { error?: string }).error || `Server menjawab ${res.status}.`);
  return body as T;
}
