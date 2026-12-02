const express = require('express');
const cors = require('cors');
require('dotenv').config();

const sequelize = require('./config/database');

const reportRoutes = require('./routes/reports');
const adminClaimRoutes = require('./routes/adminClaims');
const adminRoutes = require('./routes/admin');
const matchRoutes = require('./routes/matches');
const claimRoutes = require('./routes/claims');
const authRoutes = require('./routes/auth');
const notificationRoutes = require('./routes/notifications');

require('./models/user');
require('./models/match');
require('./models/claim');
require('./models/notification');
require('./models/emailDelivery');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/uploads', express.static('uploads'));

app.use('/api/auth', authRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/admin/claims', adminClaimRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/claims', claimRoutes);
app.use('/api/notifications', notificationRoutes);

sequelize.sync({ alter: true })
  .then(() => {
    app.listen(process.env.PORT || 8000, () => {
      console.log(
        `Server jalan di port ${process.env.PORT || 8000}`
      );
    });
  })
  .catch((err) => {
    console.error(
      'Gagal menghubungkan database:',
      err.message
    );

    process.exitCode = 1;
  });