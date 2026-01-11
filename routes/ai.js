const express = require('express');
const router = express.Router();
const path = require('path');
const aiController = require('../controllers/aiController');

router.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'views', 'ai.html'));
});

router.get('/questions', aiController.getQuestions);
router.post('/validate', aiController.gradeQuiz);

module.exports = router;