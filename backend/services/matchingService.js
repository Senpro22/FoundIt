const { Op } = require('sequelize');
const {availabilityMap} = require('./itemAvailability');

const Report = require('../models/report');
const Match = require('../models/match');
const hitungTextScore = require('../utils/textSimilarity');

const {
  similarityText,
  similarityVisual,
  calculateConfidence,
} = require('./aiClient');

const {
  createMatchNotification,
} = require('./notificationService');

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

  const availability = await availabilityMap();
  if (availability.has(source.id)) throw Object.assign(new Error('Barang sudah memiliki klaim disetujui.'), {status: 409});
  const allCandidates = await Report.findAll({
    where: {
      tipe: oppositeType,
      status: 'disetujui',
      id: { [Op.ne]: source.id },
    },
  });

  const candidates = allCandidates.filter(report => !availability.has(report.id));
  const results = [];
  const errors = [];

  for (const target of candidates) {
    try {
      const lost =
        source.tipe === 'hilang' ? source : target;

      const found =
        source.tipe === 'ditemukan' ? source : target;

      // 1. Hitung kemiripan atribut barang
      const atribut = hitungTextScore(lost, found);

      const atributScore = (
        atribut.kategori_score +
        atribut.lokasi_score +
        atribut.waktu_score
      ) / 300;

      // 2. Gabungkan skor atribut dan NLP
      let textScore = atributScore;

      if (lost.deskripsi && found.deskripsi) {
        const nlpScore = await similarityText(
          lost.deskripsi,
          found.deskripsi
        );

        textScore = (0.5 * atributScore) + (0.5 * nlpScore);
      }
  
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

      // Buat notifikasi jika kecocokan tinggi
      try {
        if (!(await availabilityMap()).has(found.id)) await createMatchNotification(match, lost);
      } catch (err) {
        console.error(
          'Create match notification failed:',
          err.message
        );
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