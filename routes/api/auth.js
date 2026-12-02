const express = require('express');
const router = express.Router();
const authController = require('../../controllers/authController');

router.post('/register', authController.register);

router.post('/login', authController.login);

router.post('/logout', authController.logout);

router.get('/status', authController.checkStatus);

router.post('/delete', authController.deleteAccount);

router.get('/avatar', authController.getUserAvatar);

module.exports = router;