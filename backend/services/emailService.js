const nodemailer = require('nodemailer');

let transporter;

function emailEnabled() {
  return process.env.EMAIL_ENABLED === 'true';
}

function recipientAllowed(email) {
  const allowed = (process.env.EMAIL_ALLOWED_RECIPIENTS || '')
    .split(',')
    .map(value => value.trim().toLowerCase())
    .filter(Boolean);

  if (allowed.length === 0) {
    return true;
  }

  return allowed.includes(email.trim().toLowerCase());
}

function getTransporter() {
  if (transporter) {
    return transporter;
  }

  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error('Konfigurasi SMTP belum lengkap.');
  }

  const secure = process.env.SMTP_SECURE === 'true';

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 587),
    secure,
    requireTLS: !secure,

    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },

    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });

  return transporter;
}

async function sendEmail({ to, subject, text, html }) {
  if (!emailEnabled()) {
    throw new Error('Pengiriman email dinonaktifkan.');
  }

  if (!recipientAllowed(to)) {
    throw new Error('Penerima tidak termasuk email testing.');
  }

  const info = await getTransporter().sendMail({
    from: {
      name: process.env.SMTP_FROM_NAME || 'FoundIt',
      address: process.env.SMTP_USER,
    },
    to,
    subject,
    text,
    html,
  });

  if (!info.accepted || info.accepted.length === 0) {
    throw new Error('Email tidak diterima server SMTP.');
  }

  return info;
}

async function verifyEmailConnection() {
  return getTransporter().verify();
}

module.exports = {
  emailEnabled,
  recipientAllowed,
  sendEmail,
  verifyEmailConnection,
};