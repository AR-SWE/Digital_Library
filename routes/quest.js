const express = require('express');
const router = express.Router();
const questController = require('../controllers/questController');

router.get('/', questController.getQuest);

router.get('/data', questController.getLevelData);

router.post('/complete', questController.completeLevel);

module.exports = router;