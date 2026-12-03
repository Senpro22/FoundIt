const User = require('../models/user');
const Report = require('../models/report');
const EmailDelivery = require('../models/emailDelivery');

const {
  emailEnabled,
  recipientAllowed,
  sendEmail,
} = require('./emailService');

const {
  appreciationTemplate,
  matchTemplate,
  claimDecisionTemplate,
} = require('./emailTemplates');

async function deliverOnce({
  eventKey,
  user,
  reportId,
  matchId = null,
  type,
  template,
}) {
  if (!emailEnabled()) {
    return null;
  }

  if (!user || !user.email) {
    return null;
  }

  if (!recipientAllowed(user.email)) {
    return null;
  }

  const [delivery] = await EmailDelivery.findOrCreate({
    where: {
      event_key: eventKey,
    },

    defaults: {
      user_id: user.id,
      report_id: reportId,
      match_id: matchId,
      type,
      recipient: user.email,
      status: 'pending',
    },
  });

  // Hanya satu proses yang boleh mengambil email pending.
  const [claimed] = await EmailDelivery.update(
    {
      status: 'sending',
    },
    {
      where: {
        id: delivery.id,
        status: 'pending',
      },
    }
  );

  if (claimed !== 1) {
    return delivery.reload();
  }

  try {
    await sendEmail({
      to: user.email,
      ...template,
    });

  } catch (err) {
    await delivery.update({
      status: 'failed',
      error_message: String(
        err.code || 'EMAIL_SEND_FAILED'
      ),
    });

    console.error(
      `Email delivery ${delivery.id} gagal:`,
      err.code || 'EMAIL_SEND_FAILED'
    );

    return delivery;
  }

  await delivery.update({
    status: 'sent',
    sent_at: new Date(),
    error_message: null,
  });

  console.log(
    `Email delivery ${delivery.id} berhasil diterima SMTP.`
  );

  return delivery;
}

async function sendFinderAppreciation(report) {
  if (!emailEnabled()) {
    return null;
  }

  if (
    report.tipe !== 'ditemukan' ||
    report.status !== 'disetujui' ||
    !report.user_id
  ) {
    return null;
  }

  const user = await User.findByPk(report.user_id);

  if (!user) {
    return null;
  }

  return deliverOnce({
    eventKey: `found_approved:${report.id}`,
    user,
    reportId: report.id,
    type: 'found_approved',
    template: appreciationTemplate(user, report),
  });
}

async function sendHighMatchEmail(match, lostReport) {
  if (!emailEnabled()) {
    return null;
  }

  if (!lostReport.user_id) {
    return null;
  }

  const threshold = Number(
    process.env.HIGH_MATCH_THRESHOLD ?? 0.60
  );

  if (
    !Number.isFinite(threshold) ||
    threshold < 0 ||
    threshold > 1
  ) {
    throw new Error('Threshold email tidak valid.');
  }

  if (
    match.status === 'ditolak' ||
    match.confidence_score == null ||
    match.confidence_score < threshold
  ) {
    return null;
  }

  const user = await User.findByPk(
    lostReport.user_id
  );

  const foundReport = await Report.findByPk(
    match.found_report_id
  );

  if (
    !user ||
    !foundReport ||
    foundReport.status !== 'disetujui' ||
    lostReport.status !== 'disetujui'
  ) {
    return null;
  }

  return deliverOnce({
    eventKey: `high_match:${user.id}:${match.id}`,
    user,
    reportId: lostReport.id,
    matchId: match.id,
    type: 'high_match',
    template: matchTemplate(
      user,
      lostReport,
      foundReport,
      match
    ),
  });
}

async function sendClaimDecisionEmail(claim) {
  if (!emailEnabled() || !claim.user_id) {
    return null;
  }

  if (!['diterima', 'ditolak'].includes(claim.status)) {
    return null;
  }

  // Jangan kirim ulang kode untuk barang
  // yang sudah selesai diserahkan.
  if (claim.diserahkan_at) {
    return null;
  }

  if (
    claim.status === 'diterima' &&
    !claim.kode_serah_terima
  ) {
    return null;
  }

  const user = await User.findByPk(claim.user_id);

  const report = await Report.findByPk(
    claim.found_report_id
  );

  if (!user || !report) {
    return null;
  }

  const type = claim.status === 'diterima'
    ? 'claim_approved'
    : 'claim_rejected';

  return deliverOnce({
    eventKey: `${type}:${claim.id}:${user.id}`,
    user,
    reportId: report.id,
    matchId: claim.match_id,
    type,
    template: claimDecisionTemplate(
      user,
      claim,
      report
    ),
  });
}

module.exports = {
  sendFinderAppreciation,
  sendHighMatchEmail,
  sendClaimDecisionEmail
};