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
    html: `<body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #18181b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f4f5; padding: 40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 480px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e4e4e7;">
          <tr>
            <td style="padding: 36px 32px; text-align: center;">
              <h1 style="margin: 0 0 12px; font-size: 20px; font-weight: 600; color: #18181b;">
                Your verification code
              </h1>
              <p style="margin: 0 0 24px; font-size: 15px; line-height: 1.5; color: #52525b;">
                Use the code below to complete your verification:
              </p>

              <div style="display: inline-block; background-color: #f4f4f5; border: 1px solid #e4e4e7; border-radius: 8px; padding: 16px 28px; margin-bottom: 24px;">
                <span style="font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; font-size: 32px; font-weight: 700; letter-spacing: 8px; padding-left: 8px; color: #111827;">${escapeHtml(code)}</span>
              </div>

              <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #71717a;">
                If you did not request this code, you can ignore this email.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>`,
  });
}

module.exports = { sendOtpEmail };
