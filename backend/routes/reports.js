const express = require('express');
const fs = require('fs/promises');
const router = express.Router();

const Report = require('../models/report');
const {availabilityMap, withAvailability} = require('../services/itemAvailability');
const upload = require('../middleware/upload');
const adminAuth = require('../middleware/adminAuth');
const { auth } = require('../middleware/auth');
const { validateReport } = require('../reportValidation');

const {
  cekPerubahanStatus,
  ringkasStatistik,
} = require('../moderation');

const {
  validId,
} = require('../claimValidation');

const {
  matchingAfterApproval,
} = require('../services/approvalMatching');

const {
  notifyAdminsNewReport,
} = require('../services/activityNotificationService');

async function cleanupUploadedPhoto(file) {
  if (!file?.path) return;

  try {
    await fs.unlink(file.path);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.error('Cleanup uploaded photo failed:', err.message);
    }
  }
}

// POST laporan baru
router.post('/', auth, (req, res) => {
  upload.single('foto')(req, res, async (uploadError) => {
    if (uploadError) {
      await cleanupUploadedPhoto(req.file);

      if (uploadError.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          error: 'Ukuran foto maksimal 5 MB.',
        });
      }

      return res.status(400).json({
        error: 'Upload foto gagal. Gunakan JPG, JPEG, PNG, atau WEBP.',
      });
    }

    let report;

    try {
      const validationError = validateReport(
        req.body,
        req.file
      );

      if (validationError) {
        await cleanupUploadedPhoto(req.file);

        return res.status(400).json({
          error: validationError,
        });
      }

      const {
        tipe,
        kategori,
        lokasi,
        lokasi_detail,
        waktu_kejadian,
        deskripsi,
      } = req.body;

      const foto_url = req.file
        ? `/uploads/${req.file.filename}`
        : null;

      report = await Report.create({
        user_id: req.user.id,
        tipe,
        kategori: kategori.trim(),
        lokasi: lokasi.trim(),
        lokasi_detail: lokasi_detail?.trim() || null,
        waktu_kejadian,
        deskripsi: deskripsi.trim(),
        foto_url,
        status: 'pending',
        alasan_tolak: null,
      });

    } catch (err) {
      await cleanupUploadedPhoto(req.file);

      console.error(
        'Create report failed:',
        err.message
      );

      return res.status(500).json({
        error: 'Laporan gagal disimpan.',
      });
    }

    try {
      await notifyAdminsNewReport(report);
    } catch (err) {
      console.error(
        'Notifikasi laporan baru gagal:',
        err.message
      );
    }

    return res.status(201).json(report);
  });
});

// GET statistik — khusus admin
router.get('/stats', adminAuth, async (req, res) => {
  const rows = await Report.findAll({
    attributes: [
      'status',
      'tipe',
      'kategori',
    ],
    raw: true,
  });

  res.json(ringkasStatistik(rows));
});

// GET seluruh laporan milik pengguna yang login
router.get('/mine', auth, async (req, res) => {
  try {
    const reports = await Report.findAll({
      where: {
        user_id: req.user.id,
      },
      order: [['createdAt', 'DESC']],
    });

    const map = await availabilityMap();
    return res.json(reports.map(report => withAvailability(report, map)));

  } catch (err) {
    console.error('Get my reports failed:', err.message);

    return res.status(500).json({
      error: 'Gagal mengambil riwayat laporan.',
    });
  }
});

// GET katalog laporan publik
router.get('/', async (req, res) => {
  const { status, tipe } = req.query;

  // Laporan pending dan ditolak
  // tidak boleh ditampilkan ke publik
  if (status && status !== 'disetujui') {
    return res.status(400).json({
      error: 'Katalog hanya menampilkan laporan yang disetujui.',
    });
  }

  const where = {
    status: 'disetujui',
  };

  if (tipe) {
    if (!['hilang', 'ditemukan'].includes(tipe)) {
      return res.status(400).json({
        error: 'Tipe laporan tidak valid.',
      });
    }

    where.tipe = tipe;
  }

  const reports = await Report.findAll({
    where,
    attributes: {
      exclude: [
        'user_id',
        'alasan_tolak',
      ],
    },
    order: [['createdAt', 'DESC']],
  });

  const map = await availabilityMap();
  res.json(reports.filter(report => map.get(report.id) !== 'selesai').map(report => withAvailability(report, map)));
});

// PATCH moderasi lama — tetap tersedia,
// tetapi sekarang khusus admin
router.patch('/:id/status', adminAuth, async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({
      error: 'ID laporan tidak valid.',
    });
  }

  const {
    status,
    alasan_tolak,
  } = req.body || {};

  if (!['disetujui', 'ditolak'].includes(status)) {
    return res.status(400).json({
      error: 'Status harus disetujui atau ditolak.',
    });
  }

  const pesan = cekPerubahanStatus({
    status,
    alasan_tolak,
  });

  if (pesan) {
    return res.status(400).json({
      error: pesan,
    });
  }

  const [updated] = await Report.update(
    {
      status,
      alasan_tolak:
        status === 'ditolak'
          ? alasan_tolak.trim()
          : null,
    },
    {
      where: {
        id: Number(req.params.id),
        status: 'pending',
      },
    }
  );

  if (!updated) {
    const report = await Report.findByPk(req.params.id);

    if (!report) {
      return res.status(404).json({
        error: 'Laporan tidak ditemukan.',
      });
    }

    return res.status(409).json({
      error: 'Laporan sudah dimoderasi.',
    });
  }

  const report = await Report.findByPk(req.params.id);

  const result = await matchingAfterApproval(report);

  return res.json(result);
});

module.exports = router;