'use strict';
const limit = 10;
let secret = randomNumber();
let remaining = limit;
let wins = 0;
let rounds = 0;
let audio;
const input = document.getElementById('guess');
const feedback = document.getElementById('feedback');
function randomNumber() {
    return Math.floor(Math.random() * 100) + 1;
}
function updateClock() {
    document.getElementById('clock').textContent = new Date().toLocaleTimeString();
}
updateClock();
setInterval(updateClock, 1000);
function pulse(gain, start, peak, end) {
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
}
function chirp(start, from, to, peak = 0.035, dur = 0.12) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + dur);
    osc.connect(gain).connect(audio.destination);
    pulse(gain, start, peak, start + dur);
    osc.start(start);
    osc.stop(start + dur);
}
function thunk(start, from, to, peak = 0.045, dur = 0.18) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + dur);
    osc.connect(gain).connect(audio.destination);
    pulse(gain, start, peak, start + dur);
    osc.start(start);
    osc.stop(start + dur);
}
function playSound(correct) {
    if (!document.getElementById('sound').checked) return;
    try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        audio ||= new Audio();
        audio.resume().catch(() => {});
        const t = audio.currentTime;
        if (correct) {
            chirp(t, 1100, 1700, 0.03, 0.10);
            chirp(t + 0.09, 1400, 2200, 0.03, 0.10);
            chirp(t + 0.18, 1800, 2800, 0.035, 0.14);
        } else {
            thunk(t, 230, 130, 0.04, 0.18);
            thunk(t + 0.11, 180, 115, 0.03, 0.20);
        }
    } catch (_) { /* Sound is optional when audio is unavailable. */ }
}
function restart() {
    // Avoid repeating the same secret in the next round.
    const previous = secret;
    do {
        secret = randomNumber();
    } while (secret === previous);
    remaining = limit;
}
function updateStats() {
    document.getElementById('remaining').textContent = remaining;
    document.getElementById('wins').textContent = wins;
    document.getElementById('rounds').textContent = rounds;
}
document.getElementById('guess-form').addEventListener('submit', event => {
    event.preventDefault();
    const guess = Number(input.value);
    if (input.value.trim() === '' || !Number.isInteger(guess) || guess < 1 || guess > 100) {
        feedback.textContent = 'Enter a whole number from 1 to 100. No guess was used.';
        return;
    }
    // Only valid guesses use an attempt.
    remaining--;
    playSound(guess === secret);
    if (guess === secret) {
        wins++;
        rounds++;
        feedback.textContent = `Correct! The number was ${secret}. A new round has started with 10 guesses.`;
        restart();
    } else if (remaining === 0) {
        rounds++;
        feedback.textContent = `Out of guesses! The number was ${secret}. A new round has started with 10 guesses.`;
        restart();
    } else {
        feedback.textContent = `${guess} is too ${guess > secret ? 'high' : 'low'}. ${remaining} guesses left.`;
    }
    updateStats();
    input.value = '';
    input.focus();
});
updateStats();
