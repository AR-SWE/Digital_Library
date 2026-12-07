const User = require('../models/User');
const crypto = require('crypto');
const logger = require('../config/logger');
const { resetSession, isSessionExpired } = require('../config/session');
const { isGuestCreationBlocked } = require('../config/security');

const GUEST_LIFETIME_MS = 1000 * 60 * 60 * 24;
const BOT_PATTERN = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|curl|wget|python|httpclient|axios|node-fetch|headless/i;

// Guests can never log in with a password, so they get a value that is not a bcrypt hash at all.
// verifyPassword() always rejects it, and creating a guest costs no hashing time.
const GUEST_PASSWORD = '!guest-account-no-password';

// Guests are only created for real browser page loads, not for bots, scripts, or background fetches.
const isBrowserPageVisit = (req) => {
    if (req.method !== 'GET') return false;
    if (BOT_PATTERN.test(req.get('user-agent') || '')) return false;

    const fetchMode = req.get('sec-fetch-mode');
    if (fetchMode) return fetchMode === 'navigate';
    return (req.get('accept') || '').includes('text/html');
};

const isSameDay = (a, b) =>
    a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();

const autoLogin = async (req, res, next) => {
    try {
        if (req.session && req.session.userId) {
            const foundUser = await User.findById(req.session.userId);

            if (foundUser && !isSessionExpired(req.session, foundUser)) {
                // Sessions from before the absolute timeout existed start their clock now.
                req.session.createdAt ||= Date.now();

                const last = foundUser.lastStreakDate ? new Date(foundUser.lastStreakDate) : new Date(0);
                if (!isSameDay(new Date(), last) && foundUser.updateStreak) {
                    await foundUser.updateStreak();
                }

                req.user = foundUser;
                return next();
            }

            // The account is gone, the password was changed elsewhere, or the session is too old.
            if (foundUser) logger.info('session_ended', { userId: foundUser._id });
            await resetSession(req);
        }

        if (!isBrowserPageVisit(req)) {
            return next();
        }

        if (await isGuestCreationBlocked(req, res)) {
            return next();
        }

        const uniqueID = crypto.randomBytes(4).toString('hex');

        const newGuest = await User.create({
            username: `Guest_${uniqueID}`,
            email: `guest.${uniqueID}@temp.gamified.digital.library.app`,
            password: GUEST_PASSWORD,
            isGuest: true,
            expireAt: new Date(Date.now() + GUEST_LIFETIME_MS),
            level: 0,
            xp: 0,
            streak: 1
        });

        req.session.userId = newGuest._id;
        req.session.sessionVersion = 0;
        req.session.createdAt = Date.now();
        req.user = newGuest;

        // Save now rather than at the end of the response, so the page's own follow-up requests find the session.
        await new Promise((resolve, reject) => req.session.save(err => err ? reject(err) : resolve()));

    } catch (err) {
        if (err.code === 11000) {
            logger.warn('guest_id_collision');
        } else {
            logger.error('auto_login_error', err);
        }
    }

    next();
};

module.exports = autoLogin;
