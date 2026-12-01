'use strict';
const limit = 10;
let secret = randomNumber();
let remaining = limit;
let wins = 0;
let rounds = 0;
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
    playCue(guess === secret ? 'correct' : 'incorrect');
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
