const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Report = sequelize.define('Report', {
  user_id: {
    type: DataTypes.INTEGER,
  },

  tipe: {
    type: DataTypes.STRING,
  },

  kategori: {
    type: DataTypes.STRING,
  },

  lokasi: {
    type: DataTypes.STRING,
  },

  lokasi_detail: {
    type: DataTypes.TEXT,
    allowNull: true,
  },

  waktu_kejadian: {
    type: DataTypes.DATE,
  },

  deskripsi: {
    type: DataTypes.TEXT,
  },

  foto_url: {
    type: DataTypes.STRING,
  },

  status: {
    type: DataTypes.STRING,
    defaultValue: 'pending',
  },

  alasan_tolak: {
    type: DataTypes.TEXT,
  },

}, {
  tableName: 'reports',
  timestamps: true,
});

module.exports = Report;