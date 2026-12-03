const express = require('express');
const crypto = require('crypto');
const { Op } = require('sequelize');
const { rateLimit } = require('express-rate-limit');
const path = require('path');

const Claim = require('../models/claim');
const Report = require('../models/report');
const sequelize = require('../config/database');

const adminAuth = require('../middleware/adminAuth');
const { validId } = require('../claimValidation');

const {
  notifyClaimDecision,
  notifyClaimHandover,
} = require('../services/activityNotificationService');

const {
  sendClaimDecisionEmail,
} = require('../services/emailNotificationService');

const router = express.Router();

router.use(adminAuth);

async function kirimKeputusanKlaim(id) {
  try {
    const claim = await Claim.findByPk(id);

    if (!claim) return;

    const hasil = await Promise.allSettled([
      notifyClaimDecision(claim),
      sendClaimDecisionEmail(claim),
    ]);

    hasil.forEach((h) => {
      if (h.status === 'rejected') {
        console.error(
          'Pengiriman keputusan klaim gagal:',
          h.reason?.message
        );
      }
    });

  } catch (err) {
    console.error(
      'Notifikasi keputusan klaim gagal:',
      err.message
    );
  }
}

const PRIVATE_DIR = path.resolve(
  __dirname,
  '../private_uploads'
);

router.param('id', (req, res, next, id) => {
  if (!validId(id)) {
    return res.status(400).json({
      error: 'ID klaim tidak valid.',
    });
  }

  next();
});

// Daftar klaim
router.get('/', async (req, res) => {
  const where = {};

  if (req.query.status) {
    const status = req.query.status;

    if (!['menunggu', 'diterima', 'ditolak'].includes(status)) {
      return res.status(400).json({
        error: 'Status tidak valid.',
      });
    }

    where.status = status;
  }

  const claims = await Claim.findAll({
    where,
    attributes: {
      exclude: [
        'access_token_hash',
        'bukti_kepemilikan_url',
        'bukti_tambahan',
        'jawaban_verifikasi',
        'kode_serah_terima',
      ],
    },
    order: [['createdAt', 'DESC']],
  });

  res.json(claims);
});

// Detail klaim
router.get('/:id', async (req, res) => {
  const claim = await Claim.findByPk(req.params.id);

  if (!claim) {
    return res.status(404).json({
      error: 'Klaim tidak ditemukan.',
    });
  }

  const data = claim.toJSON();

  delete data.access_token_hash;
  delete data.bukti_kepemilikan_url;
  delete data.bukti_tambahan;

  res.json({
    ...data,
    jumlah_bukti: 1 + (claim.bukti_tambahan || []).length,
  });
});

// Akses bukti secara privat.
// Index 0 = KTM, index 1-3 = bukti tambahan.
router.get('/:id/evidence/:index', async (req, res) => {
  const claim = await Claim.findByPk(req.params.id);

  if (!claim) {
    return res.status(404).json({
      error: 'Klaim tidak ditemukan.',
    });
  }

  const files = [
    claim.bukti_kepemilikan_url,
    ...(claim.bukti_tambahan || []),
  ];

  const index = Number(req.params.index);
  const filename = files[index];

  if (
    !Number.isInteger(index) ||
    index < 0 ||
    !filename ||
    path.basename(filename) !== filename
  ) {
    return res.status(404).json({
      error: 'Bukti tidak ditemukan.',
    });
  }

  res.set('Cache-Control', 'no-store');
  res.set('X-Content-Type-Options', 'nosniff');

  res.sendFile(filename, {
    root: PRIVATE_DIR,
  });
});

