const bcrypt = require('bcrypt'); 
const User = require('../models/User');

const register = async (req, res) => {
    try {
        const { username: reqUsername, email: reqEmail, password: reqPassword } = req.body;

        const existingUser = await User.findOne({ 
            $or: [{ email: reqEmail }, { username: reqUsername }] 
        });

        if (existingUser) {
            if (!req.user || existingUser._id.toString() !== req.user._id.toString()) {
                return res.status(400).json({ message: "Username or Email already taken" });
            }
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
            
            res.status(200).json({ message: "Account saved! Your XP and Level have been kept." });

        } else {
            
            const newUser = new User({
                username: reqUsername,
                email: reqEmail,
                password: hashedPassword
            });

            await newUser.save();

            req.session.userId = newUser._id;
            
            res.status(201).json({ message: "User registered successfully" });
        }

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server error" });
    }
};

const login = async (req, res) => {
    try {
        const { identifier: reqIdentifier, password: reqPassword } = req.body;

        const user = await User.findOne({ 
            $or: [{ email: reqIdentifier }, { username: reqIdentifier }] 
        });

        if (!user) {
            return res.status(400).json({ message: "User not found" });
        }

        const isMatch = await bcrypt.compare(reqPassword, user.password);
        
        if (!isMatch) {
            return res.status(400).json({ message: "Invalid credentials" });
        }

        req.session.userId = user._id;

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
        res.redirect('/profile'); 
    });
};

const checkStatus = (req, res) => {
    if (req.session.userId && req.user) {
        res.json({ 
            isLoggedIn: true,
            isGuest: req.user.isGuest || false,
            username: req.user.username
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

const getUserPicture = (req, res) => {
    if (req.user && req.user.picture) {
        res.json({ picture: req.user.picture });
    } else {
        res.json({ picture: '/img/default-avatar.png' });
    }
};

module.exports = {
    register,
    login,
    logout,
    checkStatus,
    deleteAccount,
    getUserPicture
}