const { computeMatches } = require('./matchingService');

async function matchingAfterApproval(report) {
  if (report.status !== 'disetujui') {
    return report.toJSON();
  }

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