const bcrypt = require('bcrypt');
const User = require('../models/User');
const {
    isFilledString, isValidUsername, isValidEmail, isValidPassword,
    normalizeEmail, CASE_INSENSITIVE, toAllowedPicture
} = require('../config/validation');

// True if another account already uses this value (ignoring upper/lower case).
const isTakenByOther = (field, value, userId) =>
    User.exists({ [field]: value, _id: { $ne: userId } }).collation(CASE_INSENSITIVE);

const userData = (req, res) => {
    if (req.user) {
        const safeUser = {
            username: req.user.username,
            email: req.user.email,
            picture: toAllowedPicture(req.user.picture) || '/img/default-avatar.png',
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

        if (!user) {
            return res.status(401).json({ error: "Session expired. Please refresh the page." });
        }

        switch (type) {
            case 'username':
                if (!isFilledString(value)) {
                    return res.status(400).json({ error: "Please enter a username." });
                }
                if (!isValidUsername(value)) {
                    return res.status(400).json({ error: "Username must be 3-20 letters, numbers or underscores, and can't start with \"Guest_\"." });
                }
                if (await isTakenByOther('username', value.trim(), user._id)) {
                    return res.status(400).json({ error: "That username is already taken." });
                }
                user.username = value.trim();
                break;

            case 'password':
                const { currentPass, newPass } = value || {};
                if (!isFilledString(currentPass) || !isFilledString(newPass)) {
                    return res.status(400).json({ error: "Please fill in all fields." });
                }
                if (!isValidPassword(newPass)) {
                    return res.status(400).json({ error: "New password must be 8-72 characters long." });
                }
                const isMatch = await bcrypt.compare(currentPass, user.password);
                
                if (!isMatch) {
                    return res.status(401).json({ error: "Incorrect current password." });
                }
                
                const salt = await bcrypt.genSalt(10);
                user.password = await bcrypt.hash(newPass, salt);
                break;

            case 'email':
                const { currentEmail, newEmail } = value || {};
                if (!isFilledString(currentEmail) || !isFilledString(newEmail)) {
                    return res.status(400).json({ error: "Please fill in all fields." });
                }

                if (normalizeEmail(user.email) !== normalizeEmail(currentEmail)) {
                    return res.status(401).json({ error: "Incorrect current email." });
                }
                if (!isValidEmail(newEmail)) {
                    return res.status(400).json({ error: "Please enter a valid email address." });
                }
                if (await isTakenByOther('email', normalizeEmail(newEmail), user._id)) {
                    return res.status(400).json({ error: "That email is already taken." });
                }

                user.email = normalizeEmail(newEmail);
                break;

            case 'picture':
                const picture = toAllowedPicture(value);
                if (!picture) {
                    return res.status(400).json({ error: "Please pick one of the avatars shown." });
                }
                user.picture = picture;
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
        console.error("Profile Update Error:", err);
        res.status(500).json({ error: "Server Error: Could not save." });
    }
}

const resetProgress = async (req, res) => {
    try {
        const { password } = req.body;
        
        if (!req.user) {
             return res.status(401).json({ message: "Session expired. Please login again." });
        }

        if (!isFilledString(password)) {
            return res.status(400).json({ message: "Please enter your password." });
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