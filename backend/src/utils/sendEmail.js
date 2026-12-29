import nodemailer from 'nodemailer';

export const sendEmail = async ({ to, subject, text, html }) => {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const brevoKey = process.env.BREVO_API_KEY?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();

  // 1. Resend HTTPS API (Works on Render Free Tier without custom domain for signup email)
  if (resendKey) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'StreetCraft Foods <onboarding@resend.dev>',
        to: [to],
        subject,
        html,
        text,
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || `Resend API error (${res.status})`);
    }

    return { sent: true, mode: 'resend_https' };
  }

  // 2. Brevo HTTPS API (Alternative free HTTPS API, 300/day)
  if (brevoKey) {
    const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim() || smtpUser;
    if (!senderEmail) {
      throw new Error('BREVO_SENDER_EMAIL is required when using BREVO_API_KEY.');
    }
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': brevoKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'StreetCraft Foods', email: senderEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || `Brevo API error (${res.status})`);
    }

    return { sent: true, mode: 'brevo_https' };
  }

  // 3. Direct SMTP (Works locally or on paid Render plans)
  if (smtpUser && smtpPass) {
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
  }

  // 4. Local Development Fallback
  if (process.env.NODE_ENV !== 'production') {
    console.log('\n========================================');
    console.log('[DEV EMAIL FALLBACK — Email API not configured]');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Message: ${text}`);
    console.log('========================================\n');
    return { sent: true, mode: 'dev_console' };
  }

  throw new Error('Email service credentials are not configured on the server.');
};