const express = require('express');
const router = express.Router();
const path = require('path');
const learningController = require('../controllers/learningController');

router.get('/', (req, res) => { 
    res.sendFile(path.join(__dirname, '..', 'views', 'learning.html'));
});

router.get('/stats', learningController.getStats);

module.exports = router;