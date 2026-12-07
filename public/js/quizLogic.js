const params = new URLSearchParams(window.location.search);
const subject = params.get('subject') || 'programming';
const level = params.get('level') || '1';

const introScene = document.getElementById('intro-scene');
const gameScene = document.getElementById('game-scene');
const resultScene = document.getElementById('result-scene');

let currentQuestions = [];
let currentIndex = 0;
let userAnswers = [];

const DOTS_LOADER = '<span class="dots-loader" role="status" aria-label="Loading score"><span></span><span></span><span></span></span>';

async function init() {

    try {
        const response = await fetch(`/quest/data?subject=${subject}&level=${level}`);
        
        if (!response.ok) {
            throw new Error("Level Locked or Missing");
        }

        const data = await response.json();

        document.getElementById('intro-title').textContent = data.mission.title;
        document.getElementById('intro-text').textContent = data.mission.briefing;

        currentQuestions = data.questions;

        const startBtn = document.getElementById('start-btn');
        startBtn.disabled = false;
        startBtn.onclick = startQuiz;

        finishIntroLoading();

    } catch (err) {
        console.error(err);

        finishIntroLoading();
        const title = document.getElementById('intro-title');
        const text = document.getElementById('intro-text');
        const startBtn = document.getElementById('start-btn');

        title.textContent = "⚠️ MISSION NOT LOADING";
        title.style.color = "darkred";

        text.textContent = "Error: Unable to load mission data. Security clearance denied or level missing.";
        text.style.fontWeight = "bold";
        
        startBtn.style.display = 'none';
    }
}

// The intro is visible from the first paint as a skeleton; this swaps in the real text.
function finishIntroLoading() {
    introScene.querySelector('.explanation-container').setAttribute('aria-busy', 'false');
    introScene.querySelectorAll('.skeleton').forEach(el => {
        el.classList.remove('skeleton');
        el.classList.add('fade-in');
    });
}

function showScene(sceneName) {
    introScene.style.display = 'none';
    gameScene.style.display = 'none';
    resultScene.style.display = 'none';

    if (sceneName === 'intro') introScene.style.display = 'grid'; 
    if (sceneName === 'game') gameScene.style.display = 'grid';
    if (sceneName === 'result') resultScene.style.display = 'grid';
}

function startQuiz() {
    currentIndex = 0;
    userAnswers = []; 
    document.getElementById('level-indicator').textContent = `${subject.toUpperCase()} - LEVEL ${level}`;
    showScene('game');
    loadQuestion();
}

function loadQuestion() {
    const qData = currentQuestions[currentIndex];
    
    document.getElementById('question-text').textContent = qData.question;
    document.getElementById('q-number').textContent = currentIndex + 1;
    
    const container = document.getElementById('options-container');
    container.innerHTML = ''; 

    qData.options.forEach((opt, index) => {
        const btn = document.createElement('button');
        btn.textContent = opt;
        btn.className = 'option-btn';
        btn.onclick = () => checkAnswer(index, btn);
        container.appendChild(btn);

        if (userAnswers[currentIndex] === index) highlightChoice(btn);
    });

    const isLast = currentIndex === currentQuestions.length - 1;
    const nextBtn = document.getElementById('next-btn');
    nextBtn.textContent = isLast ? 'Finish' : 'Next Step';
    nextBtn.onclick = nextQuestion;
    nextBtn.style.display = userAnswers[currentIndex] === undefined ? 'none' : 'inline-block';

    const backBtn = document.getElementById('back-btn');
    backBtn.onclick = previousQuestion;
    backBtn.style.display = currentIndex > 0 ? 'inline-block' : 'none';
}

function checkAnswer(selectedIndex, clickedBtn) {
    userAnswers[currentIndex] = selectedIndex;
    highlightChoice(clickedBtn);
    document.getElementById('next-btn').style.display = 'inline-block';
}

function highlightChoice(chosenBtn) {
    document.querySelectorAll('#options-container button').forEach(btn => {
        btn.style.cssText = btn === chosenBtn
            ? 'background-color: hsl(204, 70%, 53%); color: white; border: 2px solid hsl(204, 64%, 44%);'
            : '';
    });
}

function previousQuestion() {
    if (currentIndex === 0) return;
    currentIndex--;
    loadQuestion();
}

function nextQuestion() {
    currentIndex++;
    if (currentIndex < currentQuestions.length) {
        loadQuestion();
    } else {
        finishQuiz();
    }
}

async function finishQuiz() {
    showScene('result');
    const msg = document.getElementById('result-message');
    const finalResult = document.getElementById('final-result');
    
    finalResult.textContent = "Processing...";
    msg.textContent = "Checking Final Score...";
    document.getElementById('final-score').innerHTML = DOTS_LOADER;

    await saveProgress();
}

async function saveProgress() {
    try {
        const response = await fetch('/quest/complete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                subject: subject,
                level: level,
                userAnswers: userAnswers 
            })
        });

        const data = await response.json();
        const msg = document.getElementById('result-message');
        const finalResult = document.getElementById('final-result');

        if (data.success) {
            const finalScore = document.getElementById('final-score');
            finalScore.textContent = `${data.serverScore}/${userAnswers.length}`;
            finalScore.classList.add('fade-in');
            const passed = data.serverScore / userAnswers.length >= 0.5;

            if (data.leveledUp) {
                finalResult.textContent = "Level Complete!🆙";
                msg.textContent = `Outstanding! +5 XP gained. You are now Level ${data.newLevel}.`;
                document.getElementById('result-card').classList.remove("game-fail");
            } else if (passed) {
                finalResult.textContent = "Passed";
                msg.textContent = "Good practice. Rank maintained.";
                document.getElementById('result-card').classList.remove("game-fail");
            } else {
                finalResult.textContent = "MISSION FAILED";
                msg.textContent = data.message; 
                document.getElementById('result-card').classList.add("game-fail");
            }

            if (passed && data.nextLevel) {
                const nextLevelBtn = document.getElementById('next-level-btn');
                nextLevelBtn.href = `/quest?subject=${encodeURIComponent(subject)}&level=${data.nextLevel}`;
                nextLevelBtn.style.display = 'inline-block';
            } else if (passed) {
                const subjectName = subject.charAt(0).toUpperCase() + subject.slice(1);
                msg.textContent += `\nYou've finished every level in ${subjectName}!`;
            }
        } else {
            document.getElementById('score-line').hidden = true;
            msg.textContent = "Error: " + data.message;
        }

    } catch (err) {
        console.error("Save Error:", err);
        document.getElementById('score-line').hidden = true;
        document.getElementById('final-result').textContent = "CONNECTION ERROR";
        document.getElementById('result-message').textContent = "Could not save progress. Please check your internet connection.";
    }
}

init();