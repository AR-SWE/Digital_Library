const User = require('../models/User'); 
const crypto = require('crypto');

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

        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);

        const uniqueID = crypto.randomBytes(4).toString('hex'); 
        
        const guestUsername = `Guest_${uniqueID}`;
        const fillerEmail = `guest.${uniqueID}@temp.gamified.digital.library.app`;
        const fillerPassword = crypto.randomBytes(16).toString('hex'); 

        const newGuest = await User.create({
            username: guestUsername,
            email: fillerEmail,
            password: fillerPassword,
            isGuest: true,
            expireAt: tomorrow,
            level: 0,
            xp: 0,
            streak: 1
        });

        req.session.userId = newGuest._id; 
        req.user = newGuest;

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