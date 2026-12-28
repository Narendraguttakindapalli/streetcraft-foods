import nodemailer from 'nodemailer';

export const sendEmail = async ({ to, subject, text, html }) => {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();

  if (!smtpUser || !smtpPass) {
    if (process.env.NODE_ENV !== 'production') {
      console.log('\n========================================');
      console.log('[DEV EMAIL FALLBACK — SMTP not configured]');
      console.log(`To: ${to}`);
      console.log(`Subject: ${subject}`);
      console.log(`Message: ${text}`);
      console.log('========================================\n');
      return { sent: true, mode: 'dev_console' };
    }
    throw new Error('Email SMTP credentials are not configured on the server.');
  }

  const port = Number(process.env.SMTP_PORT) || 465;
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || `"StreetCraft Foods" <${smtpUser}>`,
    to,
    subject,
    text,
    html,
  });

  return { sent: true, mode: 'smtp' };
};