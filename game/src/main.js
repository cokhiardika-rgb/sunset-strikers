// Boot and the one loop: keys are read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. The game moves between three screens:
// title, play and end.
//
// ?seed=N fixes the crowd. ?shot=start|play|goal|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_END, EVENT_GOAL, EVENT_KICK, EVENT_WHISTLE, SCREEN_END, SCREEN_PLAY } from './world.js';
import { ACTION_SHOOT, ACTION_START, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

// Debug/test handle: live state for the CDP play-test harness.
window.__sg = world.state;

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.toLogical(x, y));
  let screen = world.state.screen;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function react(events) {
    if (events & EVENT_GOAL) {
      audio.goal();
      announce(world.state.goalText);
    } else if (events & EVENT_WHISTLE) {
      audio.whistle();
      announce(world.state.ticker);
    } else if (events & EVENT_KICK) {
      audio.kick();
    }
  }

  function handleInput() {
    world.setKeys(input.keys());
    const hover = input.hover();
    if (hover) world.setMouse(hover.x, hover.y);
    for (const p of input.takeClicks()) {
      audio.unlock();
      const before = world.state.screen;
      if (before !== SCREEN_PLAY) {
        world.start();
        screen = SCREEN_PLAY;
        announce('Playing. Move with WASD or arrows, Space or click to shoot.');
      } else {
        const events = world.click(p.x, p.y);
        react(events);
      }
    }
    const actions = input.takeActions();
    if (actions & ACTION_SHOOT) {
      audio.unlock();
      if (world.state.screen === SCREEN_PLAY) react(world.shoot());
    }
    if (actions & ACTION_START) {
      audio.unlock();
      if (world.state.screen === SCREEN_END || world.state.screen !== SCREEN_PLAY) {
        world.reset();
        world.start();
        screen = SCREEN_PLAY;
        announce('Playing. Move with WASD or arrows, Space or click to shoot.');
      } else {
        world.reset();
        world.start();
        screen = SCREEN_PLAY;
        announce('Playing. Move with WASD or arrows, Space or click to shoot.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleInput();
    let events = 0;
    while (accumulator >= STEP) {
      events |= world.step(STEP);
      accumulator -= STEP;
    }
    if (events) react(events);
    if (world.state.screen !== screen) {
      screen = world.state.screen;
      if (screen === SCREEN_END) announce(world.state.ticker);
    }
    renderer.draw(world.state, world.state.screen);
  }

  announce('Sunset Strikers. Click or press Space to kick off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
