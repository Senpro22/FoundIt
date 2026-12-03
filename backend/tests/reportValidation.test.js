const test = require('node:test');
const assert = require('node:assert/strict');

const {
  validateReport,
} = require('../reportValidation');

const validReport = {
  tipe: 'hilang',
  kategori: 'Dompet & Kartu',
  lokasi: 'SGLC',
  lokasi_detail: 'Lantai 3, ruang 301',
  waktu_kejadian: '2026-12-01T10:00:00+07:00',
  deskripsi: 'Dompet hitam',
};

const mockPhoto = {
  filename: 'wallet.jpg',
};

// ==============================
// POSITIVE TESTING
// ==============================

test('Lost report without photo is accepted', () => {
  assert.equal(
    validateReport(validReport, null),
    null
  );
});

test('Lost report with photo is accepted', () => {
  assert.equal(
    validateReport(validReport, mockPhoto),
    null
  );
});

test('Found report with photo is accepted', () => {
  assert.equal(
    validateReport({
      ...validReport,
      tipe: 'ditemukan',
    }, mockPhoto),
    null
  );
});

test('Short description is accepted without photo', () => {
  assert.equal(
    validateReport({
      ...validReport,
      deskripsi: 'Kunci',
    }, null),
    null
  );
});

test('Short description is accepted with photo', () => {
  assert.equal(
    validateReport({
      ...validReport,
      tipe: 'ditemukan',
      deskripsi: 'Kunci',
    }, mockPhoto),
    null
  );
});

// ==============================
// LOCATION TESTING
// ==============================

test('Building with location detail is accepted', () => {
  assert.equal(
    validateReport(validReport, null),
    null
  );
});

test('Building without location detail is accepted', () => {
  assert.equal(
    validateReport({
      ...validReport,
      lokasi_detail: undefined,
    }, null),
    null
  );
});

test('Null location detail is accepted', () => {
  assert.equal(
    validateReport({
      ...validReport,
      lokasi_detail: null,
    }, null),
    null
  );
});

test('Other location with detail is accepted', () => {
  assert.equal(
    validateReport({
      ...validReport,
      lokasi: 'Lainnya',
      lokasi_detail: 'Parkiran timur FT',
    }, null),
    null
  );
});

test('Other location without detail is rejected', () => {
  assert.match(
    validateReport({
      ...validReport,
      lokasi: 'Lainnya',
      lokasi_detail: '',
    }, null),
    /Detail lokasi wajib/
  );
});

test('Other location with whitespace detail is rejected', () => {
  assert.match(
    validateReport({
      ...validReport,
      lokasi: 'Lainnya',
      lokasi_detail: '   ',
    }, null),
    /Detail lokasi wajib/
  );
});

test('Non-string location detail is rejected', () => {
  assert.match(
    validateReport({
      ...validReport,
      lokasi_detail: 301,
    }, null),
    /Detail lokasi harus berupa teks/
  );
});

// ==============================
// NEGATIVE TESTING
// ==============================

test('Found report without photo is rejected', () => {
  assert.match(
    validateReport({
      ...validReport,
      tipe: 'ditemukan',
    }, null),
    /Foto barang wajib/
  );
});

test('Empty description is rejected', () => {
  assert.match(
    validateReport({
      ...validReport,
      deskripsi: '',
    }, mockPhoto),
    /Deskripsi barang wajib/
  );
});

test('Whitespace description is rejected', () => {
  assert.match(
    validateReport({
      ...validReport,
      deskripsi: '   ',
    }, mockPhoto),
    /Deskripsi barang wajib/
  );
});

test('Missing description is rejected', () => {
  assert.match(
    validateReport({
      ...validReport,
      deskripsi: undefined,
    }, null),
    /Deskripsi barang wajib/
  );
});

test('Non-string description is rejected', () => {
  assert.match(
    validateReport({
      ...validReport,
      deskripsi: 123,
    }, null),
    /Deskripsi barang wajib/
  );
});

test('Invalid report type is rejected', () => {
  assert.match(
    validateReport({
      ...validReport,
      tipe: 'lainnya',
    }, null),
    /Tipe laporan/
  );
});

test('Missing report type is rejected', () => {
  assert.match(
    validateReport({
      ...validReport,
      tipe: undefined,
    }, null),
    /Tipe laporan/
  );
});

test('Empty category is rejected', () => {
  assert.match(
    validateReport({
      ...validReport,
      kategori: '',
    }, null),
    /Kategori barang wajib/
  );
});

test('Whitespace category is rejected', () => {
  assert.match(
    validateReport({
      ...validReport,
      kategori: '   ',
    }, null),
    /Kategori barang wajib/
  );
});

test('Empty location is rejected', () => {
  assert.match(
    validateReport({
      ...validReport,
      lokasi: '',
    }, null),
    /Lokasi kejadian wajib/
  );
});

test('Whitespace location is rejected', () => {
  assert.match(
    validateReport({
      ...validReport,
      lokasi: '   ',
    }, null),
    /Lokasi kejadian wajib/
  );
});

// ==============================
// DATE VALIDATION
// ==============================

test('Invalid incident date is rejected', () => {
  assert.match(
    validateReport({
      ...validReport,
      waktu_kejadian: 'invalid-date',
    }, null),
    /Waktu kejadian/
  );
});

test('Missing incident date is rejected', () => {
  assert.match(
    validateReport({
      ...validReport,
      waktu_kejadian: undefined,
    }, null),
    /Waktu kejadian/
  );
});

test('Future incident date is rejected', () => {
  const futureDate = new Date(
    Date.now() + 86400000
  ).toISOString();

  assert.match(
    validateReport({
      ...validReport,
      waktu_kejadian: futureDate,
    }, null),
    /tidak boleh melebihi/
  );
});

// ==============================
// BOUNDARY AND ERROR TESTING
// ==============================

test('One-character description is accepted', () => {
  assert.equal(
    validateReport({
      ...validReport,
      deskripsi: 'A',
    }, null),
    null
  );
});

test('Description with surrounding spaces is accepted', () => {
  assert.equal(
    validateReport({
      ...validReport,
      deskripsi: '  Kunci  ',
    }, null),
    null
  );
});

test('Empty request body is handled safely', () => {
  assert.match(
    validateReport({}, null),
    /Tipe laporan/
  );
});

test('Undefined request body is handled safely', () => {
  assert.match(
    validateReport(undefined, null),
    /Tipe laporan/
  );
});

test('Null request body is handled safely', () => {
  assert.match(
    validateReport(null, null),
    /Tipe laporan/
  );
});