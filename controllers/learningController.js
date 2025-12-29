const getStats = async (req, res) => {
    try {
        const user = req.user;

        if (!user) {
            return res.status(401).json({ message: "Not authenticated" });
        }

        res.json({
            username: user.username,
            picture: user.picture,
            level: user.level,
            xp: user.xp,
            streak: user.streak,
            achievementCount: user.achievements.length,
            subjectLevel: user.subjectLevel
        });

    } catch (err) {
        console.error("Stats Error:", err);
        res.status(500).json({ message: "Server Error" });
    }
};

module.exports = {
    getStats
};