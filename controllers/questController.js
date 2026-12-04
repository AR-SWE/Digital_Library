const path = require('path');
const gameData = require('../data/quizData');

// Returns the level as a number if it exists and the user has unlocked it, otherwise null.
const getUnlockedLevel = (user, subject, level) => {
    if (!user || !Object.hasOwn(gameData, subject)) return null;

    const levelNum = Number(level);
    if (!Number.isInteger(levelNum) || !gameData[subject][levelNum]) return null;

    const currentLevel = user.subjectLevel?.[subject] || 0;
    return levelNum <= currentLevel + 1 ? levelNum : null;
};

const getQuest = async (req, res) => {
    try {
        if (!getUnlockedLevel(req.user, req.query.subject, req.query.level)) {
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
    const levelNum = getUnlockedLevel(req.user, subject, level);

    if (!levelNum) {
        return res.status(403).json({ error: "Level locked or not found" });
    }

    const fullData = gameData[subject][levelNum];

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

        const levelNum = getUnlockedLevel(user, subject, level);
        if (!levelNum) {
            return res.status(403).json({ success: false, message: "Level locked or not found" });
        }

        if (!Array.isArray(userAnswers)) {
            return res.status(400).json({ success: false, message: "Invalid answers." });
        }

        const correctQuestions = gameData[subject][levelNum].questions;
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

        if (!user.subjectLevel) {
            user.subjectLevel = {
                programming: 0,
                math: 0,
                science: 0,
                business: 0
            };
        }
        
        const currentLevel = user.subjectLevel[subject] || 0;
        const newLevel = levelNum;
        let leveledUp = false;

        if (newLevel > currentLevel) {
            user.subjectLevel[subject] = newLevel;
                        
            leveledUp = true;
            
            user.markModified('subjectLevel');
            await user.save();
        }

        // Passing unlocks the next level, so tell the page which one it is (null after the last level).
        const nextLevel = gameData[subject][levelNum + 1] ? levelNum + 1 : null;

        res.json({
            success: true,
            leveledUp: leveledUp,
            newLevel: user.subjectLevel[subject],
            serverScore: serverScore,
            nextLevel: nextLevel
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