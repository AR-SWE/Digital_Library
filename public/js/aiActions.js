document.addEventListener('DOMContentLoaded', () => {
    const MODEL_URL = window.location.origin + "/ai_models/";
    const TOTAL_QUESTIONS = 4;
    let recognizer;         
    let campaign = [];       
    let currentQuestion = 0;  
    let userAnswers = [];    
    let isListening = false; 

    const ui = {
        intro: { scene: document.getElementById('intro-scene'), btn: document.getElementById('start-btn'), loader: document.querySelector('.loading-animation') },
        game: { scene: document.getElementById('game-scene'), qInfo: document.querySelector('.quiz-info'), text: document.getElementById('question-text'), status: document.getElementById('status-text'), cards: document.querySelectorAll('.choice-card') },
        result: { scene: document.getElementById('result-scene'), header: document.getElementById('result-status'), score: document.querySelector('.score-display'), msg: document.getElementById('score-confirm') }
    };

    async function init() {
        try {
            recognizer = speechCommands.create("BROWSER_FFT", undefined, MODEL_URL + "model.json", MODEL_URL + "metadata.json"); /* (backend, vocabulary, checkpointURL, metadataURL)*/
            await recognizer.ensureModelLoaded();
            
            document.getElementById('status-header').textContent = "Ready To Go";
            // Tell the player up front that this quiz is answered by voice, and which words count.
            document.getElementById('status-desc').innerHTML =
                "Listen to each question, then say <strong>Programming</strong>, <strong>Math</strong>, " +
                "<strong>Science</strong> or <strong>Business</strong> out loud to answer.<br>Press Start and allow the microphone.";
            ui.intro.btn.textContent = "Start Quiz";
            ui.intro.btn.disabled = false;
            ui.intro.loader.style.display = 'none';
        } catch (e) {
            console.error(e);
            document.getElementById('status-header').textContent = "Couldn't Load The Quiz";
            document.getElementById('status-desc').textContent = "The voice model didn't load. Check your internet connection and refresh the page.";
            ui.intro.btn.textContent = "Unavailable";
            ui.intro.loader.style.display = 'none';
        }
    }

    // A Retry button shown under the status text when something goes wrong mid-quiz.
    const retryBtn = document.createElement('button');
    retryBtn.className = 'retry-btn';
    retryBtn.textContent = 'Retry';
    retryBtn.style.display = 'none';
    document.getElementById('listening-status').appendChild(retryBtn);

    function showError(message, retryAction) {
        ui.game.status.textContent = message;
        ui.game.status.style.color = "hsl(0, 100%, 65%)";
        retryBtn.onclick = () => { retryBtn.style.display = 'none'; retryAction(); };
        retryBtn.style.display = 'block';
    }

    // Turns the browser's microphone errors into something the user can act on.
    function micErrorMessage(err) {
        switch (err && err.name) {
            case 'NotAllowedError':
            case 'SecurityError':
                return "Microphone blocked. Allow mic access from the icon in your browser's address bar, then press Retry.";
            case 'NotFoundError':
            case 'OverconstrainedError':
                return "No microphone found. Connect one, then press Retry.";
            case 'NotReadableError':
                return "Your microphone is being used by another app. Close it, then press Retry.";
            default:
                return "Couldn't start the microphone. Press Retry to try again.";
        }
    }

    ui.intro.btn.onclick = () => {
        ui.intro.scene.style.display = 'none';
        ui.game.scene.style.display = 'grid'; 
        startCampaign();
    };

    async function startCampaign() {
        try {
            ui.game.text.textContent = "Loading Data...";
            ui.game.status.textContent = "Initializing Audio";
            ui.game.status.style.color = "";

            const res = await fetch('/ai/questions');
            if (!res.ok) throw new Error(`Questions request failed with status ${res.status}`);
            const data = await res.json();

            if (!Array.isArray(data) || data.length < TOTAL_QUESTIONS) throw new Error("Not enough questions received");

            campaign = data.map((q, i) => ({ ...q, level: i + 1 }));

            currentQuestion = 0;
            userAnswers = [];
            loadQuestion();
        } catch (err) {
            console.error(err);
            ui.game.text.textContent = "Couldn't load the questions.";
            showError("Check your internet connection, then press Retry.", startCampaign);
        }
    }

    function loadQuestion() {
        if (currentQuestion >= TOTAL_QUESTIONS) return finishGame();

        const q = campaign[currentQuestion];

        ui.game.qInfo.innerHTML = `Question <span id="q-number">${q.level}</span>/${TOTAL_QUESTIONS}`;
        ui.game.text.textContent = q.text;
        ui.game.cards.forEach(c => c.classList.remove('selected', 'dimmed'));

        startListening();
    }

    async function startListening() {
        ui.game.status.textContent = "Listening...";
        ui.game.status.style.color = "lightgreen";
        isListening = true;

        try {
            // listen() asks for the microphone; it fails if the user blocks it or there is no mic.
            await recognizer.listen(result => {
                if (!isListening) return;
                const scores = result.scores;
                const idx = scores.indexOf(Math.max(...scores));
                const word = recognizer.wordLabels()[idx];

                if (word !== "Background Noise" && scores[idx] > 0.80) handleChoice(word);
            }, { probabilityThreshold: 0.80, overlapFactor: 0.5 });
        } catch (err) {
            console.error(err);
            isListening = false;
            showError(micErrorMessage(err), startListening);
        }
    }

    function handleChoice(word) {
        isListening = false;
        recognizer.stopListening();
        ui.game.status.textContent = `Detected: ${word}`;

        ui.game.cards.forEach(c => c.classList.add(c.dataset.value === word ? 'selected' : 'dimmed'));

        userAnswers.push({ 
            id: campaign[currentQuestion].id,
            userSaid: word 
        });
        
        setTimeout(() => { currentQuestion++; loadQuestion(); }, 1500);
    }

    async function finishGame() {
        ui.game.scene.style.display = 'none';
        ui.result.scene.style.display = 'grid'; 
        ui.result.header.textContent = "Calculating..."; 

        try {
            const res = await fetch('/ai/validate', {
                method: 'POST', 
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ answers: userAnswers })
            });
            if (!res.ok) throw new Error(`Grading failed with status ${res.status}`);
            const data = await res.json();

            const passed = data.passed;
            ui.result.score.innerHTML = `<span id="final-score">${data.score}</span>/${TOTAL_QUESTIONS}`;
            ui.result.header.textContent = passed ? "MISSION ACCOMPLISHED" : "MISSION FAILED";
            ui.result.header.style.color = passed ? "hsl(120, 100%, 50%)" : "hsl(0, 100%, 50%)";
            ui.result.msg.innerHTML = passed 
                ? `Congrats! You passed \n<span id="xp-status">+${data.xp} Bonus XP</span>` 
                : `Score: ${data.score}. Try Again!.`;
                
        } catch (err) {
            console.error(err);
            ui.result.header.textContent = "RESULTS UNAVAILABLE";
            ui.result.header.style.color = "hsl(0, 100%, 50%)";
            ui.result.msg.textContent = "We couldn't reach the server to grade your answers. Please try again.";
        }
    }

    init();
});