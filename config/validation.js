const fs = require('fs');
const path = require('path');

// Rejects missing values and non-strings, e.g. {"$ne": null} objects that would otherwise reach the database query.
const isFilledString = (value) => typeof value === 'string' && value.trim() !== '';

// 3-20 letters, numbers or underscores. "Guest_" is reserved so nobody can pose as a guest account.
const isValidUsername = (value) =>
    isFilledString(value) && /^[A-Za-z0-9_]{3,20}$/.test(value.trim()) && !/^guest_/i.test(value.trim());

const isValidEmail = (value) =>
    isFilledString(value) && value.trim().length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const isValidPassword = (value) => typeof value === 'string' && value.length >= 8 && value.length <= 72;

const normalizeEmail = (value) => value.trim().toLowerCase();

// Add to a query with .collation(CASE_INSENSITIVE) so "Admin" and "admin" count as the same name.
const CASE_INSENSITIVE = { locale: 'en', strength: 2 };

// Only the avatars that ship with the site may be used as a profile picture.
const AVATAR_DIR = path.join(__dirname, '..', 'public', 'img', 'Profile Pictures');
const AVATARS = new Set(fs.readdirSync(AVATAR_DIR).map(file => `/img/Profile Pictures/${file}`));

// Accepts "/img/Profile%20Pictures/x.png" or "/img/Profile Pictures/x.png"; returns the clean path or null.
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
