const User = require('../models/User'); 

const autoLogin = async (req, res, next) => {
    try {
        if (req.session && req.session.userId) {
            
            const realUser = await User.findById(req.session.userId);
            
            if (realUser) {
                await realUser.updateStreak();
                
                req.user = realUser;
                return next(); 
            }
        }
        
        const guestUser = await User.findById(process.env.GUEST_ID);
        
        if (guestUser) {
            await guestUser.updateStreak();

            req.user = guestUser;
        } else {
            console.log("Error: Guest account not found in DB.");
        }

    } catch (err) {
        console.error("User Loader Error:", err);
    }
    
    next(); 
};

module.exports = autoLogin;