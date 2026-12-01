const { Op } = require('sequelize');

const Report = require('../models/report');
const Match = require('../models/match');

const {
  similarityText,
  similarityVisual,
  calculateConfidence,
} = require('./aiClient');

async function computeMatches(reportId) {
  const id = Number(reportId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    const error = new Error('ID laporan tidak valid.');
    error.status = 400;
    throw error;
  }

  const source = await Report.findByPk(id);

  if (!source) {
    const error = new Error('Laporan tidak ditemukan.');
    error.status = 404;
    throw error;
  }

  if (source.status !== 'disetujui') {
    const error = new Error(
      'Laporan harus disetujui sebelum matching.'
    );
    error.status = 409;
    throw error;
  }

  if (!['hilang', 'ditemukan'].includes(source.tipe)) {
    const error = new Error('Tipe laporan tidak valid.');
    error.status = 400;
    throw error;
  }

  const oppositeType =
    source.tipe === 'hilang' ? 'ditemukan' : 'hilang';

  const candidates = await Report.findAll({
    where: {
      tipe: oppositeType,
      status: 'disetujui',
      id: { [Op.ne]: source.id },
    },
  });

  const results = [];
  const errors = [];

  for (const target of candidates) {
    try {
      const lost =
        source.tipe === 'hilang' ? source : target;

      const found =
        source.tipe === 'ditemukan' ? source : target;

      // 1. Hitung kemiripan deskripsi
      const textScore = await similarityText(
        lost.deskripsi,
        found.deskripsi
      );

      // 2. Hitung kemiripan visual jika kedua foto tersedia
      let visualScore = null;

      if (lost.foto_url && found.foto_url) {
        visualScore = await similarityVisual(
          lost.foto_url,
          found.foto_url
        );
      }

      // 3. Hitung confidence gabungan
      const confidence = await calculateConfidence(
        textScore,
        visualScore
      );

      // 4. Siapkan skor
      const values = {
        text_score: textScore,
        visual_score: visualScore,
        confidence_score: confidence.confidence_score,
      };

      // 5. Simpan hasil matching
      const [match, created] = await Match.findOrCreate({
        where: {
          lost_report_id: lost.id,
          found_report_id: found.id,
        },
        defaults: {
          ...values,
          status: 'pending',
        },
      });

      // Jika pasangan sudah ada, perbarui skornya
      if (!created) {
        await match.update(values);
      }

      results.push(match.toJSON());

    } catch (err) {
      console.error(
        `Matching ${source.id} dan ${target.id} gagal:`,
        err.message
      );

      errors.push({
        candidate_id: target.id,
        error: err.message,
      });
    }
  }

  return {
    report_id: source.id,
    total_candidates: candidates.length,
    processed: results.length,
    failed: errors.length,
    data: results,
    errors,
  };
}

module.exports = {
  computeMatches,
};