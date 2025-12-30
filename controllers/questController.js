const path = require('path');
const gameData = require('../data/quizData');

const getQuest = async (req, res) => {
    try {
        const user = req.user;

        if (!user) {
            return res.redirect('/learning'); 
        }

        const subject = req.query.subject; 
        const requestedLevel = parseInt(req.query.level);
        const currentLevel = user.subjectLevel?.[subject] || 0;

        if (requestedLevel > currentLevel + 1) {
            return res.redirect('/learning'); 
        }

        res.sendFile(path.join(__dirname, '..', 'views', 'quest.html'));

    } catch (err) {
        console.error("Quest Controller Error:", err);
        res.redirect('/learning');
    }
};

const getLevelData = (req, res) => {
    const { subject, level } = req.query;

    if (!gameData[subject] || !gameData[subject][level]) {
        return res.status(404).json({ error: "Level not found" });
    }

    const fullData = gameData[subject][level];

    const sanitizedQuestions = fullData.questions.map(q => ({
        question: q.question,
        options: q.options,
    }));

    res.json({
        mission: fullData.mission,
        questions: sanitizedQuestions
    });
};

const completeLevel = async (req, res) => {
    try {
        const { subject, level, userAnswers } = req.body;
        const user = req.user;

        if (!user) return res.status(401).json({ success: false, message: "Not logged in" });

        if (!gameData[subject] || !gameData[subject][level]) {
            return res.json({ success: false, message: "Invalid Level Data" });
        }

        const correctQuestions = gameData[subject][level].questions;
        let serverScore = 0;

        correctQuestions.forEach((question, index) => {
            if (userAnswers[index] == question.correct) {
                serverScore++;
            }
        });

        const total = correctQuestions.length;
        const passed = (serverScore / total) >= 0.5;

        if (!passed) {
            return res.json({ 
                success: true, 
                leveledUp: false,
                serverScore: serverScore,
                message: "Score too low to advance."
            });
        }

        // 🏆 REWARD LOGIC
        if (!user.subjectLevel) {
            user.subjectLevel = {
                programming: 0,
                math: 0,
                science: 0,
                history: 0
            };
        }
        
        const currentLevel = user.subjectLevel[subject] || 0;
        const newLevel = parseInt(level);
        let leveledUp = false;

        if (newLevel > currentLevel) {
            user.subjectLevel[subject] = newLevel;
                        
            leveledUp = true;
            
            user.markModified('subjectLevel');
            await user.save();
        }

        res.json({ 
            success: true, 
            leveledUp: leveledUp,
            newLevel: user.subjectLevel[subject], 
            serverScore: serverScore 
        });

    } catch (err) {
        console.error("Grading Error:", err);
        res.status(500).json({ success: false, message: "Server Error" });
    }
};

module.exports = { 
    getQuest, 
    getLevelData, 
    completeLevel 
};