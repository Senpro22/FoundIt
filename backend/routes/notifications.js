const express = require('express');

const Notification = require('../models/notification');
const { auth } = require('../middleware/auth');
const { validId } = require('../claimValidation');

const router = express.Router();

// Semua endpoint membutuhkan login
router.use(auth);

// GET notifikasi milik pengguna
router.get('/', async (req, res) => {
  try {
    const notifications = await Notification.findAll({
      where: {
        user_id: req.user.id,
      },
      order: [['createdAt', 'DESC']],
      limit: 50,
    });

    return res.json(notifications);

  } catch (err) {
    console.error(err.message);

    return res.status(500).json({
      error: 'Gagal mengambil notifikasi.',
    });
  }
});

// GET jumlah notifikasi belum dibaca
router.get('/unread-count', async (req, res) => {
  try {
    const count = await Notification.count({
      where: {
        user_id: req.user.id,
        is_read: false,
      },
    });

    return res.json({
      unread_count: count,
    });

  } catch (err) {
    return res.status(500).json({
      error: 'Gagal mengambil jumlah notifikasi.',
    });
  }
});

// PATCH tandai semua notifikasi sudah dibaca
router.patch('/read-all', async (req, res) => {
  try {
    const [updated] = await Notification.update(
      { is_read: true },
      {
        where: {
          user_id: req.user.id,
          is_read: false,
        },
      }
    );

    return res.json({
      message: 'Semua notifikasi sudah dibaca.',
      updated,
    });

  } catch (err) {
    return res.status(500).json({
      error: 'Gagal memperbarui notifikasi.',
    });
  }
});

// PATCH tandai satu notifikasi sudah dibaca
router.patch('/:id/read', async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({
      error: 'ID notifikasi tidak valid.',
    });
  }

  try {
    const notification = await Notification.findOne({
      where: {
        id: Number(req.params.id),
        user_id: req.user.id,
      },
    });

    if (!notification) {
      return res.status(404).json({
        error: 'Notifikasi tidak ditemukan.',
      });
    }

    await notification.update({
      is_read: true,
    });

    return res.json({
      message: 'Notifikasi sudah dibaca.',
      notification,
    });

  } catch (err) {
    return res.status(500).json({
      error: 'Gagal memperbarui notifikasi.',
    });
  }
});

module.exports = router;