const User = require('../models/User'); 

const autoLogin = async (req, res, next) => {
    try {
        const GUEST_ID = "694ec7a3508ca6399bcad598"; 
        
        const guestUser = await User.findById(GUEST_ID);
        
        if (guestUser) {
            req.user = guestUser;
        } else {
            console.log("Auto-login failed: ID not found.");
        }
    } catch (err) {
        console.error("Auto-login error:", err);
    }
    
    next(); 
};

module.exports = autoLogin;