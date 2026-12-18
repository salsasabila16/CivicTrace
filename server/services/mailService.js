import { config } from '../config/env.js';

// Belum ada penyedia email; tautan reset dicatat di log server.
export async function sendPasswordResetEmail({ to, name, resetUrl }) {
  if (config.isTest) return { delivered: false, channel: 'log' };

  console.info(
    `[auth] Link reset password untuk ${to} (${name}): ${resetUrl} (kedaluwarsa ${config.passwordResetTtlMinutes} menit)`,
  );

  return { delivered: false, channel: 'log' };
}
