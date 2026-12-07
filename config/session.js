const session = require('express-session');
let MongoStore = require('connect-mongo');

const mongoose = require('mongoose');

if (MongoStore.default) {
    MongoStore = MongoStore.default;
}

const isProduction = process.env.NODE_ENV === 'production';

// A generic name that doesn't reveal the framework (Express guide). In production the __Host- prefix makes
// the browser refuse the cookie unless it is Secure, has Path=/ and no Domain, so subdomains can't overwrite it.
const SESSION_COOKIE_NAME = isProduction ? '__Host-sid' : 'sid';

// NIST SP 800-63B (AAL1, a password-only login like this one): sign in again at least every 30 days,
// with no idle timeout required. A visit within 14 days keeps the login alive, up to the 30-day limit.
const DAY_MS = 1000 * 60 * 60 * 24;
const SESSION_IDLE_MS = 14 * DAY_MS;      // logged out after 14 days without a visit
const SESSION_ABSOLUTE_MS = 30 * DAY_MS;  // and after 30 days no matter what

const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/'
};

const mongoClientReady = mongoose.connection.readyState === 1
    ? Promise.resolve(mongoose.connection.getClient())
    : new Promise(resolve => mongoose.connection.once('connected', () => resolve(mongoose.connection.getClient())));

const sessionMiddleware = session({
    name: SESSION_COOKIE_NAME,
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    rolling: true,

    store: MongoStore.create({ clientPromise: mongoClientReady }),

    cookie: { ...cookieOptions, maxAge: SESSION_IDLE_MS }
});

// Issues a brand-new session ID for this user (OWASP: renew the ID on every privilege change),
// so an ID someone learned earlier is useless afterwards.
const startUserSession = (req, user) => new Promise((resolve, reject) => {
    req.session.regenerate(err => {
        if (err) return reject(err);
        req.session.userId = user._id;
        req.session.sessionVersion = user.sessionVersion || 0;
        req.session.createdAt = Date.now();
        req.session.save(saveErr => saveErr ? reject(saveErr) : resolve());
    });
});

// Drops the current session and starts an empty one.
const resetSession = (req) => new Promise((resolve, reject) => {
    req.session.regenerate(err => err ? reject(err) : resolve());
});

// A session ends when the password changed after it started (sessionVersion moved on) or when it is older
// than the absolute limit.
const isSessionExpired = (sessionData, user) =>
    (sessionData.sessionVersion || 0) !== (user.sessionVersion || 0) ||
    (Boolean(sessionData.createdAt) && Date.now() - sessionData.createdAt > SESSION_ABSOLUTE_MS);

const clearSessionCookie = (res) => res.clearCookie(SESSION_COOKIE_NAME, cookieOptions);

module.exports = {
    sessionMiddleware,
    startUserSession,
    resetSession,
    isSessionExpired,
    clearSessionCookie
};
