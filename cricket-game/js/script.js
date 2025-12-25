const state = {
    currentInnings: 1,
    battingTeam: 'USER', // 'USER' or 'AI'
    target: null,
    score: 0,
    wickets: 0,
    balls: 0, // 0 to 6
    history: [], // For logs
    userWonToss: false,
    gameActive: false,
    ballInPlay: false,
    selectedBowl: { length: null, speed: null }
};

const UI = {
    item: (id) => document.getElementById(id),
    screens: {
        start: document.getElementById('start-screen'),
        toss: document.getElementById('toss-screen'),
        result: document.getElementById('result-screen'),
        game: document.getElementById('field')
    },
    controls: {
        batting: document.getElementById('batting-controls'),
        bowling: document.getElementById('bowling-controls')
    },
    hud: {
        scoreboard: document.getElementById('scoreboard'),
        score: document.getElementById('score-display'),
        status: document.getElementById('status-msg'),
        overs: document.getElementById('overs-display')
    },
    elements: {
        ball: document.getElementById('ball'),
        bat: document.getElementById('bat'),
        feedback: document.getElementById('feedback-text')
    }
};

// --- INITIALIZATION ---
UI.item('start-btn').addEventListener('click', startToss);
UI.item('rules-btn').addEventListener('click', () => UI.item('rules-modal').classList.remove('hidden'));
UI.item('close-rules').addEventListener('click', () => UI.item('rules-modal').classList.add('hidden'));

// Batting Listener
UI.item('hit-btn').onclick = () => userBatSwing();
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && state.gameActive && state.battingTeam === 'USER' && state.ballInPlay) {
        userBatSwing();
    }
});

// Bowling Selection
document.querySelectorAll('.bowl-opt').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const type = e.target.dataset.length ? 'length' : 'speed';
        const val = e.target.dataset.length || e.target.dataset.speed;
        
        // Visual toggle
        e.target.parentElement.querySelectorAll('.bowl-opt').forEach(b => b.classList.remove('selected'));
        e.target.classList.add('selected');

        state.selectedBowl[type] = val;
        checkBowlReady();
    });
});

UI.item('bowl-btn').addEventListener('click', userBowlDelivery);

function checkBowlReady() {
    if (state.selectedBowl.length && state.selectedBowl.speed) {
        UI.item('bowl-btn').removeAttribute('disabled');
    }
}

// --- GAME FLOW ---

function startToss() {
    UI.screens.start.classList.add('hidden');
    UI.screens.toss.classList.remove('hidden');
    
    // Animate Coin
    const coin = UI.item('coin');
    coin.classList.add('flipping');
    
    setTimeout(() => {
        coin.classList.remove('flipping');
        const win = Math.random() > 0.5;
        state.userWonToss = win;
        
        if (win) {
            UI.item('toss-buttons').classList.remove('hidden');
            coin.innerText = "YOU WON";
        } else {
            coin.innerText = "AI WON";
            // AI Chooses
            const aiBats = Math.random() > 0.5;
            setTimeout(() => startGame(!aiBats), 1500);
            UI.item('toss-result-msg').innerText = aiBats ? "AI chose to BAT" : "AI chose to BOWL";
            UI.item('toss-result-msg').classList.remove('hidden');
        }
    }, 1500);
}

function startGame(userBattingFirst) {
    state.currentInnings = 1;
    state.score = 0;
    state.wickets = 0;
    state.balls = 0;
    state.target = null;
    state.battingTeam = userBattingFirst ? 'USER' : 'AI';
    state.gameActive = true;
    
    // UI Reset
    UI.screens.toss.classList.add('hidden');
    UI.hud.scoreboard.classList.remove('hidden');
    UI.item('score-display').innerText = "0/0";
    UI.item('overs-display').innerText = "0.0";
    UI.item('batting-team-name').innerText = userBattingFirst ? "YOU" : "AI";
    UI.item('status-msg').innerText = "1st Innings";

    setupInnings();
}

function setupInnings() {
    if (state.battingTeam === 'USER') {
        UI.controls.batting.classList.remove('hidden');
        UI.controls.bowling.classList.add('hidden');
        waitForBowler();
    } else {
        UI.controls.batting.classList.add('hidden');
        UI.controls.bowling.classList.remove('hidden');
        resetBowlControls();
    }
}

