/**
 * Security utilities: secret retrieval and safe regex escaping
 */

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET environment variable is required but not configured.');
  }
  return secret;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  getJwtSecret,
  escapeRegex
};
