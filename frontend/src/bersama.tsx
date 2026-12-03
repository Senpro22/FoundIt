// Potongan UI yang dipakai semua halaman: nav, footer, foto barang, cincin skor, pesan error.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { CARI, CENTANG, GRID, Ikon, JAM, KTM, LONCENG, RUMAH, SERU, TAMBAH, ikonKategori, slug } from './ikon';
import { waktuRelatif } from './katalogLogic';
import type { Tingkat } from './detailLogic';
import { ambilSesi, hapusSesi, inisial } from './sesi';

export const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

type Menu = 'beranda' | 'katalog' | 'lapor' | 'riwayat' | 'moderasi' | 'klaim';
const MENU: { key: Menu; label: string; href: string; ikon: string }[] = [
  { key: 'beranda', label: 'Beranda', href: '/', ikon: RUMAH },
  { key: 'katalog', label: 'Katalog', href: '/katalog', ikon: GRID },
  { key: 'lapor', label: 'Lapor', href: '/lapor', ikon: TAMBAH },
];
const MENU_MASUK: typeof MENU = [...MENU, { key: 'riwayat', label: 'Riwayat', href: '/riwayat', ikon: JAM }];
const MENU_ADMIN: typeof MENU = [
  ...MENU_MASUK,
  { key: 'moderasi', label: 'Moderasi', href: '/admin', ikon: CENTANG },
  { key: 'klaim', label: 'Klaim', href: '/admin/klaim', ikon: KTM },
];

export function Kerangka({ aktif, children }: { aktif?: Menu; children: ReactNode }) {
  const sesi = ambilSesi();
  const menu = !sesi ? MENU : sesi.user.role === 'admin' ? MENU_ADMIN : MENU_MASUK;
  return (
    <>
      <header className="nav">
        <a className="merk" href="/">
          <span className="mark">
            <Ikon d={CARI} ukuran={13} tebal={2.6} />
          </span>
          FoundIt
        </a>
        <nav className="menu" aria-label="Menu utama">
          {menu.map((m) => (
            <a key={m.key} href={m.href} aria-current={aktif === m.key ? 'page' : undefined}>
              {m.label}
            </a>
          ))}
        </nav>
        <div className="nav-kanan">
          <a href="/katalog" aria-label="Cari di katalog">
            <Ikon d={CARI} ukuran={16} tebal={2} />
          </a>
          {sesi ? (
            <>
              <Lonceng token={sesi.token} />
              <span className="avatar" title={`${sesi.user.nama} (${sesi.user.email})`} aria-label={`Masuk sebagai ${sesi.user.nama}`}>
                {inisial(sesi.user.nama)}
              </span>
              <button
                type="button"
                className="tautan"
                onClick={() => {
                  hapusSesi();
                  location.assign('/');
                }}
              >
                Keluar
              </button>
            </>
          ) : (
            <a className="tautan" href="/masuk">
              Masuk
            </a>
          )}
        </div>
      </header>
      {children}
      <nav className="tab-bar" aria-label="Menu utama">
        {menu.map((m) => (
          <a key={m.key} href={m.href} aria-current={aktif === m.key ? 'page' : undefined}>
            <Ikon d={m.ikon} ukuran={22} tebal={1.8} />
            {m.label}
          </a>
        ))}
      </nav>
      <footer className="footer">
        <span>Hak cipta © 2026 FoundIt · Kelompok 22 DTETI FT UGM</span>
      </footer>
    </>
  );
}

type Notif = { id: number; report_id: number; message: string; is_read: boolean; createdAt: string };

