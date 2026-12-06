const fs = require('fs');
const path = require('path');

// Rejects non-strings such as {"$ne": null}, which would otherwise reach the database query (NoSQL injection).
const isFilledString = (value) => typeof value === 'string' && value.trim() !== '';

// 3-20 letters, numbers or underscores. "Guest_" is reserved so nobody can pose as a guest account.
const isValidUsername = (value) =>
    isFilledString(value) && /^[A-Za-z0-9_]{3,20}$/.test(value.trim()) && !/^guest_/i.test(value.trim());

const isValidEmail = (value) =>
    isFilledString(value) && value.trim().length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const isValidPassword = (value) => typeof value === 'string' && value.length >= 8 && value.length <= 72;

const normalizeEmail = (value) => value.trim().toLowerCase();

const CASE_INSENSITIVE = { locale: 'en', strength: 2 };

const AVATAR_DIR = path.join(__dirname, '..', 'public', 'img', 'Profile Pictures');
const AVATARS = new Set(fs.readdirSync(AVATAR_DIR).map(file => `/img/Profile Pictures/${file}`));

const toAllowedPicture = (value) => {
    if (!isFilledString(value)) return null;
    let decoded;
    try { decoded = decodeURIComponent(value.trim()); } catch { return null; }
    return AVATARS.has(decoded) ? decoded : null;
};

module.exports = {
    isFilledString,
    isValidUsername,
    isValidEmail,
    isValidPassword,
    normalizeEmail,
    CASE_INSENSITIVE,
    toAllowedPicture
};
