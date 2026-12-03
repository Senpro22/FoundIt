const User = require('../models/user');
const Notification = require('../models/notification');

async function createActivityNotification({
  userId,
  reportId,
  claimId = null,
  type,
  eventKey,
  message,
}) {
  return Notification.findOrCreate({
    where: {
      event_key: `${eventKey}:${userId}`,
    },

    defaults: {
      user_id: userId,
      report_id: reportId,
      match_id: null,
      claim_id: claimId,
      type,
      message,
      is_read: false,
    },
  });
}

async function notifyAdminsNewReport(report) {
  const admins = await User.findAll({
    where: { role: 'admin' },
    attributes: ['id'],
  });

  const jenis = report.tipe === 'hilang'
    ? 'kehilangan'
    : 'penemuan';

  await Promise.all(
    admins.map((admin) =>
      createActivityNotification({
        userId: admin.id,
        reportId: report.id,
        type: 'new_report',
        eventKey: `new_report:${report.id}`,
        message:
          `Ada laporan ${jenis} baru: ` +
          `${report.kategori} di ${report.lokasi}. ` +
          'Silakan lakukan moderasi.',
      })
    )
  );
}

async function notifyAdminsNewClaim(claim, report) {
  const admins = await User.findAll({
    where: { role: 'admin' },
    attributes: ['id'],
  });

  await Promise.all(
    admins.map((admin) =>
      createActivityNotification({
        userId: admin.id,
        reportId: claim.found_report_id,
        claimId: claim.id,
        type: 'new_claim',
        eventKey: `new_claim:${claim.id}`,
        message:
          `Ada pengajuan klaim baru untuk ` +
          `${report.kategori}. ` +
          'Silakan periksa bukti kepemilikan.',
      })
    )
  );
}

async function notifyClaimDecision(claim) {
  if (!claim.user_id) return null;

  const diterima = claim.status === 'diterima';

  if (!diterima && claim.status !== 'ditolak') {
    return null;
  }

  const type = diterima
    ? 'claim_approved'
    : 'claim_rejected';

  return createActivityNotification({
    userId: claim.user_id,
    reportId: claim.found_report_id,
    claimId: claim.id,
    type,
    eventKey: `${type}:${claim.id}`,
    message: diterima
      ? `Klaim #${claim.id} telah disetujui! ` +
        'Buka detail klaim untuk melihat kode ' +
        'serah terima dan lokasi pengambilan.'
      : `Klaim #${claim.id} belum dapat disetujui. ` +
        'Buka detail klaim untuk melihat alasannya.',
  });
}

async function notifyClaimHandover(claim) {
  if (!claim.user_id || !claim.diserahkan_at) {
    return null;
  }

  return createActivityNotification({
    userId: claim.user_id,
    reportId: claim.found_report_id,
    claimId: claim.id,
    type: 'claim_completed',
    eventKey: `claim_completed:${claim.id}`,
    message:
      `Serah terima klaim #${claim.id} berhasil. ` +
      'Barang telah dikembalikan. ' +
      'Terima kasih telah menggunakan FoundIt!',
  });
}

module.exports = {
  notifyAdminsNewReport,
  notifyAdminsNewClaim,
  notifyClaimDecision,
  notifyClaimHandover,
};