// Lonceng notifikasi kecocokan. Pakai fetch biasa (bukan fetchAuth) supaya token kedaluwarsa
// tidak melempar pengguna ke halaman masuk dari halaman publik; kalau gagal, lonceng diam saja.
function Lonceng({ token }: { token: string }) {
  const [belum, setBelum] = useState(0);
  const [daftar, setDaftar] = useState<Notif[] | null>(null);
  const [buka, setBuka] = useState(false);
  const api = (path: string, method = 'GET') =>
    fetch(BASE + '/api/notifications' + path, { method, headers: { Authorization: 'Bearer ' + token } }).then((r) =>
      r.ok ? r.json() : Promise.reject(r.status),
    );

  useEffect(() => {
    api('/unread-count').then((b: { unread_count: number }) => setBelum(b.unread_count), () => {});
  }, [token]);

  function toggle() {
    setBuka(!buka);
    if (!buka) api('').then(setDaftar, () => setDaftar([]));
  }

  async function bukaNotif(n: Notif) {
    if (!n.is_read) await api(`/${n.id}/read`, 'PATCH').catch(() => {});
    location.assign(`/katalog/${n.report_id}`);
  }

  async function bacaSemua() {
    await api('/read-all', 'PATCH').catch(() => {});
    setBelum(0);
    setDaftar((d) => d?.map((n) => ({ ...n, is_read: true })) ?? d);
  }

  return (
    <div className="lonceng">
      <button
        type="button"
        className="tombol-lonceng"
        aria-label={belum ? `Notifikasi, ${belum} belum dibaca` : 'Notifikasi'}
        aria-expanded={buka}
        onClick={toggle}
      >
        <Ikon d={LONCENG} ukuran={17} tebal={2} />
        {belum > 0 && <span className="lencana">{belum > 9 ? '9+' : belum}</span>}
      </button>
      {buka && (
        <div className="panel-notif" role="dialog" aria-label="Notifikasi">
          <div className="kepala-notif">
            <b>Notifikasi</b>
            {belum > 0 && (
              <button type="button" className="tautan" onClick={bacaSemua}>
                Tandai semua dibaca
              </button>
            )}
          </div>
          {daftar === null ? (
            <p className="notif-kosong">Memuat…</p>
          ) : daftar.length === 0 ? (
            <p className="notif-kosong">Belum ada notifikasi. Kamu dikabari di sini kalau ada barang yang mirip dengan laporanmu.</p>
          ) : (
            <ul>
              {daftar.map((n) => (
                <li key={n.id}>
                  <button type="button" className={n.is_read ? '' : 'baru'} onClick={() => bukaNotif(n)}>
                    <span>{n.message}</span>
                    <small>{waktuRelatif(n.createdAt)}</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

type FotoLaporan = { kategori: string; foto_url: string | null };

// Foto asli kalau ada, kalau tidak (atau gagal dimuat) gradasi + ikon kategori.
export function FotoBarang({ l, alt = '', className = '', children }: { l: FotoLaporan; alt?: string; className?: string; children?: ReactNode }) {
  const [gagal, setGagal] = useState(false);
  const adaFoto = l.foto_url && !gagal;
  return (
    <div className={`foto g-${slug(l.kategori)} ${className}`}>
      {adaFoto ? (
        <img src={BASE + l.foto_url} alt={alt} loading="lazy" onError={() => setGagal(true)} />
      ) : (
        <Ikon d={ikonKategori(l.kategori)} ukuran={24} tebal={1.4} />
      )}
      {children}
    </div>
  );
}

export function Cincin({ skor, tingkat, ukuran = 42, tebal = 4 }: { skor: number; tingkat: Tingkat; ukuran?: number; tebal?: number }) {
  const gaya = { '--p': skor, '--s': `${ukuran}px`, '--t': `${tebal}px` } as CSSProperties;
  return (
    <span className={`cincin ${tingkat}`} style={gaya} role="img" aria-label={`Skor kecocokan ${skor}%`}>
      <span>{skor}%</span>
    </span>
  );
}

export function PesanError({ pesan, id }: { pesan?: string; id?: string }) {
  if (!pesan) return null;
  return (
    <p className="pesan-error" id={id}>
      <Ikon d={SERU} ukuran={13} tebal={2} />
      <span>{pesan}</span>
    </p>
  );
}

export function Banner({ judul, children, aksi }: { judul: string; children?: ReactNode; aksi?: ReactNode }) {
  return (
    <div className="banner" role="alert">
      <Ikon d={SERU} ukuran={18} tebal={2} />
      <div>
        <b>{judul}</b>
        {children && <p>{children}</p>}
      </div>
      {aksi}
    </div>
  );
}

export const pesanGagal = (err: Error) =>
  err.message === 'Failed to fetch' ? 'Tidak bisa terhubung ke server FoundIt.' : err.message;
