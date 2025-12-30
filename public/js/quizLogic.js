const params = new URLSearchParams(window.location.search);
const subject = params.get('subject') || 'programming';
const level = params.get('level') || '1';

const introScene = document.getElementById('intro-scene');
const gameScene = document.getElementById('game-scene');
const resultScene = document.getElementById('result-scene');

let currentQuestions = [];
let currentIndex = 0;
let userAnswers = []; 

async function init() {
    console.log(`Fetching data for Subject: ${subject}, Level: ${level}`);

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
        startBtn.style.display = 'inline-block';
        startBtn.onclick = startQuiz;
        
        showScene('intro');

    } catch (err) {
        console.error(err);
        
        showScene('intro');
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
    });

    document.getElementById('next-btn').style.display = 'none';
}

function checkAnswer(selectedIndex, clickedBtn) {
    userAnswers[currentIndex] = selectedIndex;

    const allBtns = document.querySelectorAll('#options-container button');
    allBtns.forEach(btn => {
        btn.disabled = true; 
        btn.style.backgroundColor = 'hsl(0, 0%, 88%)';
    });

    clickedBtn.style.opacity = "1";
    clickedBtn.style.backgroundColor = 'hsl(204, 70%, 53%)';
    clickedBtn.style.color = 'white';
    clickedBtn.style.border = '2px solid hsl(204, 64%, 44%)';

    const nextBtn = document.getElementById('next-btn');
    nextBtn.style.display = 'inline-block';
    nextBtn.onclick = nextQuestion;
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
    document.getElementById('final-score').textContent = "?"; 
    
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
            document.getElementById('final-score').textContent = `${data.serverScore}/${userAnswers.length}`;

            if (data.leveledUp) {
                finalResult.textContent = "Level Complete!🆙";
                msg.textContent = `Outstanding! +5 XP gained. You are now Level ${data.newLevel}.`;
                document.getElementById('result-card').classList.remove("game-fail");
            } else if (data.serverScore / userAnswers.length >= 0.5) {
                finalResult.textContent = "Passed";
                msg.textContent = "Good practice. Rank maintained.";
                document.getElementById('result-card').classList.remove("game-fail");
            } else {
                finalResult.textContent = "MISSION FAILED";
                msg.textContent = data.message; 
                document.getElementById('result-card').classList.add("game-fail");
            }
        } else {
            msg.textContent = "Error: " + data.message;
        }

    } catch (err) {
        console.error("Save Error:", err);
        document.getElementById('final-result').textContent = "CONNECTION ERROR";
        document.getElementById('result-message').textContent = "Could not save progress. Please check your internet connection.";
    }
}

init();