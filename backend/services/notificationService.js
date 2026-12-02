const Notification = require('../models/notification');

async function createMatchNotification(match, lostReport) {
  const threshold = Number(
    process.env.HIGH_MATCH_THRESHOLD ?? 0.8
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

  if (
    match.confidence_score == null ||
    match.confidence_score < threshold
  ) {
    return null;
  }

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

  return notification;
}

module.exports = {
  createMatchNotification,
};