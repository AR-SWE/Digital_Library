const bcrypt = require('bcrypt');
const User = require('../models/User');
const {
    isFilledString, isValidUsername, isValidEmail, isValidPassword,
    normalizeEmail, CASE_INSENSITIVE, toAllowedPicture
} = require('../config/validation');

// Gives the user a brand-new session ID at login, so a session ID known before logging in becomes useless.
const startUserSession = (req, userId) => new Promise((resolve, reject) => {
    req.session.regenerate(err => {
        if (err) return reject(err);
        req.session.userId = userId;
        req.session.save(saveErr => saveErr ? reject(saveErr) : resolve());
    });
});

const register = async (req, res) => {
    try {
        const { username, email, password: reqPassword } = req.body;

        if (![username, email, reqPassword].every(isFilledString)) {
            return res.status(400).json({ message: "Username, email and password are required." });
        }
        if (!isValidUsername(username)) {
            return res.status(400).json({ message: "Username must be 3-20 letters, numbers or underscores, and can't start with \"Guest_\"." });
        }
        if (!isValidEmail(email)) {
            return res.status(400).json({ message: "Please enter a valid email address." });
        }
        if (!isValidPassword(reqPassword)) {
            return res.status(400).json({ message: "Password must be 8-72 characters long." });
        }

        const reqUsername = username.trim();
        const reqEmail = normalizeEmail(email);

        const existingUser = await User.findOne({
            $or: [{ email: reqEmail }, { username: reqUsername }]
        }).collation(CASE_INSENSITIVE);

        if (existingUser) {
            return res.status(400).json({ message: "Username or Email already taken" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(reqPassword, salt);

        if (req.user && req.user.isGuest) {
            
            const currentUser = await User.findById(req.user._id);

            if (!currentUser) {
                return res.status(404).json({ message: "Guest session not found. Please refresh." });
            }

            currentUser.username = reqUsername;
            currentUser.email = reqEmail;
            currentUser.password = hashedPassword;
            
            currentUser.isGuest = false; 
            currentUser.expireAt = undefined; 

            await currentUser.save();
            await startUserSession(req, currentUser._id);

            res.status(200).json({ message: "Account saved! Your XP and Level have been kept." });

        } else {
            
            const newUser = new User({
                username: reqUsername,
                email: reqEmail,
                password: hashedPassword
            });

            await newUser.save();
            await startUserSession(req, newUser._id);

            res.status(201).json({ message: "User registered successfully" });
        }

    } catch (err) {
        // Two sign-ups with the same name at the same moment: the database's unique index catches the second one.
        if (err.code === 11000) {
            return res.status(400).json({ message: "Username or Email already taken" });
        }
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

const login = async (req, res) => {
    try {
        const { identifier: reqIdentifier, password: reqPassword } = req.body;

        if (!isFilledString(reqIdentifier) || !isFilledString(reqPassword)) {
            return res.status(400).json({ message: "Please fill in all fields." });
        }

        const identifier = reqIdentifier.trim();
        const user = await User.findOne({
            $or: [{ email: identifier }, { username: identifier }]
        }).collation(CASE_INSENSITIVE);

        // Same message either way, so the login form can't be used to discover which accounts exist.
        const isMatch = user && !user.isGuest && await bcrypt.compare(reqPassword, user.password);

        if (!isMatch) {
            return res.status(400).json({ message: "Wrong username/email or password." });
        }

        await startUserSession(req, user._id);

        res.json({ message: "Login successful" });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

const logout = (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.status(500).send("Could not log out.");
        }
        
        res.clearCookie('connect.sid');
        res.json({ message: "Logged out" });
    });
};

const checkStatus = (req, res) => {
    if (req.session.userId && req.user) {
        res.json({ 
            isLoggedIn: true,
            isGuest: req.user.isGuest || false,
            username: req.user.username,
            // When this guest account gets deleted, so the page can warn the guest in time.
            expireAt: req.user.isGuest ? req.user.expireAt : undefined
        });
    } else {
        res.json({ isLoggedIn: false });
    } 
};

const deleteAccount = async (req, res) => {
    try {
        const { password } = req.body;
        const userId = req.session.userId;

        if (!userId) {
            return res.status(401).json({ message: "Not authenticated" });
        }

        if (!isFilledString(password)) {
            return res.status(400).json({ message: "Please enter your password." });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Incorrect password" });
        }

        await User.findByIdAndDelete(userId);

        req.session.destroy(err => {
            if (err) {
                console.error("Session destroy error:", err);
                return res.status(500).json({ message: "Could not log out" });
            }
            
            res.clearCookie('connect.sid');
            res.json({ message: "Account deleted successfully" });
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

// Lets pages use <img src="/auth/avatar"> so the right picture loads with the page, no JS swap needed.
const getUserAvatar = (req, res) => {
    res.set('Cache-Control', 'no-store');
    // Only ever redirect to one of the site's own avatars, even if an old bad value is stored.
    res.redirect(toAllowedPicture(req.user?.picture) || '/img/default-avatar.png');
};

module.exports = {
    register,
    login,
    logout,
    checkStatus,
    deleteAccount,
    getUserAvatar
}