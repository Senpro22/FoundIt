// Verifikasi klaim kepemilikan oleh petugas: GET/PATCH /api/admin/claims (backend/routes/adminClaims.js).
import { useEffect, useState } from 'react';
import { BASE, Banner, FotoBarang, Kerangka, pesanGagal } from './bersama';
import { CENTANG, Ikon, SERU } from './ikon';
import { nomor } from './detailLogic';
import { lokasiLengkap, waktuRelatif, type Laporan } from './katalogLogic';
import { bacaJawaban, nomorKlaim, type StatusKlaim } from './klaimLogic';
import { ambilSesi, bacaJson, fetchAuth } from './sesi';
import { KhususPetugas } from './AdminDashboard';

const API = BASE + '/api/admin/claims';

type Klaim = {
  id: number;
  match_id: number | null;
  found_report_id: number;
  status: StatusKlaim;
  alasan_tolak: string | null;
  lokasi_pengambilan: string | null;
  diserahkan_at: string | null;
  createdAt: string;
};
type DetailKlaim = Klaim & { jawaban_verifikasi: string; jumlah_bukti: number };

const FILTER = [
  { key: 'menunggu', label: 'Menunggu' },
  { key: 'diterima', label: 'Diterima' },
  { key: 'ditolak', label: 'Ditolak' },
  { key: '', label: 'Semua' },
] as const;
const LABEL: Record<StatusKlaim, string> = { menunggu: 'Menunggu', diterima: 'Diterima', ditolak: 'Ditolak' };

// Aksi yang sedang dibuka di satu kartu; isi = teks input-nya.
type Aksi = { id: number; jenis: 'setujui' | 'tolak' | 'serah'; isi: string };
const TEKS_AKSI = {
  setujui: { label: 'Lokasi pengambilan', contoh: 'Pos Satpam Gedung SGLC, jam 08.00–16.00', tombol: 'Setujui klaim', catatan: 'Pemilik melihat lokasi ini beserta kode serah terima.' },
  tolak: { label: 'Alasan penolakan', contoh: 'Jawaban verifikasi tidak cocok dengan isi barang', tombol: 'Tolak klaim', catatan: 'Alasan ditampilkan ke pengaju klaim.' },
  serah: { label: 'Kode serah terima', contoh: 'Minta kode dari pemilik saat mengambil', tombol: 'Konfirmasi serah terima', catatan: 'Kode ada di halaman status klaim milik pemilik.' },
};

