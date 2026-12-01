const User = require('../models/User');
const crypto = require('crypto');
const bcrypt = require('bcrypt');

// Guests are deleted 24h after their first visit, to encourage registering.
const GUEST_LIFETIME_MS = 1000 * 60 * 60 * 24;
const BOT_PATTERN = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|curl|wget|python|httpclient|axios|node-fetch|headless/i;

// Guests are only created for real browser page loads, not for bots, scripts, or background fetches.
const isBrowserPageVisit = (req) => {
    if (req.method !== 'GET') return false;
    if (BOT_PATTERN.test(req.get('user-agent') || '')) return false;

    const fetchMode = req.get('sec-fetch-mode');
    if (fetchMode) return fetchMode === 'navigate';
    return (req.get('accept') || '').includes('text/html');
};

const autoLogin = async (req, res, next) => {
    try {
        if (req.session && req.session.userId) {
            const foundUser = await User.findById(req.session.userId);
            
            if (foundUser) {
                const now = new Date();
                const last = foundUser.lastStreakDate ? new Date(foundUser.lastStreakDate) : new Date(0);
                const isSameDay = now.getDate() === last.getDate() && now.getMonth() === last.getMonth() && now.getFullYear() === last.getFullYear();

                if (!isSameDay && foundUser.updateStreak) {
                    await foundUser.updateStreak();
                }

                req.user = foundUser;
                return next();
            }
        }

        if (!isBrowserPageVisit(req)) {
            return next();
        }

        const uniqueID = crypto.randomBytes(4).toString('hex');

        const guestUsername = `Guest_${uniqueID}`;
        const fillerEmail = `guest.${uniqueID}@temp.gamified.digital.library.app`;
        const fillerPassword = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 10);

        const newGuest = await User.create({
            username: guestUsername,
            email: fillerEmail,
            password: fillerPassword,
            isGuest: true,
            expireAt: new Date(Date.now() + GUEST_LIFETIME_MS),
            level: 0,
            xp: 0,
            streak: 1
        });

        req.session.userId = newGuest._id;
        req.user = newGuest;

        // Save now rather than at the end of the response, so the page's own follow-up requests find the session.
        await new Promise((resolve, reject) => req.session.save(err => err ? reject(err) : resolve()));

    } catch (err) {
        if (err.code === 11000) {
            console.error("Guest collision detected, retrying on next request...");
        } else {
            console.error("AutoLogin Error:", err);
        }
    }
    
    next(); 
};

module.exports = autoLogin;