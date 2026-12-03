// Riwayat laporan milik pengguna yang login (GET /api/reports/mine), termasuk yang pending dan ditolak.
// Tampilan kartu memakai kelas dari admin.css supaya sama dengan antrean moderasi.
import { useEffect, useState } from 'react';
import { BASE, Banner, FotoBarang, Kerangka, pesanGagal } from './bersama';
import { bacaJson, fetchAuth } from './sesi';
import { SERU, TAMBAH, Ikon } from './ikon';
import { nomor } from './detailLogic';
import { lokasiLengkap, waktuRelatif, type Laporan } from './katalogLogic';
import RiwayatKlaim from './RiwayatKlaim';

type LaporanSaya = Laporan & { alasan_tolak: string | null };

const LABEL_STATUS: Record<string, string> = {
  pending: 'Menunggu moderasi',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak',
};

export default function Riwayat() {
  const [tab, setTab] = useState<'laporan' | 'klaim'>(
    new URLSearchParams(location.search).get('tab') === 'klaim'
      ? 'klaim'
      : 'laporan'
  );
  const [laporan, setLaporan] = useState<LaporanSaya[] | null>(null);
  const [gagal, setGagal] = useState<string | null>(null);

  useEffect(() => {
    fetchAuth(`${BASE}/api/reports/mine`)
      .then((r) => bacaJson<LaporanSaya[]>(r))
      .then(setLaporan, (e: Error) => setGagal(pesanGagal(e)));
  }, []);

  return (
    <Kerangka aktif="riwayat">
      <main>
        <div>
          <h1>Riwayat</h1>

          <p className="sub">
            Pantau laporan barang dan pengajuan klaimmu di sini.
          </p>
        </div>

        <div
          className="segmented"
          role="group"
          aria-label="Jenis riwayat"
        >
          <button
            type="button"
            aria-selected={tab === 'laporan'}
            aria-pressed={tab === 'laporan'}
            onClick={() => {
              setTab('laporan');
              history.replaceState(
                null,
                '',
                '/riwayat?tab=laporan'
              );
            }}
          >
            Laporan Saya
          </button>

          <button
            type="button"
            aria-selected={tab === 'klaim'}
            aria-pressed={tab === 'klaim'}
            onClick={() => {
              setTab('klaim');
              history.replaceState(
                null,
                '',
                '/riwayat?tab=klaim'
              );
            }}
          >
            Klaim Saya
          </button>
        </div>

        {tab === 'klaim' ? (
          <RiwayatKlaim />
        ) : gagal ? (
          <Banner judul="Riwayat gagal dimuat">{gagal}</Banner>
        ) : laporan === null ? (
          <ul className="antrean" aria-busy="true" aria-label="Memuat riwayat">
            {[0, 1, 2].map((i) => (
              <li key={i} className="kerangka" style={{ height: 120, borderRadius: 18 }} />
            ))}
          </ul>
        ) : laporan.length === 0 ? (
          <div className="kartu kosong">
            <span className="ikon-bulat">
              <Ikon d={TAMBAH} ukuran={22} tebal={2.2} />
            </span>
            <h2>Belum ada laporan</h2>
            <p>Laporan barang hilang atau temuan yang kamu kirim akan muncul di sini.</p>
            <a className="tombol utama" href="/lapor">
              Lapor Barang
            </a>
          </div>
        ) : (
          <ul className="antrean">
            {laporan.map((l) => (
              <li key={l.id} className="kartu-moderasi">
                <FotoBarang l={l} alt={`Foto laporan ${nomor(l.id)}`} />
                <div className="isi">
                  <div className="baris-judul">
                    <b>{l.kategori}</b>
                    <span className={`tag ${l.tipe}`}>{l.tipe === 'hilang' ? 'Hilang' : 'Ditemukan'}</span>
                    <span className={`tag ${l.status}`}>{LABEL_STATUS[l.status] ?? l.status}</span>
                    <span className="kode">{nomor(l.id)}</span>
                  </div>
                  <p className="meta">
                    {lokasiLengkap(l)} · dilaporkan {waktuRelatif(l.createdAt).toLowerCase()}
                  </p>
                  {l.deskripsi && <p className="deskripsi">{l.deskripsi}</p>}
                  {l.status === 'ditolak' && l.alasan_tolak && (
                    <p className="alasan">
                      <Ikon d={SERU} ukuran={14} tebal={2} />
                      Alasan penolakan: {l.alasan_tolak}
                    </p>
                  )}
                  {l.status === 'pending' && l.tipe === 'ditemukan' && (
                    <p className="meta">Serahkan barangnya ke petugas SGLC lantai 2 supaya laporan bisa disetujui.</p>
                  )}
                  {l.ketersediaan === 'selesai' && <p className="meta">Barang sudah diserahkan kepada pemilik.</p>}
                  {l.ketersediaan === 'menunggu_pengambilan' && <p className="meta">Menunggu pengambilan oleh pemilik.</p>}
                  {l.status === 'disetujui' && l.ketersediaan !== 'selesai' && (
                    <div className="aksi">
                      <a className="tombol netral kecil" href={`/katalog/${l.id}`}>
                        {l.tipe === 'hilang' ? 'Lihat kecocokan' : 'Lihat detail'}
                      </a>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </Kerangka>
  );
}
