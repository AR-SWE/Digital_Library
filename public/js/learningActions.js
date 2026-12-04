async function loadGamificationStats() {
    try {
        const res = await fetch('/learning/stats');
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        const data = await res.json();

        const pfp = document.getElementById('nav-pfp');
        const welcome = document.getElementById('welcome-msg');
        if (pfp && data.picture) pfp.src = data.picture;
        if (welcome) welcome.textContent = `Welcome Back, ${data.username}!`;

        document.getElementById('stat-level').textContent = `👑${data.level}`;
        document.getElementById('stat-xp').textContent = `🎽${data.xp}`;
        document.getElementById('stat-streak').textContent = `🔥${data.streak}`;
        document.getElementById('stat-achievements').textContent = `🏆${data.achievementCount}`;

        
        const userSubjects = data.subjectLevel || {};

        const subjectMap = {
            'programming-gamified': 'programming',
            'math-gamified': 'math',
            'science-gamified': 'science',
            'business-gamified': 'business'
        };

        for (const [cardId, subjectKey] of Object.entries(subjectMap)) {
            
            const userLevel = userSubjects[subjectKey] || 0;
            
            const levelText = document.getElementById(`lvl-${subjectKey}`);
            if (levelText) levelText.textContent = `Level: ${userLevel}`;

            const card = document.getElementById(cardId);
            if (!card) continue;

            const links = card.querySelectorAll('a[data-level]');

            // "Continue Learning" opens the next level directly instead of scrolling to the level list.
            const continueLink = document.querySelector(`.learning-card a[href="#${cardId}"]`);
            if (continueLink) {
                const maxLevel = Math.max(...[...links].map(link => parseInt(link.getAttribute('data-level'))));
                const nextLevel = Math.min(userLevel + 1, maxLevel);

                continueLink.href = `/quest?subject=${subjectKey}&level=${nextLevel}`;
                if (userLevel === 0) continueLink.textContent = 'Start Learning';
                else if (userLevel >= maxLevel) continueLink.textContent = `Replay Level ${maxLevel}`;
                else continueLink.textContent = `Continue: Level ${nextLevel}`;
            }

            links.forEach(link => {
                const btnLevel = parseInt(link.getAttribute('data-level'));
                
                link.classList.remove('locked');

                if (userLevel === 0) {
                    if (btnLevel > 0) {
                        link.classList.add('locked');
                    }
                } else {
                    if (btnLevel > userLevel + 1) {
                        link.classList.add('locked');
                    }
                }
            });
        }

    } catch (err) {
        console.error("Failed to load stats:", err);
    }
}

loadGamificationStats();