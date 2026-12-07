const fs = require('fs');
const path = require('path');

// Rejects non-strings such as {"$ne": null}, which would otherwise reach the database query (NoSQL injection).
const isFilledString = (value) => typeof value === 'string' && value.trim() !== '';

// 3-20 letters, numbers or underscores. "Guest_" is reserved so nobody can pose as a guest account.
const isValidUsername = (value) =>
    isFilledString(value) && /^[A-Za-z0-9_]{3,20}$/.test(value.trim()) && !/^guest_/i.test(value.trim());

const isValidEmail = (value) =>
    isFilledString(value) && value.trim().length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

// OWASP Authentication / NIST SP 800-63B: without MFA, at least 15 characters; allow at least 64; no composition
// rules. bcrypt only reads the first 72 bytes, so longer input is rejected instead of being silently cut off.
const PASSWORD_MIN = 15;
const PASSWORD_MAX = 64;
const BCRYPT_MAX_BYTES = 72;

// Returns a message for the user, or null when the password is acceptable.
const getPasswordError = (value) => {
    if (typeof value !== 'string' || value.length < PASSWORD_MIN || value.length > PASSWORD_MAX) {
        return `Password must be ${PASSWORD_MIN} to ${PASSWORD_MAX} characters long.`;
    }
    if (Buffer.byteLength(value, 'utf8') > BCRYPT_MAX_BYTES) {
        return "That password is too long for the characters it uses. Please shorten it a little.";
    }
    return null;
};

const normalizeEmail = (value) => value.trim().toLowerCase();

const CASE_INSENSITIVE = { locale: 'en', strength: 2 };

const AVATAR_DIR = path.join(__dirname, '..', 'public', 'img', 'Profile Pictures');
const AVATARS = new Set(fs.readdirSync(AVATAR_DIR).map(file => `/img/Profile Pictures/${file}`));

const toAllowedPicture = (value) => {
    if (!isFilledString(value)) return null;
    let decoded;
    try { decoded = decodeURIComponent(value.trim()); } catch { return null; }
    // Accounts saved before the avatars were converted to WebP still store .png/.jpg paths.
    decoded = decoded.replace(/\.(png|jpe?g)$/i, '.webp');
    return AVATARS.has(decoded) ? decoded : null;
};

module.exports = {
    isFilledString,
    isValidUsername,
    isValidEmail,
    getPasswordError,
    normalizeEmail,
    CASE_INSENSITIVE,
    toAllowedPicture
};
