// server/crypto.ts
//
// SERVER-ONLY. Handles:
//  1. Encrypting/decrypting the Flutterwave secret keys before they touch
//     the database (payment_settings table).
//  2. Hashing admin session tokens (we never store raw tokens in the DB).
//
// Requires ONE environment variable: SETTINGS_ENCRYPTION_KEY
// Generate it once with:  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
// Set it in your host's environment variables and never change it once
// you've encrypted real data with it (changing it makes old ciphertext
// unreadable — you'd need to re-enter the Flutterwave keys).

import crypto from 'crypto';

const RAW_KEY = process.env.SETTINGS_ENCRYPTION_KEY || '';

function getKey(): Buffer {
  if (!RAW_KEY || RAW_KEY.length < 32) {
    throw new Error(
      'SETTINGS_ENCRYPTION_KEY is missing or too short. Generate one with: ' +
        'node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))" ' +
        'and set it as an environment variable (must be at least 32 characters).'
    );
  }
  // Derive a stable 32-byte key from whatever string was provided.
  return crypto.createHash('sha256').update(RAW_KEY).digest();
}

/**
 * Encrypt a plaintext secret (e.g. a Flutterwave secret key) for storage.
 * Returns a single base64 string: iv + authTag + ciphertext, concatenated.
 */
export function encryptSecret(plaintext: string): string {
  const key = getKey();
  const iv = crypto.randomBytes(12); // 96-bit IV, standard for GCM
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]).toString('base64');
}

/**
 * Decrypt a value previously produced by encryptSecret().
 */
export function decryptSecret(payload: string): string {
  const key = getKey();
  const raw = Buffer.from(payload, 'base64');
  const iv = raw.subarray(0, 12);
  const authTag = raw.subarray(12, 28);
  const ciphertext = raw.subarray(28);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}

/**
 * Show only the last 4 characters of a secret for display in the admin UI,
 * e.g. "FLWSECK-••••••••••••••••3f2a". Never send the full key to the client.
 */
export function maskSecret(value: string, visibleTail = 4): string {
  if (!value || value.length <= visibleTail) return '••••';
  return `${'•'.repeat(Math.min(20, value.length - visibleTail))}${value.slice(-visibleTail)}`;
}

/**
 * Generate a new random session token (returned to the client once, at login).
 */
export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Hash a session token for storage/lookup — we never store the raw token.
 */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
