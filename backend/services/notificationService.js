const Notification = require('../models/notification');

const {
  sendHighMatchEmail,
} = require('./emailNotificationService');

async function createMatchNotification(match, lostReport) {
  const threshold = Number(
    process.env.HIGH_MATCH_THRESHOLD ?? 0.60
  );

  if (
    !Number.isFinite(threshold) ||
    threshold < 0 ||
    threshold > 1
  ) {
    throw new Error('Threshold notifikasi tidak valid.');
  }

  // Tidak ada penerima jika laporan lama tidak punya user_id
  if (!lostReport.user_id) {
    return null;
  }

  // Jangan kirim notifikasi untuk match yang ditolak
  if (match.status === 'ditolak') {
    return null;
  }

  // Hanya kirim jika confidence mencapai threshold
  if (
    match.confidence_score == null ||
    match.confidence_score < threshold
  ) {
    return null;
  }

  // Simpan notifikasi database
  const [notification] = await Notification.findOrCreate({
    where: {
      user_id: lostReport.user_id,
      match_id: match.id,
      type: 'high_match',
    },

    defaults: {
      report_id: lostReport.id,
      message:
        'Ada barang temuan yang kemungkinan cocok ' +
        'dengan laporan kehilanganmu.',
      is_read: false,
    },
  });

  // Kirim email tanpa mengganggu hasil matching
  try {
    await sendHighMatchEmail(match, lostReport);

  } catch (err) {
    console.error(
      'High match email failed:',
      err.code || err.name
    );
  }

  return notification;
}

module.exports = {
  createMatchNotification,
};