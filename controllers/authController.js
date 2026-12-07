const User = require('../models/User');
const logger = require('../config/logger');
const {
    isFilledString, isValidUsername, isValidEmail, getPasswordError,
    normalizeEmail, CASE_INSENSITIVE, toAllowedPicture
} = require('../config/validation');
const { hashPassword, verifyPassword, isBreachedPassword, BREACHED_PASSWORD_MESSAGE } = require('../config/passwords');
const { startUserSession, clearSessionCookie } = require('../config/session');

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
        const passwordError = getPasswordError(reqPassword);
        if (passwordError) {
            return res.status(400).json({ message: passwordError });
        }

        const reqUsername = username.trim();
        const reqEmail = normalizeEmail(email);

        const existingUser = await User.findOne({
            $or: [{ email: reqEmail }, { username: reqUsername }]
        }).collation(CASE_INSENSITIVE);

        if (existingUser) {
            return res.status(400).json({ message: "Username or Email already taken" });
        }

        if (await isBreachedPassword(reqPassword)) {
            return res.status(400).json({ message: BREACHED_PASSWORD_MESSAGE });
        }

        const hashedPassword = await hashPassword(reqPassword);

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
            await startUserSession(req, currentUser);
            logger.info('guest_registered', { userId: currentUser._id });

            res.status(200).json({ message: "Account saved! Your XP and Level have been kept." });

        } else {
            
            const newUser = new User({
                username: reqUsername,
                email: reqEmail,
                password: hashedPassword
            });

            await newUser.save();
            await startUserSession(req, newUser);
            logger.info('user_registered', { userId: newUser._id });

            res.status(201).json({ message: "User registered successfully" });
        }

    } catch (err) {
        if (err.code === 11000) {
            return res.status(400).json({ message: "Username or Email already taken" });
        }
        logger.error('register_failed', err);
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

        // Same message and the same bcrypt work either way, so neither the reply nor its timing
        // shows which accounts exist.
        const isMatch = await verifyPassword(user, reqPassword);

        if (!isMatch) {
            logger.warn('login_failed', { ip: req.ip, userId: user?._id });
            return res.status(400).json({ message: "Wrong username/email or password." });
        }

        await startUserSession(req, user);
        logger.info('login_succeeded', { userId: user._id, ip: req.ip });

        res.json({ message: "Login successful" });

    } catch (err) {
        logger.error('login_error', err);
        res.status(500).json({ message: "Server error" });
    }
};

const logout = (req, res) => {
    const userId = req.session.userId;
    req.session.destroy(err => {
        if (err) {
            logger.error('logout_failed', err, { userId });
            return res.status(500).json({ message: "Could not log out." });
        }

        clearSessionCookie(res);
        logger.info('logout', { userId });
        res.json({ message: "Logged out" });
    });
};

const checkStatus = (req, res) => {
    if (req.session.userId && req.user) {
        res.json({ 
            isLoggedIn: true,
            isGuest: req.user.isGuest || false,
            username: req.user.username,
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

        const isMatch = await verifyPassword(user, password);
        if (!isMatch) {
            logger.warn('delete_password_failed', { userId, ip: req.ip });
            return res.status(400).json({ message: "Incorrect password" });
        }

        await User.findByIdAndDelete(userId);
        logger.info('account_deleted', { userId });

        req.session.destroy(err => {
            if (err) {
                logger.error('session_destroy_failed', err, { userId });
                return res.status(500).json({ message: "Could not log out" });
            }

            clearSessionCookie(res);
            res.json({ message: "Account deleted successfully" });
        });

    } catch (err) {
        logger.error('delete_account_error', err);
        res.status(500).json({ message: "Server error" });
    }
};

const getUserAvatar = (req, res) => {
    res.set('Cache-Control', 'no-store');
    // Only ever redirect to one of the site's own avatars, even if an old bad value is stored.
    res.redirect(toAllowedPicture(req.user?.picture) || '/img/default-avatar.webp');
};

module.exports = {
    register,
    login,
    logout,
    checkStatus,
    deleteAccount,
    getUserAvatar
}