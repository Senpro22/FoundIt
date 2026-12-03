import { Kerangka } from './bersama';
import PetaHiasan from './PetaHiasan';
import {
  CHEVRON,
  IKON,
  Ikon,
  JAM,
  PIN,
  TANYA,
} from './ikon';

const POS = [
  { ikon: JAM, warna: '#ff9500', label: 'Jam buka', nilai: 'Senin–Jumat, 08.00–16.00' },
  { ikon: PIN, warna: '#007aff', label: 'Lokasi', nilai: 'Ruang Unit Layanan Terpadu (ULT), Lantai 2 Gedung SGLC' },
  { ikon: IKON.Dokumen, warna: '#34c759', label: 'Yang perlu dibawa', nilai: 'KTM, bukti kepemilikan, dan kode serah terima' },
  { ikon: TANYA, warna: '#8e8e93', label: 'Bantuan', nilai: 'Datangi petugas di Ruang ULT SGLC lantai 2' },
];

export default function Beranda() {
    return (
    <Kerangka aktif="beranda">
      <main className="paling-lebar beranda">
        <section className="hero">
          <h1>
            Barang hilang?
            <br />
            Kita bantu pulangkan.
          </h1>
          <p>Lapor sekali. FoundIt mencocokkan barang hilang dengan laporan penemuan di lingkungan Fakultas Teknik UGM dan memberi tahu kamu jika ditemukan barang yang kemungkinan cocok.</p>
          <div className="hero-aksi">
            <a className="tombol utama" href="/lapor">
              Lapor barang
            </a>
            <a className="tautan" href="/katalog">
              Lihat katalog <Ikon d={CHEVRON} ukuran={13} tebal={2.2} />
            </a>
          </div>
        </section>

        <PetaHiasan />

        <section className="bagian" aria-labelledby="judul-pos">
          <div className="kepala-bagian">
            <h2 id="judul-pos">Petugas FT</h2>
            <a className="tautan" href="https://www.google.com/maps/search/?api=1&query=Gedung+SGLC+UGM" target="_blank" rel="noreferrer">
              Petunjuk Arah <Ikon d={CHEVRON} ukuran={13} tebal={2.2} />
            </a>
          </div>
          <ul className="grup-isi">
            {POS.map((p) => (
              <li key={p.label} className="baris">
                <span className="kotak-ikon" style={{ background: p.warna }}>
                  <Ikon d={p.ikon} ukuran={14} tebal={2} />
                </span>
                <span className="label">{p.label}</span>
                <span className="nilai">{p.nilai}</span>
              </li>
            ))}
          </ul>
        </section>

        <p className="catatan-kaki">
          FoundIt dikembangkan oleh Kelompok 22, Departemen Teknik Elektro dan Teknologi Informasi, Fakultas Teknik UGM. 
        </p>
      </main>
    </Kerangka>
  );
}
