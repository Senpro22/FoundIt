import { useState, type FormEvent } from 'react';
import { BASE, Banner, Kerangka, pesanGagal } from './bersama';
import { bacaJson, simpanSesi, tujuanAman, validasiAkun, type ModeAkun, type Sesi } from './sesi';

const API = BASE + '/api/auth';

async function kirimJson<T>(url: string, body: unknown) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return bacaJson<T>(res);
}

export default function Masuk() {
  const params = new URLSearchParams(location.search);
  const [mode, setMode] = useState<ModeAkun>(params.get('mode') === 'daftar' ? 'daftar' : 'masuk');
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [gagal, setGagal] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);

  async function kirim(e: FormEvent) {
    e.preventDefault();
    const salah = validasiAkun(mode, { nama, email, password });
    if (salah) return setGagal(salah);
    setGagal(null);
    setSibuk(true);
    try {
      if (mode === 'daftar') await kirimJson(API + '/register', { nama, email, password });
      const sesi = await kirimJson<Sesi>(API + '/login', { email, password });
      simpanSesi({ token: sesi.token, user: sesi.user });
      location.replace(tujuanAman(params.get('lanjut'), sesi.user.role === 'admin' ? '/admin' : '/'));
    } catch (err) {
      setGagal(pesanGagal(err as Error));
      setSibuk(false);
    }
  }

  const daftar = mode === 'daftar';
  return (
    <Kerangka>
      <main className="masuk">
        <div>
          <h1>{daftar ? 'Buat akun' : 'Masuk'}</h1>
          <p className="sub">
            {daftar ? 'Pakai email kampus supaya petugas mudah memverifikasi klaimmu.' : 'Masuk untuk melihat riwayat laporan dan klaimmu.'}
          </p>
        </div>

        <form onSubmit={kirim} noValidate className="form-lapor">
          <div className="segmented" role="tablist" aria-label="Masuk atau daftar">
            {(['masuk', 'daftar'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                disabled={sibuk}
                onClick={() => {
                  setMode(m);
                  setGagal(null);
                }}
              >
                {m === 'masuk' ? 'Masuk' : 'Daftar'}
              </button>
            ))}
          </div>

          {gagal && <Banner judul={daftar ? 'Pendaftaran gagal' : 'Gagal masuk'}>{gagal}</Banner>}

          <fieldset className="grup" disabled={sibuk}>
            <legend className="sr-only">Data akun</legend>
            <div className="grup-isi">
              {daftar && (
                <label className="baris">
                  <span className="label">Nama</span>
                  <input type="text" autoComplete="name" maxLength={100} placeholder="Nama lengkap" value={nama} onChange={(e) => setNama(e.target.value)} />
                </label>
              )}
              <label className="baris">
                <span className="label">Email</span>
                <input type="email" autoComplete="email" placeholder="nama@mail.ugm.ac.id" value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <label className="baris">
                <span className="label">Password</span>
                <input
                  type="password"
                  autoComplete={daftar ? 'new-password' : 'current-password'}
                  placeholder={daftar ? 'Minimal 8 karakter' : 'Password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
            </div>
          </fieldset>

          <button type="submit" className="tombol utama penuh" disabled={sibuk}>
            {sibuk && <span className="spinner" />}
            {daftar ? 'Daftar dan masuk' : 'Masuk'}
          </button>
        </form>
      </main>
    </Kerangka>
  );
}
