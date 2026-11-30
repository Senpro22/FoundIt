// Jalankan: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inisial, tujuanAman, validasiAkun } from './sesi.ts';

test('inisial dari nama depan dan belakang', () => {
  assert.equal(inisial('Muhammad Farrel Al Ghazy'), 'MG');
  assert.equal(inisial('  raka  '), 'R');
  assert.equal(inisial(''), '?');
});

test('tujuanAman hanya menerima path di situs ini', () => {
  assert.equal(tujuanAman('/admin/klaim?x=1'), '/admin/klaim?x=1');
  assert.equal(tujuanAman(null), '/');
  assert.equal(tujuanAman('https://jahat.com'), '/');
  assert.equal(tujuanAman('//jahat.com'), '/');
  assert.equal(tujuanAman('/\\jahat.com'), '/');
  assert.equal(tujuanAman('', '/admin'), '/admin');
});

test('validasiAkun mengikuti aturan backend', () => {
  const ok = { nama: 'Raka', email: 'raka@mail.ugm.ac.id', password: 'rahasia123' };
  assert.equal(validasiAkun('daftar', ok), null);
  assert.equal(validasiAkun('daftar', { ...ok, nama: ' ' }), 'Nama wajib diisi.');
  assert.equal(validasiAkun('masuk', { ...ok, nama: '' }), null);
  assert.equal(validasiAkun('masuk', { ...ok, email: 'raka@' }), 'Format email tidak valid.');
  assert.equal(validasiAkun('daftar', { ...ok, password: 'pendek' }), 'Password minimal 8 karakter.');
  assert.equal(validasiAkun('masuk', { ...ok, password: 'pendek' }), null);
  assert.equal(validasiAkun('masuk', { ...ok, password: 'é'.repeat(37) }), 'Password terlalu panjang.');
});
