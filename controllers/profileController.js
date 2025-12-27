const bcrypt = require('bcrypt');
const User = require('../models/User');

const userData = (req, res) => {
    if (req.user) {
        const safeUser = {
            username: req.user.username,
            email: req.user.email,
            picture: req.user.picture,
            level: req.user.level,
            xp: req.user.xp,
            subjects: req.user.subjects,
            achievements: req.user.achievements,
            subjectLevel: req.user.subjectLevel
        };

        res.json(safeUser);
    } else {
        res.status(401).json({ error: "User not found" });
    }
}

const updateUser = async (req, res) => {
    try {
        const { type, value } = req.body;
        const user = req.user; 

        switch (type) {
            case 'username':
                user.username = value;
                break;
 
            case 'password':
                const { currentPass, newPass } = value;
                const isMatch = await bcrypt.compare(currentPass, user.password);
                
                if (!isMatch) {
                    return res.status(401).json({ error: "Incorrect current password." });
                }
                
                const salt = await bcrypt.genSalt(10);
                user.password = await bcrypt.hash(newPass, salt);
                break;

            case 'email':
                const { currentEmail, newEmail } = value;

                if (user.email !== currentEmail) {
                    return res.status(401).json({ error: "Incorrect current email." });
                }

                user.email = newEmail;
                break;

            case 'picture':
                user.picture = value;
                break;

            default:
                return res.status(400).json({ error: "Invalid update type." });
        }

        await user.save();
        res.json({ success: true, message: "Profile updated successfully!" });

    } catch (err) {
        if (err.code === 11000) {
            const field = Object.keys(err.keyPattern)[0]; 
            return res.status(400).json({ error: `That ${field} is already taken.` });
        }
        res.status(500).json({ error: "Server Error: Could not save." });
    }
}

const resetProgress = async (req, res) => {
    try {
        const { password } = req.body;
        
        if (!req.user) {
             return res.status(401).json({ message: "Session expired. Please login again." });
        }

        const user = req.user; 

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({ message: "Incorrect password" });
        }

        user.subjectLevel = {
            programming: 0,
            math: 0,
            science: 0,
            business: 0
        };
        user.bonusXP = 0;
        user.achievements = [];

        await user.save();

        res.json({ message: "Progress reset successfully" });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

module.exports = {
    userData,
    updateUser,
    resetProgress
};