const params = new URLSearchParams(window.location.search);
const subject = params.get('subject') || 'programming';
const level = params.get('level') || '1';

const introScene = document.getElementById('intro-scene');
const gameScene = document.getElementById('game-scene');
const resultScene = document.getElementById('result-scene');

let currentQuestions = [];
let currentIndex = 0;
let score = 0;

function init() {
    if (typeof gameData === 'undefined') {
        alert("Error: Data file missing!");
        return;
    }

    if (!gameData[subject] || !gameData[subject][level]) {
        alert("Level not found! Redirecting...");
        window.location.href = "learning.html";
        return;
    }

    const levelData = gameData[subject][level];
    
    document.getElementById('intro-title').innerText = levelData.mission.title;
    document.getElementById('intro-text').innerText = levelData.mission.briefing;
    
    document.getElementById('start-btn').onclick = startQuiz;

    showScene('intro');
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
    score = 0;
    currentIndex = 0;
    
    currentQuestions = gameData[subject][level].questions;
    
    document.getElementById('level-indicator').innerText = `${subject.toUpperCase()} - LEVEL ${level}`;
    
    showScene('game');
    loadQuestion();
}

function loadQuestion() {
    const qData = currentQuestions[currentIndex];
    
    document.getElementById('question-text').innerText = qData.question;
    document.getElementById('q-number').innerText = currentIndex + 1;
    
    const container = document.getElementById('options-container');
    container.innerHTML = ''; 

    qData.options.forEach((opt, index) => {
        const btn = document.createElement('button');
        btn.innerText = opt;
        btn.className = 'option-btn';
        
        btn.onclick = () => checkAnswer(index, btn);
        
        container.appendChild(btn);
    });

    document.getElementById('next-btn').style.display = 'none';
}

function checkAnswer(selectedIndex, clickedBtn) {
    const correctIndex = currentQuestions[currentIndex].correct;
    const allBtns = document.querySelectorAll('#options-container button');

    allBtns.forEach(btn => btn.disabled = true);

    if (selectedIndex === correctIndex) {
        clickedBtn.style.backgroundColor = 'hsl(138, 76%, 80%)'; 
        clickedBtn.style.border = '2px solid green';
        score++;
    } else {
        clickedBtn.style.backgroundColor = 'hsl(0, 76%, 80%)'; 
        clickedBtn.style.border = '2px solid red';
        
        allBtns[correctIndex].style.backgroundColor = 'hsl(138, 76%, 80%)';
    }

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

function finishQuiz() {
    showScene('result');

    document.getElementById('final-score').innerText = score;
    
    const msg = document.getElementById('result-message');
    const finalResult = document.getElementById('final-result');
    const resultCard = document.getElementById('result-card');
    const total = currentQuestions.length;
    
    if (score === total) {
        msg.innerText = "On To The Next challenge! 🏆";
    } else if (score >= total / 2) {
        msg.innerText = "Mission Accomplished. Good work. 🌟";
    } else {
        finalResult.innerText = "You Failed Try Again!";
        resultCard.classList.add("game-fail");
        msg.innerText = "Mission Failed. Review the intel and try again!";
    }
}

init();