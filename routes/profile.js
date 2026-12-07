const express = require('express');
const router = express.Router();
const path = require('path');
const profileController = require('../controllers/profileController');
const { passwordCheckLimiter } = require('../config/security');

router.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'views', 'profile.html')); 
});

router.get('/data', profileController.userData);

router.put('/update', passwordCheckLimiter, profileController.updateUser);

router.post('/reset-progress', passwordCheckLimiter, profileController.resetProgress);

module.exports = router;