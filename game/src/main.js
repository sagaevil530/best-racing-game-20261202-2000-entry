// Amberline GP — the entry point: the canvas, the frame loop, the screens
// and the keys that move between them. One job: run the game. The race
// itself lives in race.js, the drawing in render.js.

import { VIEW } from './config.js';
import { createRace, stepRace } from './race.js';
import { render } from './render.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);
const audio = makeAudio();
const status = document.getElementById('status');

function announce(text) {
  if (status) status.textContent = text;
}

let selectedCar = 0;
let state = { screen: 'title', selectedCar: 0, carCards: [], startButton: null, now: 0 };

function startRace() {
  state = createRace(selectedCar);
  audio.unlock();
  audio.countdownBeeps();
  announce('Race started. Three laps.');
}

function backToTitle() {
  audio.silence();
  state = { screen: 'title', selectedCar, carCards: [], startButton: null, now: 0 };
}

function inside(rect, m) {
  return rect && m.x >= rect.x && m.x <= rect.x + rect.w && m.y >= rect.y && m.y <= rect.y + rect.h;
}

function handleTitleInput() {
  if (input.wasPressed('Digit1', 'Numpad1')) { selectedCar = 0; state.selectedCar = 0; }
  if (input.wasPressed('Digit2', 'Numpad2')) { selectedCar = 1; state.selectedCar = 1; }
  if (input.wasPressed('Digit3', 'Numpad3')) { selectedCar = 2; state.selectedCar = 2; }
  if (input.wasPressed('Enter', 'Space')) {
    startRace();
    return;
  }
  const m = input.mouse;
  if (m.clicked) {
    for (const card of state.carCards) {
      if (inside(card, m)) { selectedCar = card.index; state.selectedCar = card.index; return; }
    }
    if (inside(state.startButton, m)) startRace();
  }
}

function handleRaceInput() {
  if (input.wasPressed('KeyR')) {
    startRace();
    return;
  }
  if (input.wasPressed('KeyP')) state.paused = !state.paused;
  if (input.wasPressed('KeyM')) {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound off' : 'Sound on');
  }
  if (input.wasPressed('KeyT')) backToTitle();
}

// --- screenshot mode: stage one frozen frame and stop, for the maker ---
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  state = stageShot(shot);
  render(ctx, state);
  window.__shotDone = true;
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (state.screen === 'title') {
      handleTitleInput();
    } else {
      handleRaceInput();
      if (state.screen === 'countdown' || state.screen === 'race') {
        acc += dt;
        let n = 0;
        while (acc >= STEP && n < 5) {
          stepRace(state, input.drive(), audio);
          acc -= STEP;
          n += 1;
        }
        if (n === 5) acc = 0;
      }
    }
    // Race time advances inside stepRace; the title screen owns its own clock.
    if (state.screen === 'title') state.now += dt;
    render(ctx, state);
    input.clearPressed();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// For play-testing from the console or a driver: the live state.
window.__amberline = {
  get state() { return state; },
  startRace,
  backToTitle,
};
