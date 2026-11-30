// Akses API klaim (backend/routes/claims.js).
//   POST /api/claims      multipart: found_report_id, match_id?, ktm, bukti[], jawaban_verifikasi, setuju
//                         -> 201 Klaim + access_token (disimpan di sessionStorage untuk melihat status)
//   GET  /api/claims/:id  header x-claim-token -> Klaim
import type { StatusKlaim } from './klaimLogic.ts';

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

export type Klaim = {
  id: number;
  match_id: number | null;
  found_report_id?: number;
  status: StatusKlaim;
  alasan_tolak?: string | null;
  kode_serah_terima?: string | null;
  lokasi_pengambilan?: string | null;
  access_token?: string;
  createdAt: string;
  updatedAt?: string;
};

export type KirimKlaim = {
  matchId: number | null;
  temuanId: number;
  ktm: File;
  bukti: File[];
  jawabanVerifikasi: string;
};

const tokenKey = (id: number) => `foundit_claim_token_${id}`;

// POST: Mengirim pengajuan klaim
export async function kirimKlaim(data: KirimKlaim): Promise<Klaim> {
  // Validasi ID barang temuan
  if (!Number.isInteger(data.temuanId) || data.temuanId <= 0) {
    throw new Error('ID barang temuan tidak valid.');
  }

  const body = new FormData();

  // ID barang temuan wajib dikirim
  body.append('found_report_id', String(data.temuanId));

  // Match ID bersifat opsional
  if (data.matchId != null) {
    body.append('match_id', String(data.matchId));
  }

  body.append('ktm', data.ktm);

  data.bukti.forEach((f) => {
    body.append('bukti', f);
  });

  body.append('jawaban_verifikasi', data.jawabanVerifikasi);

  // Persetujuan sudah divalidasi pada form
  body.append('setuju', 'true');

  const res = await fetch(`${BASE}/api/claims`, {
    method: 'POST',
    body,
  });

  if (!res.ok) {
    const isi = (await res.json().catch(() => ({}))) as {
      error?: string;
    };

    throw new Error(
      isi.error || `Server menjawab ${res.status}.`
    );
  }

  const klaim = (await res.json()) as Klaim;

  // Simpan token untuk mengakses status klaim
  if (klaim.access_token) {
    sessionStorage.setItem(
      tokenKey(klaim.id),
      klaim.access_token
    );
  }

  return klaim;
}

// GET: Mengambil status klaim
export async function ambilKlaim(id: number): Promise<Klaim> {
  const token = sessionStorage.getItem(tokenKey(id));

  const headers: Record<string, string> = {};

  if (token) {
    headers['x-claim-token'] = token;
  }

  const res = await fetch(`${BASE}/api/claims/${id}`, {
    method: 'GET',
    headers,
  });

  if (!res.ok) {
    const isi = (await res.json().catch(() => ({}))) as {
      error?: string;
    };

    throw new Error(
      isi.error ||
        (res.status === 404
          ? 'Klaim tidak ditemukan.'
          : `Server menjawab ${res.status}.`)
    );
  }

  return res.json() as Promise<Klaim>;
}