// Menyetujui klaim
router.patch('/:id/approve', async (req, res) => {
  const lokasi = req.body?.lokasi_pengambilan ?? 'Ruang Unit Layanan Terpadu (ULT), lantai 2 Gedung SGLC';

  if (
    typeof lokasi !== 'string' ||
    !lokasi.trim() ||
    lokasi.length > 300
  ) {
    return res.status(400).json({
      error: 'Lokasi pengambilan wajib diisi.',
    });
  }

  const result = await sequelize.transaction(async (t) => {
    const initial = await Claim.findByPk(
      req.params.id,
      { transaction: t }
    );

    if (!initial) return { status: 404 };

    // Kunci barang untuk mencegah dua klaim diterima
    // secara bersamaan pada barang yang sama.
    const report = await Report.findByPk(
      initial.found_report_id,
      {
        transaction: t,
        lock: t.LOCK.UPDATE,
      }
    );

    if (!report || report.status !== 'disetujui') {
      return { status: 409 };
    }

    const claim = await Claim.findByPk(
      req.params.id,
      {
        transaction: t,
        lock: t.LOCK.UPDATE,
      }
    );

    if (claim.status !== 'menunggu') {
      return { status: 409 };
    }

    const accepted = await Claim.findOne({
      where: {
        found_report_id: claim.found_report_id,
        status: 'diterima',
      },
      transaction: t,
    });

    if (accepted) return { status: 409, error: 'Barang ini sudah memiliki klaim yang disetujui.' };

    await claim.update({
      status: 'diterima',
      alasan_tolak: null,
      lokasi_pengambilan: lokasi.trim(),
      kode_serah_terima:
        crypto.randomBytes(3)
          .toString('hex')
          .toUpperCase(),
    }, { transaction: t });

    const others = await Claim.findAll({where: {found_report_id: claim.found_report_id, id: {[Op.ne]: claim.id}, status: 'menunggu'}, transaction: t, lock: t.LOCK.UPDATE});
    for (const other of others) {
      await other.update({status: 'ditolak', alasan_tolak: 'Petugas telah menyetujui klaim lain untuk barang ini.'}, {transaction: t});
    }
    return {status: 200, id: claim.id, rejected: others.map(other => other.id)};
  });

  if (result.status === 404) {
    return res.status(404).json({
      error: 'Klaim tidak ditemukan.',
    });
  }

  if (result.status === 409) {
    return res.status(409).json({
      error: result.error || 'Klaim sudah diproses atau laporan tidak tersedia.',
    });
  }

  await Promise.allSettled([result.id, ...result.rejected].map(kirimKeputusanKlaim));

  res.json({
    id: result.id,
    status: 'diterima',
  });
});

// Menolak klaim
router.patch('/:id/reject', async (req, res) => {
  const alasan = req.body?.alasan_tolak;

  if (
    typeof alasan !== 'string' ||
    !alasan.trim() ||
    alasan.length > 1000
  ) {
    return res.status(400).json({
      error: 'Alasan penolakan wajib diisi.',
    });
  }

  const [updated] = await Claim.update({
    status: 'ditolak',
    alasan_tolak: alasan.trim(),
  }, {
    where: {
      id: Number(req.params.id),
      status: 'menunggu',
    },
  });

  if (!updated) {
    return res.status(409).json({
      error: 'Klaim tidak tersedia atau sudah diproses.',
    });
  }

  await kirimKeputusanKlaim(
    Number(req.params.id)
  );

  res.json({
    id: Number(req.params.id),
    status: 'ditolak',
  });
});

// Konfirmasi serah terima
const handoverLimit = rateLimit({windowMs: 15 * 60 * 1000, limit: 10, keyGenerator: req => String(req.user.id) + ':' + req.params.id, skipSuccessfulRequests: true, message: {error: 'Terlalu banyak percobaan kode. Coba lagi dalam 15 menit.'}});
router.patch('/:id/handover', handoverLimit, async (req, res) => {
  const kode = req.body?.kode_serah_terima;

  if (typeof kode !== 'string' || !kode.trim()) {
    return res.status(400).json({
      error: 'Kode serah terima wajib diisi.',
    });
  }

  const [updated] = await Claim.update({
    diserahkan_at: new Date(),
  }, {
    where: {
      id: Number(req.params.id),
      status: 'diterima',
      kode_serah_terima: kode.trim().toUpperCase(),
      diserahkan_at: null,
    },
  });

  if (!updated) {
    return res.status(409).json({
      error: 'Kode salah atau barang sudah diserahkan.',
    });
  }

  try {
    const claim = await Claim.findByPk(
      req.params.id
    );

    if (claim) {
      await notifyClaimHandover(claim);
    }
  } catch (err) {
    console.error(
      'Notifikasi serah terima gagal:',
      err.message
    );
  } 

  res.json({
    id: Number(req.params.id),
    message: 'Serah terima berhasil dikonfirmasi.',
  });
});

module.exports = router;