import 'server-only';
import nodemailer from 'nodemailer';

let transport;
function getTransport() {
  if (!process.env.SMTP_HOST) return null;
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
  });
  return transport;
}

export async function sendPasswordResetEmail(to, link) {
  const t = getTransport();
  if (!t) {
    if (process.env.NODE_ENV !== 'production') {
      console.info(`[mailer] SMTP not configured. Password reset link for ${to}:\n${link}`);
    } else {
      console.warn('[mailer] SMTP not configured; password reset e-mail not sent.');
    }
    return false;
  }
  await t.sendMail({
    from: process.env.SMTP_FROM || 'CineVault <no-reply@cinevault.app>',
    to,
    subject: 'Reset your CineVault password',
    text: `Someone requested a password reset for your CineVault account.\n\nReset it here (valid for 1 hour):\n${link}\n\nIf this wasn't you, ignore this e-mail.`,
    html: `<div style="font-family:sans-serif;background:#09090B;color:#fff;padding:32px">
      <h2 style="color:#E50914;margin:0 0 16px">CineVault</h2>
      <p>Someone requested a password reset for your account.</p>
      <p><a href="${link}" style="display:inline-block;background:#E50914;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">Reset password</a></p>
      <p style="color:#A1A1AA;font-size:13px">The link is valid for 1 hour. If this wasn't you, ignore this e-mail.</p></div>`,
  });
  return true;
}
