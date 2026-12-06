async function loadGamificationStats() {
    try {
        const res = await fetch('/learning/stats');
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        const data = await res.json();

        const pfp = document.getElementById('nav-pfp');
        const welcome = document.getElementById('welcome-msg');
        if (pfp && data.picture) pfp.src = data.picture;
        // No XP and no levels yet means this is a first visit, so "Welcome Back" would be wrong.
        const isNewPlayer = !data.xp && Object.values(data.subjectLevel || {}).every(level => !level);
        if (welcome) welcome.textContent = `${isNewPlayer ? 'Welcome' : 'Welcome Back'}, ${data.username}!`;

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

            // Level 1 is always open; each later level opens after passing the one before it.
            links.forEach(link => {
                const btnLevel = parseInt(link.getAttribute('data-level'));
                const isLocked = btnLevel > userLevel + 1;
                const isNext = btnLevel === userLevel + 1;

                link.classList.toggle('locked', isLocked);
                link.classList.toggle('next-level', isNext);

                if (isLocked) {
                    link.textContent = `🔒 Level ${btnLevel}`;
                    link.title = `Pass Level ${btnLevel - 1} to unlock`;
                    link.setAttribute('aria-disabled', 'true');
                } else {
                    link.textContent = isNext ? `Level ${btnLevel} · Up next` : `Level ${btnLevel}`;
                    link.removeAttribute('title');
                    link.removeAttribute('aria-disabled');
                }
            });
        }

    } catch (err) {
        console.error("Failed to load stats:", err);
    }
}

// Locked levels can be hovered (to show the hint) but not opened.
document.addEventListener('click', event => {
    const link = event.target.closest('.game-card a.locked');
    if (link) event.preventDefault();
});

loadGamificationStats();