const express = require('express');
const router = express.Router();
const authController = require('../../controllers/authController');
const { loginIpLimiter, loginAccountLimiter, registerLimiter, passwordCheckLimiter } = require('../../config/security');

router.post('/register', registerLimiter, authController.register);

router.post('/login', loginIpLimiter, loginAccountLimiter, authController.login);

router.post('/logout', authController.logout);

router.get('/status', authController.checkStatus);

router.post('/delete', passwordCheckLimiter, authController.deleteAccount);

router.get('/avatar', authController.getUserAvatar);

module.exports = router;
