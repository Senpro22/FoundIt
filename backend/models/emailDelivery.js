const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const EmailDelivery = sequelize.define('EmailDelivery', {
  event_key: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },

  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  report_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },

  match_id: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },

  type: {
    type: DataTypes.STRING,
    allowNull: false,
  },

  recipient: {
    type: DataTypes.STRING(254),
    allowNull: false,
  },

  status: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'pending',
    validate: {
      isIn: [['pending', 'sending', 'sent', 'failed']],
    },
  },

  sent_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },

  error_message: {
    type: DataTypes.TEXT,
    allowNull: true,
  },

}, {
  tableName: 'email_deliveries',
  timestamps: true,
});

module.exports = EmailDelivery;