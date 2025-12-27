const express = require('express');
const router = express.Router();
const path = require('path');
const bcrypt = require('bcrypt');
const profileController = require('../controllers/profileController');

router.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'views', 'profile.html')); 
});

router.get('/data', profileController.userData);

router.put('/update', profileController.updateUser);

router.post('/reset-progress', profileController.resetProgress);

module.exports = router;