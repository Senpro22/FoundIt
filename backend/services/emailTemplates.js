function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getAppUrl() {
  const url = new URL(
    process.env.APP_URL || 'http://localhost'
  );

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('APP_URL tidak valid.');
  }

  return url.href;
}

function layout(title, content) {
  const appUrl = escapeHtml(getAppUrl());

  return `
    <!DOCTYPE html>
    <html lang="id">
    <body style="
      margin:0;
      padding:24px;
      background:#f3f5f8;
      font-family:Arial,sans-serif;
      color:#253047;
    ">
      <div style="
        max-width:560px;
        margin:auto;
        background:#ffffff;
        border-radius:16px;
        overflow:hidden;
        border:1px solid #e5e7eb;
      ">
        <div style="
          background:#426dce;
          padding:24px;
          color:white;
          font-size:24px;
          font-weight:bold;
        ">
          FoundIt
        </div>

        <div style="padding:28px;line-height:1.7;">
          <h2 style="margin-top:0;color:#253047;">
            ${title}
          </h2>

          ${content}

          <div style="margin:28px 0;">
            <a href="${appUrl}" style="
              display:inline-block;
              padding:12px 24px;
              background:#426dce;
              color:#ffffff;
              text-decoration:none;
              border-radius:8px;
              font-weight:bold;
            ">
              Buka FoundIt
            </a>
          </div>

          <p>
            Salam hangat,<br>
            <strong>Tim FoundIt</strong>
          </p>
        </div>

        <div style="
          padding:18px 28px;
          background:#f8fafc;
          font-size:12px;
          color:#64748b;
        ">
          Email ini dikirim secara otomatis oleh sistem FoundIt.
        </div>
      </div>
    </body>
    </html>
  `;
}

function appreciationTemplate(user, report) {
  const nama = escapeHtml(user.nama);
  const kategori = escapeHtml(report.kategori);
  const lokasi = escapeHtml(report.lokasi);

  const subject = 'Terima kasih sudah membantu sesama! 💙';

  const text = `
Halo, ${user.nama}!

Laporan penemuan barangmu telah disetujui oleh petugas FoundIt.

Kategori: ${report.kategori}
Lokasi ditemukan: ${report.lokasi}

Terima kasih sudah meluangkan waktu untuk melaporkan dan menyerahkan barang yang kamu temukan.

Tindakan kecilmu bisa sangat berarti bagi seseorang yang sedang mencari barang berharganya.

Bersama FoundIt, mari membangun lingkungan kampus yang lebih peduli dan saling membantu.

Buka FoundIt: ${getAppUrl()}

Salam hangat,
Tim FoundIt
  `.trim();

  const html = layout(
    'Terima kasih sudah menjadi bagian dari kebaikan! 💙',
    `
      <p>Halo, <strong>${nama}</strong>!</p>

      <p>
        Laporan penemuan barangmu telah disetujui
        oleh petugas FoundIt.
      </p>

      <div style="
        padding:16px;
        background:#f0f5ff;
        border-radius:8px;
      ">
        <strong>Detail laporan penemuan</strong><br>
        Kategori: ${kategori}<br>
        Lokasi ditemukan: ${lokasi}
      </div>

      <p>
        Terima kasih sudah meluangkan waktu untuk
        melaporkan dan menyerahkan barang yang kamu temukan.
      </p>

      <p>
        Tindakan kecilmu bisa sangat berarti bagi seseorang
        yang sedang mencari barang berharganya.
      </p>

      <p>
        Bersama FoundIt, mari membangun lingkungan kampus
        yang lebih peduli, aman, dan saling membantu.
      </p>
    `
  );

  return { subject, text, html };
}

