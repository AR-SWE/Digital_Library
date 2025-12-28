const User = require('../models/User'); 

const autoLogin = async (req, res, next) => {
    try {
        if (req.session && req.session.userId) {
            
            const realUser = await User.findById(req.session.userId);
            
            if (realUser) {
                req.user = realUser;
                return next(); 
            }
        }

        const GUEST_ID = "694ec7a3508ca6399bcad598"; 
        
        const guestUser = await User.findById(GUEST_ID);
        
        if (guestUser) {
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