const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Notification = sequelize.define('Notification', {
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
    allowNull: false,
  },

  type: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: 'high_match',
  },

  message: {
    type: DataTypes.TEXT,
    allowNull: false,
  },

  is_read: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },

}, {
  tableName: 'notifications',
  timestamps: true,

  indexes: [
    {
      unique: true,
      fields: ['user_id', 'match_id', 'type'],
    },
  ],
});

module.exports = Notification;