function resetBowlControls() {
    state.selectedBowl = { length: null, speed: null };
    document.querySelectorAll('.bowl-opt').forEach(b => b.classList.remove('selected'));
    UI.item('bowl-btn').setAttribute('disabled', 'true');
}

// --- BATTING MECHANIC (USER) ---

function waitForBowler() {
    if (!state.gameActive) return;
    UI.item('feedback-text').innerText = "Ready...";
    UI.elements.ball.classList.add('hid');
    
    // Random delay before delivery
    setTimeout(() => {
        deliverBall();
    }, 1000 + Math.random() * 1000); // 1-2s delay
}

let ballAnim;
let deliveryStartTime;

function deliverBall() {
    state.ballInPlay = true;
    UI.elements.ball.classList.remove('hid');
    UI.elements.ball.style.top = '10%'; // Start pos
    UI.elements.ball.style.transform = 'translate(-50%, 0) scale(0.5)';
    
    // Animation Params based on "AI Bowler"
    const speed = 1500; // ms to reach crease
    deliveryStartTime = Date.now();
    
    UI.elements.ball.dataset.speed = speed;
    
    // Move ball
    UI.elements.ball.style.transition = `top ${speed}ms linear, transform ${speed}ms linear`;
    
    // Trigger Reflow
    void UI.elements.ball.offsetWidth; 
    
    UI.elements.ball.style.top = '90%'; // Just past crease
    UI.elements.ball.style.transform = 'translate(-50%, 0) scale(1.5)';
    
    // Auto-miss if no hit
    ballAnim = setTimeout(() => {
        if (state.ballInPlay) {
            handleBallResult('miss');
        }
    }, speed);
}

function userBatSwing() {
    if (!state.ballInPlay) return;
    state.ballInPlay = false; // Prevent double hits
    
    UI.elements.bat.classList.add('swing');
    setTimeout(() => UI.elements.bat.classList.remove('swing'), 400); // Reset animation class

    // Calculate Timing
    const hitTime = Date.now();
    const duration = hitTime - deliveryStartTime;
    const totalTime = parseInt(UI.elements.ball.dataset.speed);
    
    // "Perfect" is around 85-90% of travel time (hitting near crease)
    // 1500ms * 0.85 = 1275ms
    const ratio = duration / totalTime;
    
    let outcome = 'miss';
    
    if (ratio >= 0.80 && ratio <= 0.92) {
        outcome = Math.random() > 0.7 ? '6' : '4'; // Perfect timing
    } else if (ratio > 0.70 && ratio < 0.80) {
        outcome = '2'; // Early
    } else if (ratio > 0.92 && ratio < 0.98) {
        outcome = '1'; // Late
    } else if (ratio < 0.6) {
        outcome = 'miss'; // Too early
    } else {
        outcome = 'out'; // Very late or messy
    }
    
    handleBallResult(outcome);
}

// --- BOWLING MECHANIC (USER) ---

function userBowlDelivery() {
    UI.controls.bowling.classList.add('hidden'); // Hide during action
    
    // Animate Ball
    UI.elements.ball.classList.remove('hid');
    UI.elements.ball.style.top = '10%';
    UI.elements.ball.style.transition = 'none';
    
    // Calculate Speed based on selection
    let speedMs = state.selectedBowl.speed === 'fast' ? 1000 : 1800;
    
    // Trigger Move
    setTimeout(() => {
        UI.elements.ball.style.transition = `top ${speedMs}ms linear, transform ${speedMs}ms linear`;
        UI.elements.ball.style.top = '90%';
        UI.elements.ball.style.transform = 'translate(-50%, 0) scale(1.5)';
    }, 50);

    // AI Reaction Calculation
    // AI is good against "Good" length, weak against mixed. 
    // Simplified logic: Randomize slightly based on User's choice.
    
    setTimeout(() => {
        // AI Swings Bat
        UI.elements.bat.classList.add('swing');
        setTimeout(() => UI.elements.bat.classList.remove('swing'), 400);

        let outcome = '0';
        const r = Math.random();
        
        // Difficulty Logic
        if (state.selectedBowl.length === 'good' && r > 0.4) outcome = '4';
        else if (state.selectedBowl.speed === 'slow' && r > 0.6) outcome = '6';
        else if (r < 0.2) outcome = 'out';
        else if (r < 0.5) outcome = '1';
        else outcome = '0'; // Dot ball

        handleBallResult(outcome);

    }, speedMs * 0.85); // AI hits at 85% mark
}


