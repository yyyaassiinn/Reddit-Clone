require('dotenv').config();
const nodemailer = require('nodemailer');

const smtpPort = Number(process.env.SMTP_PORT);
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: smtpPort,
  secure: smtpPort === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });
}

async function sendOtpEmail(to, otp) {
  if (!to || otp === undefined || otp === null || otp === '') {
    throw new TypeError('A recipient email address and OTP are required.');
  }

  const code = String(otp);
  return transporter.sendMail({
    from: process.env.SMTP_USER,
    to,
    subject: 'Your email verification code',
    text: `Your verification code is ${code}. If you did not request this code, you can ignore this email.`,
    html: `<p>Your verification code is <strong>${escapeHtml(code)}</strong>.</p><p>If you did not request this code, you can ignore this email.</p>`,
  });
}

module.exports = { sendOtpEmail };
