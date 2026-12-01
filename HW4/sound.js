"use strict";
let audio;
const soundBoost = 4; // Raise the cue volume without changing its pitch.
const natureCues = {
    start: [[0, 900, 1450, .03, .12], [.14, 1000, 1650, .03, .12]],
    match: [[0, 1200, 2000, .035, .11], [.10, 1500, 2400, .03, .10]],
    miss: [[0, 240, 130, .04, .18, 'sawtooth'], [.11, 180, 110, .03, .20, 'sawtooth']],
    win: [[0, 1050, 1700, .03, .11], [.11, 1350, 2200, .03, .11], [.23, 1700, 2650, .035, .14]],
    correct: [[0, 1100, 1700, .03, .10], [.09, 1400, 2200, .03, .10], [.18, 1800, 2800, .035, .14]],
    incorrect: [[0, 230, 130, .04, .18, 'sawtooth'], [.11, 180, 115, .03, .20, 'sawtooth']]
};
function playCue(kind) {
    if (!document.getElementById('sound').checked) return;
    try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        audio ||= new Audio();
        if (audio.state === 'suspended') audio.resume().catch(() => {});
        const now = audio.currentTime;
        for (const [delay, from, to, volume, duration, type = 'triangle'] of natureCues[kind]) {
            const start = now + delay;
            const end = start + duration;
            const osc = audio.createOscillator();
            const gain = audio.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(from, start);
            osc.frequency.exponentialRampToValueAtTime(to, end);
            osc.connect(gain).connect(audio.destination);
            gain.gain.setValueAtTime(.0001, start);
            gain.gain.linearRampToValueAtTime(volume * soundBoost, start + .02);
            gain.gain.exponentialRampToValueAtTime(.0001, end);
            osc.start(start);
            osc.stop(end);
        }
    } catch (_) {
        // Keep the game playable if audio is unavailable.
    }
}
