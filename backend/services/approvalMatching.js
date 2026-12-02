const {
  computeMatches,
} = require('./matchingService');

const {
  sendFinderAppreciation,
} = require('./emailNotificationService');

async function matchingAfterApproval(report) {
  if (report.status !== 'disetujui') {
    return report.toJSON();
  }

  // Email apresiasi untuk pelapor penemuan.
  // Tidak bergantung pada hasil AI matching.
  if (report.tipe === 'ditemukan') {
    try {
      await sendFinderAppreciation(report);

    } catch (err) {
      console.error(
        'Finder appreciation email failed:',
        err.code || err.name
      );
    }
  }

  // Jalankan matching otomatis seperti sebelumnya.
  try {
    const result = await computeMatches(report.id);

    return {
      ...report.toJSON(),

      matching: {
        status: result.failed > 0
          ? 'partial'
          : 'completed',

        total_candidates: result.total_candidates,
        processed: result.processed,
        failed: result.failed,
      },
    };

  } catch (err) {
    console.error(
      'Automatic matching failed:',
      err.message
    );

    return {
      ...report.toJSON(),

      matching: {
        status: 'failed',
        error: 'Matching otomatis belum berhasil.',
      },
    };
  }
}

module.exports = {
  matchingAfterApproval,
};