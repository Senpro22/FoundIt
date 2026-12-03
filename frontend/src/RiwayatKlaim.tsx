import { useEffect, useState } from 'react';
import { BASE, Banner, pesanGagal } from './bersama';
import {
  ambilKlaimSaya,
  type Klaim,
} from './klaimApi';
import { Ikon, JAM } from './ikon';
import { waktuRelatif } from './katalogLogic';

const LABEL_STATUS: Record<string, string> = {
  menunggu: 'Menunggu verifikasi',
  diterima: 'Disetujui',
  ditolak: 'Ditolak',
};

export default function RiwayatKlaim() {
  const [klaim, setKlaim] =
    useState<Klaim[] | null>(null);

  const [gagal, setGagal] =
    useState<string | null>(null);

  const [muatUlang, setMuatUlang] = useState(0);

  useEffect(() => {
    let batal = false;

    setGagal(null);

    ambilKlaimSaya()
      .then((data) => {
        if (!batal) setKlaim(data);
      })
      .catch((err: Error) => {
        if (!batal) setGagal(pesanGagal(err));
      });

    return () => {
      batal = true;
    };
  }, [muatUlang]);

  if (gagal) {
    return (
      <Banner
        judul="Riwayat klaim gagal dimuat"
        aksi={
          <button
            type="button"
            className="tombol netral kecil"
            onClick={() =>
              setMuatUlang((n) => n + 1)
            }
          >
            Coba lagi
          </button>
        }
      >
        {gagal}
      </Banner>
    );
  }

  if (klaim === null) {
    return (
      <ul className="antrean" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <li
            key={i}
            className="kerangka"
            style={{
              height: 120,
              borderRadius: 18,
            }}
          />
        ))}
      </ul>
    );
  }

  if (klaim.length === 0) {
    return (
      <div className="kartu kosong">
        <span className="ikon-bulat">
          <Ikon d={JAM} ukuran={22} />
        </span>

        <h2>Belum ada klaim</h2>

        <p>
          Pengajuan klaim dan hasil verifikasi
          petugas akan muncul di sini.
        </p>

        <a
          className="tombol utama"
          href="/katalog"
        >
          Lihat Katalog
        </a>
      </div>
    );
  }

  return (
    <ul className="antrean">
      {klaim.map((k) => {
        const selesai = Boolean(k.diserahkan_at);

        const status = selesai
          ? 'Selesai'
          : LABEL_STATUS[k.status] ?? k.status;

        return (
          <li
            key={k.id}
            className="kartu klaim-riwayat"
          >
            <div className="klaim-riwayat-atas">
              {k.barang?.foto_url && (
                <img
                  className="klaim-riwayat-foto"
                  src={
                    BASE + k.barang.foto_url
                  }
                  alt="Foto barang temuan"
                />
              )}

              <div className="klaim-riwayat-isi">
                <div className="baris-judul">
                  <b>
                    {k.barang?.kategori ??
                      'Barang temuan'}
                  </b>

                  <span
                    className={
                      `tag ${
                        selesai
                          ? 'diterima'
                          : k.status
                      }`
                    }
                  >
                    {status}
                  </span>
                </div>

                <p className="meta">
                  Klaim #{String(k.id).padStart(5, '0')}
                  {' · '}
                  {waktuRelatif(k.createdAt)}
                </p>

                {k.barang && (
                  <p className="meta">
                    {k.barang.lokasi}
                    {k.barang.lokasi_detail
                      ? ` · ${k.barang.lokasi_detail}`
                      : ''}
                  </p>
                )}

                {k.barang?.deskripsi && (
                  <p>{k.barang.deskripsi}</p>
                )}
              </div>
            </div>

            {selesai ? (
              <p className="teks-tinggi">
                Barang sudah diserahkan
                kepada pemilik.
              </p>
            ) : k.status === 'diterima' ? (
              <div className="klaim-siap">
                <b>Barang siap diambil!</b>

                <p>
                  {k.lokasi_pengambilan}
                </p>

                <p>
                  Bawa KTM asli dan tunjukkan
                  kode serah terima kepada petugas.
                </p>
              </div>
            ) : k.status === 'ditolak' ? (
              <p className="klaim-ditolak">
                Alasan penolakan:{' '}
                {k.alasan_tolak ??
                  'Tidak dicantumkan.'}
              </p>
            ) : (
              <p className="meta">
                Petugas sedang memeriksa
                bukti kepemilikanmu.
              </p>
            )}

            <div className="aksi">
              <a
                className={
                  `tombol kecil ${
                    k.status === 'diterima' &&
                    !selesai
                      ? 'utama'
                      : 'netral'
                  }`
                }
                href={`/klaim/${k.id}`}
              >
                {k.status === 'diterima' &&
                !selesai
                  ? 'Lihat Kode Pengambilan'
                  : 'Lihat Detail Klaim'}
              </a>
            </div>
          </li>
        );
      })}
    </ul>
  );
}