'use strict';
const names = ['Fox', 'Wolf', 'Bobcat', 'Black Bear', 'Great Horned Owl', 'Barn Owl', 'Red Squirrel', 'Elk', 'Moose', 'Red Deer', 'Snowy Owl', 'Raccoon'];
const board = document.getElementById('board');
const status = document.getElementById('status');
const timer = document.getElementById('timer');
const start = document.getElementById('start');
const key = 'hw4-memory-scores-v7';
let deck = [], cards = [], selected = [], matched = new Set();
let phase = 'idle', count = 0, limit = 0, score = 0, overtime = 0, began = 0, previewEnd = 0;
let ticker, pending, audio;
let previewSeconds = 3;
let scores = [];
try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(saved)) scores = saved.filter(s => s && typeof s.name === 'string' && Number.isFinite(s.score)).slice(0, 5);
} catch (_) {
    document.getElementById('storage-status').textContent = 'Saved scores could not be loaded.';
}
function renderLeaderboard() {
    const list = document.getElementById('leaderboard');
    list.replaceChildren();
    scores.forEach(entry => {
        const item = document.createElement('li');
        item.textContent = `${entry.name} — ${entry.score} pts`;
        list.append(item);
    });
    if (!scores.length) {
        const item = document.createElement('li');
        item.textContent = 'No scores yet';
        list.append(item);
    }
}
renderLeaderboard();
function saveScore() {
    if (scores.length === 5 && score <= scores[4].score) return;
    const name = (window.prompt('Top five score! Enter your name:') || '').trim().slice(0, 40) || 'Guest';
    scores.push({ name, score });
    // Keep earlier entries first when scores tie.
    scores.sort((a, b) => b.score - a.score);
    scores = scores.slice(0, 5);
    try {
        localStorage.setItem(key, JSON.stringify(scores));
    } catch (_) {
        document.getElementById('storage-status').textContent = 'Scores could not be saved permanently in this browser.';
    }
    renderLeaderboard();
}
function shuffle(values) {
    for (let i = values.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [values[i], values[j]] = [values[j], values[i]];
    }
    return values;
}
function pulse(gain, start, peak, end) {
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
}
function chirp(time, startFreq, endFreq, peak = 0.035, dur = 0.14) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + dur);
    osc.connect(gain).connect(audio.destination);
    pulse(gain, time, peak, time + dur);
    osc.start(time);
    osc.stop(time + dur);
}
function forestThunk(time, startFreq, endFreq, peak = 0.045, dur = 0.16) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + dur);
    osc.connect(gain).connect(audio.destination);
    pulse(gain, time, peak, time + dur);
    osc.start(time);
    osc.stop(time + dur);
}
function playCue(kind) {
    if (!document.getElementById('sound').checked) return;
    try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        audio ||= new Audio();
        audio.resume().catch(() => {});
        const t = audio.currentTime;
        if (kind === 'start') {
            chirp(t, 900, 1450, 0.03, 0.12);
            chirp(t + 0.14, 1000, 1650, 0.03, 0.12);
        } else if (kind === 'match') {
            chirp(t, 1200, 2000, 0.035, 0.11);
            chirp(t + 0.10, 1500, 2400, 0.03, 0.10);
        } else if (kind === 'miss') {
            forestThunk(t, 240, 130, 0.04, 0.18);
            forestThunk(t + 0.11, 180, 110, 0.03, 0.20);
        } else if (kind === 'win') {
            chirp(t, 1050, 1700, 0.03, 0.11);
            chirp(t + 0.11, 1350, 2200, 0.03, 0.11);
            chirp(t + 0.23, 1700, 2650, 0.035, 0.14);
        }
    } catch (_) {
        /* Sound is optional when audio is unavailable. */
    }
}
function showCard(index, face) {
    const button = cards[index];
    button.replaceChildren();
    button.classList.toggle('face', face);
    button.classList.toggle('matched', matched.has(index));
    if (face) {
        const img = document.createElement('img');
        img.src = `images/${deck[index] + 1}.png`;
        img.alt = names[deck[index]];
        button.append(img);
    } else {
        button.textContent = index + 1;
    }
    button.setAttribute('aria-label', `Card ${index + 1}${face ? ': ' + names[deck[index]] : ', hidden'}${matched.has(index) ? ', matched' : ''}`);
}
function setControls() {
    cards.forEach((card, i) => {
        card.disabled = phase !== 'play' || matched.has(i) || selected.includes(i);
    });
}
function stats() {
    document.getElementById('score').textContent = score;
    document.getElementById('matches').textContent = `${matched.size / 2} / ${count}`;
}
function updateTimer(now = performance.now()) {
    if (phase === 'preview') {
        const left = Math.max(0, Math.ceil((previewEnd - performance.now()) / 1000));
        timer.textContent = `${left}s preview`;
        if (left === 0) {
            phase = 'play';
            began = performance.now();
            cards.forEach((_, i) => showCard(i, false));
            setControls();
            status.textContent = 'Find matching pairs!';
            timer.textContent = `${limit}s`;
            playCue('start');
        }
        return;
    }
    if (phase !== 'play' && phase !== 'checking') return;
    // Use elapsed time so slow timer callbacks do not skip penalties.
    const elapsed = (now - began) / 1000;
    const fullOvertime = Math.max(0, Math.floor(elapsed - limit));
    score -= fullOvertime - overtime;
    overtime = fullOvertime;
    timer.textContent = elapsed >= limit ? `Overtime +${overtime}s` : `${Math.floor(limit - elapsed)}s`;
    stats();
}
function buildBoard() {
    const body = board.tBodies[0];
    body.replaceChildren();
    cards = [];
    for (let i = 0; i < deck.length; i++) {
        if (i % 4 === 0) body.insertRow();
        const cell = body.rows[body.rows.length - 1].insertCell();
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'card';
        button.addEventListener('click', () => flip(i));
        cell.append(button);
        cards.push(button);
        showCard(i, true);
    }
    board.hidden = false;
}
function flip(index) {
    if (phase !== 'play' || matched.has(index) || selected.includes(index)) return;
    updateTimer();
    selected.push(index);
    showCard(index, true);
    setControls();
    if (selected.length < 2) return;
    const [a, b] = selected;
    if (deck[a] === deck[b]) {
        matched.add(a);
        matched.add(b);
        score += 10;
        selected = [];
        showCard(a, true);
        showCard(b, true);
        playCue('match');
        stats();
        if (matched.size === deck.length) {
            const finishedAt = performance.now();
            updateTimer(finishedAt);
            // Smaller boards get an offset to balance their lower score ceiling.
            score += (12 - count) * 25;
            score += {3: 15, 5: 0, 8: -15}[previewSeconds];
            // Count only full seconds left, and only once.
            score += Math.max(0, Math.floor(limit - (finishedAt - began) / 1000));
            stats();
            phase = 'finished';
            clearInterval(ticker);
            setControls();
            status.textContent = `Game complete! Final score: ${score}.`;
            playCue('win');
            saveScore();
        } else {
            status.textContent = 'Match! +10 points.';
            setControls();
        }
    } else {
        score -= 5;
        phase = 'checking';
        stats();
        status.textContent = 'Not a match. −5 points.';
        playCue('miss');
        setControls();
        // Lock the board until the mismatched cards hide.
        pending = setTimeout(() => {
            showCard(a, false);
            showCard(b, false);
            selected = [];
            phase = 'play';
            setControls();
        }, 800);
    }
}
document.getElementById('setup').addEventListener('submit', event => {
    event.preventDefault();
    clearInterval(ticker);
    clearTimeout(pending);
    count = Number(document.getElementById('pairs').value);
    previewSeconds = Number(document.getElementById('duration').value);
    limit = { 8: 120, 10: 150, 12: 180 }[count];
    score = 0;
    overtime = 0;
    selected = [];
    matched = new Set();
    // Pick a random set of animals, then shuffle both copies.
    const pool = shuffle(names.map((_, i) => i)).slice(0, count);
    deck = shuffle([...pool, ...pool]);
    phase = 'preview';
    buildBoard();
    setControls();
    stats();
    start.textContent = 'Restart game';
    status.textContent = 'Memorize the pictures before they hide.';
    previewEnd = performance.now() + previewSeconds * 1000;
    updateTimer();
    ticker = setInterval(updateTimer, 100);
});