function matchTemplate(user, lostReport, foundReport, match) {
  const nama = escapeHtml(user.nama);
  const kategori = escapeHtml(foundReport.kategori);
  const lokasi = escapeHtml(foundReport.lokasi);

  const confidence = (
    Number(match.confidence_score) * 100
  ).toFixed(1);

  const subject = 'Kabar baik! Barangmu mungkin telah ditemukan.';

  const text = `
Halo, ${user.nama}!

FoundIt menemukan barang yang memiliki kemiripan dengan laporan kehilanganmu.

ID laporan kehilangan: ${lostReport.id}
Kategori: ${foundReport.kategori}
Lokasi ditemukan: ${foundReport.lokasi}
Tingkat kecocokan: ${confidence}%

Silakan buka FoundIt untuk melihat barang tersebut dan mengajukan klaim apabila sesuai.

Hasil AI merupakan rekomendasi awal, bukan bukti kepemilikan. Verifikasi tetap dilakukan oleh petugas.

Buka FoundIt: ${getAppUrl()}

Semoga barangmu segera kembali!

Tim FoundIt
  `.trim();

  const html = layout(
    'Kabar baik! Barangmu mungkin telah ditemukan.',
    `
      <p>Halo, <strong>${nama}</strong>!</p>

      <p>
        Sistem FoundIt menemukan barang yang memiliki
        kemiripan dengan laporan kehilanganmu.
      </p>

      <div style="
        padding:20px;
        background:#f0f5ff;
        border-radius:10px;
      ">
        <strong>Detail kecocokan</strong><br>
        ID laporan kehilangan: ${lostReport.id}<br>
        Kategori: ${kategori}<br>
        Lokasi ditemukan: ${lokasi}

        <div style="margin-top:16px;">
          Tingkat kecocokan
        </div>

        <div style="
          font-size:32px;
          font-weight:bold;
          color:#426dce;
        ">
          ${confidence}%
        </div>
      </div>

      <p>
        Silakan buka FoundIt untuk melihat barang tersebut
        dan mengajukan klaim apabila sesuai.
      </p>

      <p style="font-size:13px;color:#64748b;">
        Hasil AI merupakan rekomendasi awal, bukan bukti
        kepemilikan. Verifikasi tetap dilakukan oleh petugas.
      </p>

      <p>Semoga barangmu segera kembali!</p>
    `
  );

  return { subject, text, html };
}

function claimDecisionTemplate(user, claim, report) {
  const diterima = claim.status === 'diterima';

  const subject = diterima
    ? 'Kabar baik! Klaimmu telah disetujui 🎉'
    : 'Informasi hasil verifikasi klaim FoundIt';

  const nama = escapeHtml(user.nama);
  const kategori = escapeHtml(report.kategori);
  const kode = escapeHtml(claim.kode_serah_terima);
  const lokasi = escapeHtml(claim.lokasi_pengambilan);
  const alasan = escapeHtml(claim.alasan_tolak);

  const detailUrl = new URL(
    `/klaim/${claim.id}`,
    getAppUrl()
  ).href;

  const text = diterima
    ? `
Halo, ${user.nama}!

Kabar baik! Pengajuan klaimmu telah disetujui petugas.

Nomor klaim: #${claim.id}
Kategori barang: ${report.kategori}
Kode serah terima: ${claim.kode_serah_terima}
Lokasi pengambilan: ${claim.lokasi_pengambilan}

Tunjukkan kode serah terima dan KTM asli kepada petugas.

Jangan bagikan kode ini kepada orang lain.

Lihat detail klaim:
${detailUrl}

Salam hangat,
Tim FoundIt
    `.trim()
    : `
Halo, ${user.nama}!

Petugas telah memeriksa pengajuan klaimmu.

Nomor klaim: #${claim.id}
Kategori barang: ${report.kategori}
Status: Ditolak
Alasan: ${claim.alasan_tolak || 'Tidak dicantumkan.'}

Lihat detail klaim:
${detailUrl}

Salam hangat,
Tim FoundIt
    `.trim();

  const content = diterima
    ? `
      <p>Halo, <strong>${nama}</strong>!</p>

      <p>
        Petugas telah menyetujui pengajuan klaimmu.
        Barang sudah bisa kamu ambil.
      </p>

      <div style="
        background:#f0f5ff;
        padding:20px;
        border-radius:12px;
      ">
        Nomor klaim: #${claim.id}<br>
        Kategori barang: ${kategori}

        <div style="
          margin:20px 0;
          text-align:center;
        ">
          Kode serah terima

          <div style="
            color:#426dce;
            font-size:24px;
            font-weight:bold;
            letter-spacing:2px;
            overflow-wrap:anywhere;
            margin-top:8px;
          ">
            ${kode}
          </div>
        </div>

        <strong>Lokasi pengambilan</strong><br>
        ${lokasi}
      </div>

      <p>
        Tunjukkan kode serah terima dan KTM asli
        kepada petugas saat mengambil barang.
      </p>

      <p>
        Jangan bagikan kode ini kepada orang lain.
      </p>

      <p>
        <a href="${escapeHtml(detailUrl)}">
          Lihat detail klaim
        </a>
      </p>
    `
    : `
      <p>Halo, <strong>${nama}</strong>!</p>

      <p>
        Petugas telah memeriksa pengajuan klaimmu.
        Namun, klaim belum dapat disetujui.
      </p>

      <div style="
        background:#fff1f0;
        padding:20px;
        border-radius:12px;
      ">
        Nomor klaim: #${claim.id}<br>
        Kategori barang: ${kategori}<br><br>

        <strong>Alasan penolakan:</strong><br>
        ${alasan || 'Tidak dicantumkan.'}
      </div>

      <p>
        <a href="${escapeHtml(detailUrl)}">
          Lihat detail klaim
        </a>
      </p>
    `;

  const html = layout(subject, content);

  return { subject, text, html };
}

module.exports = {
  appreciationTemplate,
  matchTemplate,
  claimDecisionTemplate,
};