// --- RESULT HANDLING ---

function handleBallResult(outcome) {
    clearTimeout(ballAnim);
    UI.elements.ball.style.top = window.getComputedStyle(UI.elements.ball).top; // Stop ball
    
    let text = "";
    let runs = 0;
    let wicket = false;
    
    if (outcome === '6') { text = "SIX!!"; runs = 6; }
    else if (outcome === '4') { text = "FOUR!"; runs = 4; }
    else if (outcome === '2') { text = "2 Runs"; runs = 2; }
    else if (outcome === '1') { text = "1 Run"; runs = 1; }
    else if (outcome === 'out') { text = "OUT!"; wicket = true; }
    else { text = "Miss"; runs = 0; }
    
    showFeedback(text);
    
    // Update State
    state.balls++;
    state.score += runs;
    if (wicket) state.wickets++;
    
    updateScoreboard();
    
    // Check Over/Game End
    setTimeout(() => {
        checkGameStatus();
    }, 2000);
}

function showFeedback(txt) {
    const el = UI.elements.feedback;
    el.innerText = txt;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 1500);
}

function updateScoreboard() {
    UI.hud.score.innerText = `${state.score}/${state.wickets}`;
    const overs = Math.floor(state.balls / 6) + "." + (state.balls % 6);
    UI.hud.overs.innerText = overs;
    
    // Chase Logic Update
    if (state.currentInnings === 2) {
        const needed = state.target - state.score;
        if (needed <= 0) {
            // Won immediately
            // Handled in checkGameStatus
        } else {
            UI.item('status-msg').innerText = `Need ${needed} to win`;
        }
    }
}

function checkGameStatus() {
    // 1. Check Win Condition (Chasing)
    if (state.currentInnings === 2) {
        if (state.score > state.target) {
            endMatch(true); // Batting team wins
            return;
        }
        if (state.balls >= 6 || state.wickets >= 2) { // 2 wickets limit for short game
            if (state.score > state.target) endMatch(true);
            else if (state.score === state.target) endMatch('draw');
            else endMatch(false); // Batting team lost
            return;
        }
    }
    
    // 2. Check Innings End
    if ((state.balls >= 6 || state.wickets >= 2) && state.currentInnings === 1) {
        switchInnings();
        return;
    }
    
    // 3. Continue Over
    if (state.battingTeam === 'USER') {
        waitForBowler();
    } else {
        UI.controls.bowling.classList.remove('hidden');
        resetBowlControls();
    }
}

function switchInnings() {
    state.currentInnings = 2;
    state.target = state.score;
    state.previousScore = state.score; // Store 1st innings score
    
    alert(`Innings Break! Target is ${state.target + 1}`);
    
    // Reset Stats
    state.score = 0;
    state.wickets = 0;
    state.balls = 0;
    
    // Switch sides
    state.battingTeam = state.battingTeam === 'USER' ? 'AI' : 'USER';
    UI.item('batting-team-name').innerText = state.battingTeam === 'USER' ? "YOU" : "AI";
    UI.item('target-score').innerText = state.target + 1;
    
    updateScoreboard();
    setupInnings();
}

function endMatch(battingTeamWon) {
    state.gameActive = false;
    UI.hud.scoreboard.classList.add('hidden');
    UI.screens.result.classList.remove('hidden');
    
    let msg = "";
    
    // Determine who was batting last to set message correctly
    const userBattedLast = state.battingTeam === 'USER';
    
    if (battingTeamWon === 'draw') {
        msg = "IT'S A DRAW!";
    } else if (battingTeamWon) {
        // Current batting team won
        msg = userBattedLast ? "YOU WON!" : "AI WON!";
    } else {
        // Current batting team lost
        msg = userBattedLast ? "YOU LOST!" : "YOU WON!";
    }
    
    UI.item('match-result').innerText = msg;
    
    // Show stats
    UI.item('final-my-score').innerText = userBattedLast ? `${state.score}/${state.wickets}` : `${state.previousScore}`; // Simplified
    // Note: A real scoreboard needs better tracking of both innings scores.
    // Hack for demo: Just showing the result message is key.
}