function Bukti({ id, jumlah }: { id: number; jumlah: number }) {
  const [url, setUrl] = useState<string[]>([]);
  useEffect(() => {
    // <img> tidak bisa kirim header Authorization, jadi ambil sebagai blob.
    let batal = false;
    const dibuat: string[] = [];
    Promise.all(
      Array.from({ length: jumlah }, (_, i) =>
        fetchAuth(`${API}/${id}/evidence/${i}`)
          .then((r) => (r.ok ? r.blob() : null))
          .catch(() => null),
      ),
    ).then((blob) => {
      const hasil = blob.map((b) => (b ? URL.createObjectURL(b) : ''));
      dibuat.push(...hasil.filter(Boolean));
      if (!batal) setUrl(hasil);
    });
    return () => {
      batal = true;
      dibuat.forEach(URL.revokeObjectURL);
    };
  }, [id, jumlah]);

  return (
    <div className="bukti-klaim">
      {Array.from({ length: jumlah }, (_, i) => (
        <figure key={i}>
          {url[i] ? (
            <a href={url[i]} target="_blank" rel="noreferrer">
              <img src={url[i]} alt={i === 0 ? 'Foto KTM pengaju' : `Bukti tambahan ${i}`} />
            </a>
          ) : (
            <span className="kerangka" />
          )}
          <figcaption>{i === 0 ? 'KTM' : `Bukti ${i}`}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export default function AdminKlaim() {
  const bolehMasuk = ambilSesi()?.user.role === 'admin';
  const [filter, setFilter] = useState<'' | StatusKlaim>('menunggu');
  const [klaim, setKlaim] = useState<Klaim[] | null>(null);
  const [laporan, setLaporan] = useState<Record<number, Laporan>>({});
  const [detail, setDetail] = useState<Record<number, DetailKlaim>>({});
  const [buka, setBuka] = useState<number | null>(null);
  const [aksi, setAksi] = useState<Aksi | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [gagal, setGagal] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function muat(f: '' | StatusKlaim) {
    setGagal(null);
    try {
      const [k, l] = await Promise.all([
        fetchAuth(`${API}?status=${f}`).then((r) => bacaJson<Klaim[]>(r)),
        fetchAuth(BASE + '/api/admin/reports').then((r) => bacaJson<Laporan[]>(r)).catch(() => []),
      ]);
      setKlaim(k);
      setLaporan(Object.fromEntries(l.map((x) => [x.id, x])));
    } catch (err) {
      setGagal(pesanGagal(err as Error));
      setKlaim([]);
    }
  }

  useEffect(() => {
    if (!bolehMasuk) return;
    setKlaim(null);
    setBuka(null);
    setAksi(null);
    muat(filter);
  }, [filter, bolehMasuk]);

  async function bukaDetail(id: number) {
    setAksi(null);
    if (buka === id) return setBuka(null);
    setBuka(id);
    if (detail[id]) return;
    try {
      const d = await bacaJson<DetailKlaim>(await fetchAuth(`${API}/${id}`));
      setDetail((x) => ({ ...x, [id]: d }));
    } catch (err) {
      setGagal(pesanGagal(err as Error));
    }
  }

  async function jalankan(a: Aksi) {
    const [jalur, body] =
      a.jenis === 'setujui'
        ? ['approve', { lokasi_pengambilan: a.isi }]
        : a.jenis === 'tolak'
          ? ['reject', { alasan_tolak: a.isi }]
          : ['handover', { kode_serah_terima: a.isi.trim().toUpperCase() }];
    setSibuk(true);
    setGagal(null);
    try {
      await bacaJson(
        await fetchAuth(`${API}/${a.id}/${jalur}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
      );
      setInfo(
        a.jenis === 'serah'
          ? `Serah terima ${nomorKlaim(a.id)} tercatat.`
          : `Klaim ${nomorKlaim(a.id)} ${a.jenis === 'setujui' ? 'disetujui' : 'ditolak'}.`,
      );
      setAksi(null);
      setDetail((x) => {
        const { [a.id]: _, ...sisa } = x;
        return sisa;
      });
      await muat(filter);
    } catch (err) {
      setGagal(pesanGagal(err as Error));
    } finally {
      setSibuk(false);
    }
  }

  if (!bolehMasuk) return <KhususPetugas />;

  return (
    <Kerangka aktif="klaim">
      <main className="paling-lebar admin">
        <div>
          <h1>Verifikasi Klaim</h1>
          <p className="sub">
            Cocokkan KTM dan jawaban verifikasi dengan barang temuan. Setelah disetujui, pemilik mendapat kode serah terima yang
            dicek saat barang diambil.
          </p>
        </div>

        <div className="kepala-antrean">
          <div className="segmented filter-status" role="tablist" aria-label="Filter status klaim">
            {FILTER.map((f) => (
              <button key={f.key} type="button" role="tab" aria-selected={filter === f.key} onClick={() => setFilter(f.key)}>
                {f.label}
              </button>
            ))}
          </div>
          <p aria-live="polite">{klaim ? `${klaim.length} klaim` : ''}</p>
        </div>

        {gagal && <Banner judul="Aksi gagal diproses">{gagal}</Banner>}
        {info && !gagal && (
          <p className="grup-catatan ikon" role="status">
            <Ikon d={CENTANG} ukuran={14} tebal={2.4} />
            {info}
          </p>
        )}

        {klaim === null ? (
          <ul className="antrean" aria-busy="true" aria-label="Memuat klaim">
            {[0, 1, 2].map((i) => (
              <li key={i} className="kerangka" style={{ height: 152, borderRadius: 18 }} />
            ))}
          </ul>
        ) : klaim.length === 0 ? (
          <div className="kartu kosong">
            <span className="ikon-bulat hijau">
              <Ikon d={CENTANG} ukuran={22} tebal={2.4} />
            </span>
            <h2>{filter === 'menunggu' ? 'Tidak ada klaim yang menunggu' : 'Tidak ada klaim'}</h2>
            <p>Klaim baru muncul di sini begitu pemilik mengajukannya dari halaman detail barang.</p>
          </div>
        ) : (
          <ul className="antrean">
            {klaim.map((k) => {
              const l = laporan[k.found_report_id];
              const d = detail[k.id];
              const a = aksi?.id === k.id ? aksi : null;
              const bisaSerah = k.status === 'diterima' && !k.diserahkan_at;
              return (
                <li key={k.id} className="kartu-moderasi">
                  <FotoBarang l={l ?? { kategori: 'Lainnya', foto_url: null }} alt={l ? `Foto ${l.kategori}` : ''} />
                  <div className="isi">
                    <div className="baris-judul">
                      <b>{l?.kategori ?? 'Barang temuan'}</b>
                      <span className={`tag ${k.status}`}>{LABEL[k.status]}</span>
                      {k.diserahkan_at && <span className="tag diterima">Sudah diserahkan</span>}
                      <span className="kode">
                        {nomorKlaim(k.id)} · {nomor(k.found_report_id)}
                      </span>
                    </div>
                    <p className="meta">
                      {l ? `${lokasiLengkap(l)} · ` : ''}diajukan {waktuRelatif(k.createdAt).toLowerCase()}
                      {k.lokasi_pengambilan ? ` · ambil di ${k.lokasi_pengambilan}` : ''}
                    </p>
                    {k.status === 'ditolak' && k.alasan_tolak && (
                      <p className="alasan">
                        <Ikon d={SERU} ukuran={14} tebal={2} />
                        Alasan penolakan: {k.alasan_tolak}
                      </p>
                    )}

                    {buka === k.id &&
                      (d ? (
                        <div className="detail-klaim">
                          <dl>
                            {bacaJawaban(d.jawaban_verifikasi).map((j, i) => (
                              <div key={i}>
                                <dt>{j.pertanyaan}</dt>
                                <dd>{j.jawaban || '—'}</dd>
                              </div>
                            ))}
                          </dl>
                          <Bukti id={k.id} jumlah={d.jumlah_bukti} />
                        </div>
                      ) : (
                        <span className="spinner gelap" aria-label="Memuat detail klaim" />
                      ))}

                    {a ? (
                      <form
                        className="form-tolak"
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (a.isi.trim()) jalankan(a);
                        }}
                      >
                        <label htmlFor={`aksi-${k.id}`}>{TEKS_AKSI[a.jenis].label}</label>
                        <input
                          id={`aksi-${k.id}`}
                          type="text"
                          autoFocus
                          maxLength={a.jenis === 'tolak' ? 1000 : 300}
                          placeholder={TEKS_AKSI[a.jenis].contoh}
                          value={a.isi}
                          onChange={(e) => setAksi({ ...a, isi: e.target.value })}
                        />
                        <p className="grup-catatan">{TEKS_AKSI[a.jenis].catatan}</p>
                        <div className="aksi">
                          <button type="button" className="tombol netral" onClick={() => setAksi(null)}>
                            Batal
                          </button>
                          <button
                            type="submit"
                            className={`tombol utama${a.jenis === 'tolak' ? ' merah' : ''}`}
                            disabled={!a.isi.trim() || sibuk}
                          >
                            {sibuk && <span className="spinner" />}
                            {TEKS_AKSI[a.jenis].tombol}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="aksi">
                        <button type="button" className="tombol teks" aria-expanded={buka === k.id} onClick={() => bukaDetail(k.id)}>
                          {buka === k.id ? 'Tutup bukti' : 'Lihat bukti'}
                        </button>
                        {k.status === 'menunggu' && (
                          <>
                            <button type="button" className="tombol bahaya" onClick={() => setAksi({ id: k.id, jenis: 'tolak', isi: '' })}>
                              Tolak
                            </button>
                            <button type="button" className="tombol utama" onClick={() => setAksi({ id: k.id, jenis: 'setujui', isi: 'Ruang Unit Layanan Terpadu (ULT), lantai 2 Gedung SGLC' })}>
                              Setujui
                            </button>
                          </>
                        )}
                        {bisaSerah && (
                          <button type="button" className="tombol utama" onClick={() => setAksi({ id: k.id, jenis: 'serah', isi: '' })}>
                            Konfirmasi serah terima
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </Kerangka>
  );
}
