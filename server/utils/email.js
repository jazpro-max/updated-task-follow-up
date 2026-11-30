const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS, // Gmail App Password (16 characters)
  },
});

/**
 * Send a reminder email
 * @param {{ to: string, subject: string, text: string, html?: string }} options
 */
exports.sendReminderEmail = async ({ to, subject, text, html }) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn('[Email] EMAIL_USER or EMAIL_PASS not set — skipping email');
    return;
  }

  try {
    await transporter.sendMail({
      from: `"Personal Dashboard" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text,
      html: html || text,
    });
    console.log(`[Email] Reminder sent to ${to}`);
  } catch (error) {
    console.error('[Email] Failed to send:', error.message);
  }
};
