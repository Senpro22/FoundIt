const express = require('express');
const { Op } = require('sequelize');

const router = express.Router();

const Match = require('../models/match');
const Report = require('../models/report');

const adminAuth = require('../middleware/adminAuth');
const { validId } = require('../claimValidation');

const {
  computeMatches,
} = require('../services/matchingService');

// Match dibuat melalui hasil komputasi AI
router.post('/', adminAuth, (req, res) => {
  return res.status(405).json({
    error: 'Gunakan endpoint compute untuk membuat match.',
  });
});

// GET seluruh match — khusus admin
router.get('/', adminAuth, async (req, res) => {
  try {
    const matches = await Match.findAll({
      order: [['confidence_score', 'DESC']],
    });

    return res.json(matches);

  } catch (err) {
    return res.status(500).json({
      error: 'Gagal mengambil data matching.',
    });
  }
});

// GET match untuk satu laporan
router.get('/report/:reportId', async (req, res) => {
  if (!validId(req.params.reportId)) {
    return res.status(400).json({
      error: 'ID laporan tidak valid.',
    });
  }

  try {
    const reportId = Number(req.params.reportId);
    const report = await Report.findByPk(reportId);

    if (!report || report.status !== 'disetujui') {
      return res.status(404).json({
        error: 'Laporan tidak ditemukan.',
      });
    }

    const matches = await Match.findAll({
      where: {
        [Op.or]: [
          { lost_report_id: reportId },
          { found_report_id: reportId },
        ],
      },
      order: [['confidence_score', 'DESC']],
    });

    // Hanya tampilkan pasangan laporan yang disetujui
    const ids = [
      ...new Set(
        matches.flatMap(m => [
          m.lost_report_id,
          m.found_report_id,
        ])
      ),
    ];

    const approvedReports = await Report.findAll({
      where: {
        id: { [Op.in]: ids },
        status: 'disetujui',
      },
      attributes: ['id'],
    });

    const approvedIds = new Set(
      approvedReports.map(r => r.id)
    );

    const visibleMatches = matches.filter(m =>
      approvedIds.has(m.lost_report_id) &&
      approvedIds.has(m.found_report_id)
    );

    return res.json(visibleMatches);

  } catch (err) {
    return res.status(500).json({
      error: 'Gagal mengambil matching laporan.',
    });
  }
});

// Hitung matching secara manual — khusus admin
router.post('/compute/:reportId', adminAuth, async (req, res) => {
  try {
    const result = await computeMatches(req.params.reportId);

    return res.status(result.failed > 0 ? 207 : 200).json({
      pesan: result.failed > 0
        ? 'Matching selesai sebagian.'
        : 'Matching selesai.',
      ...result,
    });

  } catch (err) {
    console.error('Compute matching failed:', err.message);

    return res.status(err.status || 500).json({
      error: err.status
        ? err.message
        : 'Gagal menghitung matching.',
    });
  }
});

module.exports = router;