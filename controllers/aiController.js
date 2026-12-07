const User = require('../models/User'); 
const voiceData = require('../data/voiceData'); 
const crypto = require('crypto');
const logger = require('../config/logger');

const AI_BONUS_XP = 5;
const AI_DAILY_BONUS_CAP = 25;  // 5 passed quizzes a day; after that the quiz still works, without XP

const questionBank = [];
Object.keys(voiceData).forEach(category => {
    voiceData[category].forEach((questionText, index) => {
        const uniqueId = crypto.createHash('sha256').update(questionText).digest('hex').substring(0, 8);

        questionBank.push({
            id: uniqueId, 
            text: questionText,
            answer: category
        });
    });
});

const getQuestions = (req, res) => {
    const categories = ["Programming", "Math", "Science", "Business"];
    let selected = [];

    categories.forEach(cat => {
        const pool = questionBank.filter(q => q.answer === cat);
        const randomQ = pool[Math.floor(Math.random() * pool.length)];
        selected.push(randomQ);
    });

    selected.sort(() => 0.5 - Math.random());

    const sanitized = selected.map(q => ({
        id: q.id,
        text: q.text
    }));

    req.session.aiQuizIds = sanitized.map(q => q.id);

    res.json(sanitized);
};

const gradeQuiz = async (req, res) => {
    try {
        const { answers } = req.body;

        // Only the questions handed out by getQuestions can be graded, each once, and only one time per quiz.
        const issuedIds = req.session.aiQuizIds;
        if (!issuedIds) {
            return res.status(400).json({ error: "No active quiz. Please start a new one." });
        }
        delete req.session.aiQuizIds;

        let score = 0;
        const gradedIds = new Set();
        if (Array.isArray(answers)) {
            answers.forEach(submission => {
                if (!submission || !issuedIds.includes(submission.id) || gradedIds.has(submission.id)) return;
                gradedIds.add(submission.id);

                const originalQuestion = questionBank.find(q => q.id === submission.id);
                if (originalQuestion && originalQuestion.answer === submission.userSaid) {
                    score++;
                }
            });
        }

        const passed = score >= 3;
        let bonusEarned = 0;
        let dailyCapReached = false;

        if (req.user && passed) {
            const currentUser = await User.findById(req.user._id);
            if (currentUser) {
                const today = new Date().toISOString().slice(0, 10);
                if (currentUser.aiBonusDay !== today) {
                    currentUser.aiBonusDay = today;
                    currentUser.aiBonusToday = 0;
                }

                if (currentUser.aiBonusToday + AI_BONUS_XP <= AI_DAILY_BONUS_CAP) {
                    bonusEarned = AI_BONUS_XP;
                    currentUser.aiBonusToday += AI_BONUS_XP;
                    currentUser.bonusXP = (currentUser.bonusXP || 0) + AI_BONUS_XP;
                    await currentUser.save();
                } else {
                    dailyCapReached = true;
                }
            }
        }

        res.json({ score, passed, xp: bonusEarned, dailyCapReached });

    } catch (err) {
        logger.error('ai_grading_error', err, { userId: req.user?._id });
        res.status(500).json({ error: "Validation Failed" });
    }
};

module.exports = { getQuestions, gradeQuiz };